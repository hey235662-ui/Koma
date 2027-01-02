import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ISSUE_REPORT_CATEGORIES,
  VALID_LEGAL_PAGE_IDS,
  appendIssueReport,
  appendMangaRequest,
  mapIssueCategoryToSubmissionCategory,
  parseIssueReports,
  parseMangaRequests,
  validateIssueReport,
  validateMangaRequest,
} from '../data/editorialPages';
import { DEMO_CMS_PAGES } from '../demo';

test('editorial CMS pages cover all 9 legal, editorial & support routes cleanly', () => {
  const keys = Object.keys(DEMO_CMS_PAGES).sort();
  assert.deepEqual(keys, [...VALID_LEGAL_PAGE_IDS].sort());
  assert.equal(DEMO_CMS_PAGES.about.meta.sectionLabel, 'ABOUT');
  assert.equal(DEMO_CMS_PAGES.privacy.meta.sectionLabel, 'LEGAL');
  assert.equal(DEMO_CMS_PAGES.terms.meta.sectionLabel, 'LEGAL');
  assert.equal(DEMO_CMS_PAGES.dmca.meta.sectionLabel, 'LEGAL');
  assert.equal(DEMO_CMS_PAGES.faq.meta.sectionLabel, 'SUPPORT');
  assert.equal(DEMO_CMS_PAGES.contact.meta.sectionLabel, 'SUPPORT');
  assert.equal(DEMO_CMS_PAGES.help.meta.sectionLabel, 'SUPPORT');
  assert.equal(DEMO_CMS_PAGES.request.meta.sectionLabel, 'SUPPORT');
  assert.equal(DEMO_CMS_PAGES.report.meta.sectionLabel, 'SUPPORT');
  assert.equal(DEMO_CMS_PAGES.help.faqs?.length, 5);
  assert.equal(DEMO_CMS_PAGES.faq.faqs?.length, 5);

  assert.equal(mapIssueCategoryToSubmissionCategory('Broken Chapter'), 'broken_chapter');
  assert.equal(mapIssueCategoryToSubmissionCategory('Missing Page'), 'broken_chapter');
  assert.equal(mapIssueCategoryToSubmissionCategory('Copyright'), 'dmca');
  assert.equal(mapIssueCategoryToSubmissionCategory('UI Bug'), 'support');
});

test('validateMangaRequest & appendMangaRequest persist trimmed entries cleanly', () => {
  assert.equal(validateMangaRequest({ title: '   ' }).ok, false);
  const okRes = validateMangaRequest({ title: '  Blue Box  ' });
  assert.equal(okRes.ok, true);
  if (okRes.ok) {
    assert.equal(okRes.title, 'Blue Box');
  }

  const { next, created } = appendMangaRequest([], {
    title: '  Blue Box ',
    author: ' Kouji Miura ',
    genres: ['Romance', 'Slice of Life', 'Romance'],
    notes: ' Great sports romance ',
    now: 1700000000000,
  });

  assert.equal(next.length, 1);
  assert.equal(created.title, 'Blue Box');
  assert.equal(created.author, 'Kouji Miura');
  assert.deepEqual(created.genres, ['Romance', 'Slice of Life']);
  assert.equal(created.notes, 'Great sports romance');

  const roundTrip = parseMangaRequests(JSON.stringify(next));
  assert.deepEqual(roundTrip, next);
  assert.deepEqual(parseMangaRequests('{corrupt'), []);
});

test('validateIssueReport & appendIssueReport validate, sanitize, and round-trip', () => {
  assert.equal(validateIssueReport({ description: 'short' }).ok, false);
  const valid = validateIssueReport({ description: '  Chapter 44 fails to open page 3  ' });
  assert.equal(valid.ok, true);

  assert.ok(ISSUE_REPORT_CATEGORIES.includes('Copyright'));

  const { next, created } = appendIssueReport([], {
    category: 'Copyright',
    target: 'Ashen Grimoire',
    description: 'Rights inquiry from publisher representative.',
    now: 1700000005000,
  });

  assert.equal(next.length, 1);
  assert.equal(created.category, 'Copyright');
  assert.equal(created.target, 'Ashen Grimoire');

  const roundTrip = parseIssueReports(JSON.stringify(next));
  assert.deepEqual(roundTrip, next);
  assert.deepEqual(parseIssueReports(JSON.stringify([{ bad: true }])), []);
});
