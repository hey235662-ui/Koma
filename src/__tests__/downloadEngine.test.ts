import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {
  computeAppRatingSummary,
  deleteUserAppReview,
  parseApkWaitlist,
  parseHelpfulAppReviewIds,
  parseStoredAppReviews,
  upsertUserAppReview,
  validateWaitlistEmail,
} from '../data/appStore';
import {
  buildChapterPdfBlob,
  buildPageArchiveBlob,
  estimateChapterSizeMb,
  formatBatchArchiveEntryName,
  formatBatchZipFilename,
  formatChapterDownloadFilename,
  formatChapterFileName,
  formatChapterNumberPad,
  formatEstimatedSizeLabel,
  getPdfPageSpec,
  sanitizeDownloadSlug,
} from '../services/downloadEngine';
import { DEMO_APP_BASELINE_COUNTS } from '../demo';
import { komaApi } from '../services/komaApi';
import { CloudApiError } from '../services/cloudClient';

// Minimal valid 1x1 baseline JPEG data URL for offline jsPDF unit tests
const TINY_JPEG_DATA_URL =
  'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

test('downloadEngine formats clean slugs, unified chapter filenames, and full batch ZIP entry names', () => {
  assert.equal(sanitizeDownloadSlug('Kurogane Blade!!'), 'Kurogane-Blade');
  assert.equal(sanitizeDownloadSlug('   '), 'Koma-Manga');
  assert.equal(formatChapterNumberPad(1), '001');
  assert.equal(formatChapterNumberPad(24), '024');

  // Shared helper formatChapterFileName matches single and batch entries
  assert.equal(
    formatChapterFileName('Rust Sovereign', 77, 'pdf'),
    'Rust-Sovereign-Ch-077.pdf'
  );
  assert.equal(
    formatChapterDownloadFilename('Abyss Breaker', 7, 'pdf'),
    'Abyss-Breaker-Ch-007.pdf'
  );
  assert.equal(
    formatChapterDownloadFilename('Phantom Alley', 58, 'cbz'),
    'Phantom-Alley-Ch-058.cbz'
  );
  assert.equal(
    formatChapterDownloadFilename('Phantom Alley', 58, 'cbz').endsWith('.cbz.zip'),
    false
  );

  // Batch entries MUST use full {MangaSlug}-Ch-{Padded} on every chapter
  const batchChapters = [48, 73, 74, 75];
  assert.deepEqual(
    batchChapters.map((n) => formatBatchArchiveEntryName('Rust Sovereign', n, 'pdf')),
    [
      'Rust-Sovereign-Ch-048.pdf',
      'Rust-Sovereign-Ch-073.pdf',
      'Rust-Sovereign-Ch-074.pdf',
      'Rust-Sovereign-Ch-075.pdf',
    ]
  );
  assert.deepEqual(
    batchChapters.map((n) => formatBatchArchiveEntryName('Rust Sovereign', n, 'cbz')),
    [
      'Rust-Sovereign-Ch-048.cbz',
      'Rust-Sovereign-Ch-073.cbz',
      'Rust-Sovereign-Ch-074.cbz',
      'Rust-Sovereign-Ch-075.cbz',
    ]
  );
  assert.deepEqual(
    batchChapters.map((n) => formatBatchArchiveEntryName('Rust Sovereign', n, 'zip')),
    [
      'Rust-Sovereign-Ch-048',
      'Rust-Sovereign-Ch-073',
      'Rust-Sovereign-Ch-074',
      'Rust-Sovereign-Ch-075',
    ]
  );

  assert.equal(
    formatBatchZipFilename('Vanguard of Ashes', 5),
    'Vanguard-of-Ashes-Chapters-5.zip'
  );
  assert.equal(estimateChapterSizeMb(20, 'pdf'), 6.4);
  assert.equal(formatEstimatedSizeLabel(20, 'cbz'), '~5.6 MB');
});

test('buildPageArchiveBlob uses application/octet-stream for CBZ and packages readable archives', async () => {
  const cbzBlob = await buildPageArchiveBlob(
    [
      { filename: '001.jpg', bytes: new Uint8Array([1, 2, 3, 4]) },
      { filename: '002.jpg', bytes: new Uint8Array([5, 6, 7, 8]) },
    ],
    'application/octet-stream'
  );
  assert.equal(cbzBlob.type, 'application/octet-stream');
  assert.ok(cbzBlob.size > 0);
  const loaded = await JSZip.loadAsync(await cbzBlob.arrayBuffer());
  assert.deepEqual(Object.keys(loaded.files).sort(), ['001.jpg', '002.jpg']);
  const firstFile = await loaded.file('001.jpg')?.async('uint8array');
  assert.deepEqual(Array.from(firstFile ?? []), [1, 2, 3, 4]);

  const zipBlob = await buildPageArchiveBlob(
    [{ filename: 'Rust-Sovereign-Ch-048/001.jpg', bytes: new Uint8Array([9, 8]) }],
    'application/zip'
  );
  assert.equal(zipBlob.type, 'application/zip');
});

test('buildChapterPdfBlob matches dynamic edge-to-edge page dimensions per image (no hardcoded A4)', async () => {
  assert.deepEqual(getPdfPageSpec(800, 1200), {
    width: 800,
    height: 1200,
    orientation: 'portrait',
  });
  assert.deepEqual(getPdfPageSpec(1600, 900), {
    width: 1600,
    height: 900,
    orientation: 'landscape',
  });

  const pdfBlob = buildChapterPdfBlob(
    [
      { dataUrl: TINY_JPEG_DATA_URL, width: 720, height: 1120 },
      { dataUrl: TINY_JPEG_DATA_URL, width: 1400, height: 900 },
      { dataUrl: TINY_JPEG_DATA_URL, width: 640, height: 2200 },
    ],
    'Rust Sovereign',
    'Ch. 77'
  );
  assert.ok(pdfBlob.size > 0);
  const pdfText = Buffer.from(await pdfBlob.arrayBuffer()).toString('latin1');
  const mediaBoxes = [
    ...pdfText.matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/g),
  ].map((m) => [Math.round(Number(m[1])), Math.round(Number(m[2]))]);
  // jsPDF with unit: 'px' + px_scaling maps 1px -> 0.75pt cleanly (no A4 whitespace bars)
  assert.deepEqual(mediaBoxes, [
    [540, 840],
    [1050, 675],
    [480, 1650],
  ]);
  // Confirm zero hardcoded A4 dimensions (595 x 842)
  assert.equal(
    mediaBoxes.some(([w, h]) => w === 595 && h === 842),
    false
  );
});

test('appStore handles async app release reviews, user review CRUD, helpful ids, and live rating histogram', async () => {
  const bundle = await komaApi.getAppRelease({ useDemoOverride: true });
  const seeded = bundle.seededReviews;
  assert.ok(seeded.length >= 3);

  await assert.rejects(
    () =>
      komaApi.getAppRelease({
        useDemoOverride: false,
        request: { baseUrlOverride: '' },
      }),
    (err: unknown) => err instanceof CloudApiError
  );

  const baseline = bundle.release.baselineCounts ?? DEMO_APP_BASELINE_COUNTS;
  const before = computeAppRatingSummary(seeded, baseline);
  assert.equal(before.bars.length, 5);
  assert.equal(before.bars[0].stars, 5);

  const { nextReviews: afterAdd, saved } = upsertUserAppReview([], {
    author: 'Kenji Mori',
    rating: 1,
    body: 'Testing rating recalculation cleanly.',
  });
  assert.equal(afterAdd.length, 1);
  assert.equal(saved.avatarInitials, 'KM');

  const withAdded = computeAppRatingSummary([...afterAdd, ...seeded], baseline);
  assert.equal(withAdded.totalCount, before.totalCount + 1);
  assert.equal(withAdded.bars[4].count, before.bars[4].count + 1);

  const { nextReviews: afterEdit } = upsertUserAppReview(afterAdd, {
    id: saved.id,
    author: 'Kenji Mori',
    rating: 5,
    body: 'Updated after offline reader test.',
  });
  assert.equal(afterEdit[0].rating, 5);
  assert.equal(afterEdit[0].dateLabel, 'Edited just now');

  const parsed = parseStoredAppReviews(JSON.stringify(afterEdit));
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].body, 'Updated after offline reader test.');

  assert.deepEqual(deleteUserAppReview(afterEdit, saved.id), []);
  assert.deepEqual(parseHelpfulAppReviewIds('["r1","r1","r2"]'), ['r1', 'r2']);
});

test('appStore validates waitlist email & async waitlist submission persists in demo store', async () => {
  assert.equal(validateWaitlistEmail('reader@koma.app'), true);
  assert.equal(validateWaitlistEmail('invalid-email'), false);
  assert.deepEqual(
    parseApkWaitlist(JSON.stringify([{ email: 'a@b.com', submittedAt: '2026-12-31' }])),
    [{ email: 'a@b.com', submittedAt: '2026-12-31' }]
  );

  const waitlist = await komaApi.submitApkWaitlist('qa@koma.app', { useDemoOverride: true });
  assert.ok(waitlist.some((entry) => entry.email === 'qa@koma.app'));
});
