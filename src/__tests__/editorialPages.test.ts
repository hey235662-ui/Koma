import assert from 'node:assert/strict';
import test from 'node:test';
import {
  EDITORIAL_PAGE_META,
  HELP_FAQS,
  ISSUE_REPORT_CATEGORIES,
  appendIssueReport,
  appendMangaRequest,
  parseIssueReports,
  parseMangaRequests,
  validateIssueReport,
  validateMangaRequest,
} from '../data/editorialPages';

test('editorial page metadata covers all 6 legal & support routes', () => {
  const keys = Object.keys(EDITORIAL_PAGE_META).sort();
  assert.deepEqual(keys, ['dmca', 'help', 'privacy', 'report', 'request', 'terms']);
  assert.equal(EDITORIAL_PAGE_META.privacy.sectionLabel, 'LEGAL');
  assert.equal(EDITORIAL_PAGE_META.terms.sectionLabel, 'LEGAL');
  assert.equal(EDITORIAL_PAGE_META.dmca.sectionLabel, 'LEGAL');
  assert.equal(EDITORIAL_PAGE_META.help.sectionLabel, 'SUPPORT');
  assert.equal(EDITORIAL_PAGE_META.request.sectionLabel, 'SUPPORT');
  assert.equal(EDITORIAL_PAGE_META.report.sectionLabel, 'SUPPORT');
  assert.equal(HELP_FAQS.length, 5);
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
