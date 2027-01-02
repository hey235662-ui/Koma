import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { useKoma } from '../../context/KomaContext';
import { EXPLORE_GENRES } from '../../data/catalog';
import {
  ISSUE_REPORT_CATEGORIES,
  type EditorialSection,
  type IssueReportCategory,
  type IssueReportEntry,
  type LegalSupportPageId,
  type MangaRequestEntry,
  appendIssueReport,
  appendMangaRequest,
  mapIssueCategoryToSubmissionCategory,
  validateIssueReport,
  validateMangaRequest,
} from '../../data/editorialPages';
import type { CmsPageData, ExploreGenre } from '../../types/manga';

interface LegalSupportPageProps {
  pageId: LegalSupportPageId;
  scrollToFaq?: boolean;
  initialIssueType?: IssueReportCategory;
  initialTarget?: string;
}

const FALLBACK_PAGE_TITLES: Record<LegalSupportPageId, string> = {
  about: 'About Koma',
  faq: 'Frequently Asked Questions',
  terms: 'Terms of Service',
  privacy: 'Privacy Policy',
  dmca: 'DMCA & Copyright',
  contact: 'Contact Us',
  help: 'Help Center & FAQs',
  request: 'Request Manga',
  report: 'Report Issue',
};

function LegalSignatureEndMark() {
  return (
    <div
      aria-label="Koma signature"
      className="mt-12 flex flex-col items-center pb-2 text-center select-none"
    >
      <div className="inline-flex items-center gap-2">
        <span
          className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-[5px]"
          style={{ border: '1.25px solid var(--text-primary)' }}
          aria-hidden="true"
        >
          <svg
            width="9"
            height="9"
            viewBox="0 0 14 14"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M4.2 2.8V11.2M10.1 2.8L4.9 7.1L10.3 11.2"
              stroke="var(--text-primary)"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <span
          className="inline-flex items-baseline text-[14px] font-extrabold leading-none tracking-[-0.03em]"
          style={{ color: 'var(--text-primary)' }}
        >
          Koma
          <span
            className="ml-[1.5px] inline-block h-[3.5px] w-[3.5px] rounded-[1px]"
            style={{ backgroundColor: '#C88A55' }}
            aria-hidden="true"
          />
        </span>
        <span
          aria-hidden="true"
          className="text-[13px] font-bold leading-none"
          style={{
            fontFamily: "'Noto Sans JP', sans-serif",
            color: 'var(--text-secondary)',
            opacity: 0.45,
          }}
        >
          コマ
        </span>
      </div>
      <p
        className="mt-1.5 text-[11px] leading-[1.4]"
        style={{ color: 'var(--text-muted)' }}
      >
        Koma Reader · v2.4 · Cloud-synced archive
      </p>
    </div>
  );
}

export function LegalSupportPage({
  pageId,
  scrollToFaq = false,
  initialIssueType,
  initialTarget,
}: LegalSupportPageProps) {
  const { goBack, showToast, getCmsPage, submitStructuredReport } = useKoma();
  const [isScrolled, setIsScrolled] = useState(false);

  const [cmsPage, setCmsPage] = useState<CmsPageData | null>(null);
  const [isLoadingCms, setIsLoadingCms] = useState(true);
  const [cmsError, setCmsError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Help Center / FAQ accordion (first item expanded automatically on load)
  const [expandedFaqs, setExpandedFaqs] = useState<string[]>([]);

  // Request Manga form state + session confirmation log
  const [sessionRequests, setSessionRequests] = useState<MangaRequestEntry[]>([]);
  const [reqTitle, setReqTitle] = useState('');
  const [reqAuthor, setReqAuthor] = useState('');
  const [reqGenres, setReqGenres] = useState<ExploreGenre[]>([]);
  const [reqNotes, setReqNotes] = useState('');
  const [reqError, setReqError] = useState<string | null>(null);
  const [isSubmittingReq, setIsSubmittingReq] = useState(false);
  const [reqSubmittedEntry, setReqSubmittedEntry] =
    useState<MangaRequestEntry | null>(null);

  // Report Issue form state + session confirmation log
  const [sessionReports, setSessionReports] = useState<IssueReportEntry[]>([]);
  const [issueCategory, setIssueCategory] = useState<IssueReportCategory>(
    initialIssueType ?? 'Broken Chapter'
  );
  const [issueTarget, setIssueTarget] = useState(initialTarget ?? '');
  const [issueDescription, setIssueDescription] = useState('');
  const [issueError, setIssueError] = useState<string | null>(null);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportSubmittedEntry, setReportSubmittedEntry] =
    useState<IssueReportEntry | null>(null);

  // Hydrate dynamic CMS page copy from Cloud API / Demo CMS store
  useEffect(() => {
    let cancelled = false;
    setIsLoadingCms(true);
    setCmsError(null);

    getCmsPage(pageId)
      .then((data) => {
        if (cancelled) return;
        setCmsPage(data);
        if (data.faqs && data.faqs.length > 0) {
          setExpandedFaqs([data.faqs[0].id]);
        } else {
          setExpandedFaqs([]);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setCmsPage(null);
        setCmsError(
          err instanceof Error
            ? err.message
            : 'Unable to load this page from Koma Cloud.'
        );
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingCms(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [pageId, reloadKey, getCmsPage]);

  // Sync scroll position for 54px sticky morphing top bar
  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 70);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pageId]);

  // Sync route-provided prefill fields cleanly when navigating to report/request pages
  useEffect(() => {
    setReqError(null);
    setIssueError(null);
    if (pageId === 'report') {
      if (initialIssueType) {
        setIssueCategory(initialIssueType);
      }
      setIssueTarget(initialTarget ?? '');
      setReportSubmittedEntry(null);
    }
  }, [pageId, initialIssueType, initialTarget]);

  // Smooth scroll to #faqs when launched from Footer -> FAQs
  useEffect(() => {
    if ((pageId === 'help' || pageId === 'faq') && scrollToFaq && !isLoadingCms) {
      const timer = window.setTimeout(() => {
        const el = document.getElementById('faqs');
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 110);
      return () => window.clearTimeout(timer);
    }
  }, [pageId, scrollToFaq, isLoadingCms]);

  const toggleFaq = (faqId: string) => {
    setExpandedFaqs((prev) =>
      prev.includes(faqId)
        ? prev.filter((id) => id !== faqId)
        : [...prev, faqId]
    );
  };

  const toggleRequestGenre = (genre: ExploreGenre) => {
    setReqGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const handleSubmitMangaRequest = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmittingReq) return;
    const validation = validateMangaRequest({ title: reqTitle });
    if (!validation.ok) {
      setReqError(validation.error);
      return;
    }
    setIsSubmittingReq(true);
    setReqError(null);
    try {
      await submitStructuredReport({
        category: 'manga_request',
        title: validation.title,
        author: reqAuthor.trim() || undefined,
        genres: reqGenres,
        description:
          reqNotes.trim() || `Reader request for ${validation.title}`,
      });
      const { next, created } = appendMangaRequest(sessionRequests, {
        title: validation.title,
        author: reqAuthor,
        genres: reqGenres,
        notes: reqNotes,
      });
      setSessionRequests(next);
      setReqSubmittedEntry(created);
      setReqTitle('');
      setReqAuthor('');
      setReqGenres([]);
      setReqNotes('');
      showToast('Request submitted — thank you!', { variant: 'success' });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to submit request right now. Please try again.';
      setReqError(msg);
      showToast('Could not submit request', { variant: 'error' });
    } finally {
      setIsSubmittingReq(false);
    }
  };

  const handleSubmitIssueReport = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmittingReport) return;
    const validation = validateIssueReport({ description: issueDescription });
    if (!validation.ok) {
      setIssueError(validation.error);
      return;
    }
    setIsSubmittingReport(true);
    setIssueError(null);
    try {
      await submitStructuredReport({
        category: mapIssueCategoryToSubmissionCategory(issueCategory),
        issueType: issueCategory,
        target: issueTarget.trim() || undefined,
        description: validation.description,
      });
      const { next, created } = appendIssueReport(sessionReports, {
        category: issueCategory,
        target: issueTarget,
        description: validation.description,
      });
      setSessionReports(next);
      setReportSubmittedEntry(created);
      setIssueTarget('');
      setIssueDescription('');
      showToast("Report sent — we'll look into it", { variant: 'success' });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to send report right now. Please try again.';
      setIssueError(msg);
      showToast('Could not send report', { variant: 'error' });
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const renderEditorialSections = (sections: EditorialSection[]) => (
    <div className="mt-8 space-y-7">
      {sections.map((section) => (
        <section key={section.number} className="space-y-3">
          <h2
            className="text-[15.5px] font-bold leading-[1.35] tracking-[-0.01em]"
            style={{ color: 'var(--text-primary)' }}
          >
            <span className="mr-1.5 tabular-nums" style={{ color: '#C88A55' }}>
              {section.number}
            </span>
            <span>{section.heading}</span>
          </h2>
          {section.paragraphs.map((para, pIdx) => (
            <p
              key={`${section.number}-${pIdx}`}
              className="text-[14.5px] sm:text-[15px] leading-[1.75]"
              style={{ color: 'var(--text-secondary)' }}
            >
              {para}
            </p>
          ))}
          {section.callout && (
            <blockquote
              className="my-4 pl-4 text-[14px] sm:text-[14.5px] font-medium leading-[1.68]"
              style={{
                borderLeft: '2.5px solid #C88A55',
                color: 'var(--text-primary)',
              }}
            >
              {section.callout}
            </blockquote>
          )}
        </section>
      ))}
    </div>
  );

  const meta = cmsPage?.meta ?? {
    id: pageId,
    sectionLabel:
      pageId === 'about'
        ? ('ABOUT' as const)
        : pageId === 'privacy' || pageId === 'terms' || pageId === 'dmca'
          ? ('LEGAL' as const)
          : ('SUPPORT' as const),
    eyebrow: FALLBACK_PAGE_TITLES[pageId].toUpperCase(),
    title: FALLBACK_PAGE_TITLES[pageId],
    dek: '',
  };

  const faqs = cmsPage?.faqs ?? [];
  const sections = cmsPage?.sections ?? [];

  return (
    <div
      className="koma-page-enter min-h-dvh w-full lg:pt-[64px]"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* Sticky Morphing Top Bar (54px, frosted on scroll, ZERO bottom hairline) */}
      <div
        className="sticky top-0 lg:top-[64px] z-30 transition-[background-color,backdrop-filter] duration-200"
        style={{
          paddingTop: 'env(safe-area-inset-top)',
          backgroundColor: isScrolled
            ? 'color-mix(in srgb, var(--bg-canvas) 90%, transparent)'
            : 'transparent',
          backdropFilter: isScrolled ? 'blur(18px) saturate(145%)' : 'none',
          WebkitBackdropFilter: isScrolled
            ? 'blur(18px) saturate(145%)'
            : 'none',
        }}
      >
        <div className="mx-auto flex h-[54px] w-full max-w-[680px] items-center justify-between gap-3 px-4 sm:px-5">
          <button
            type="button"
            onClick={goBack}
            aria-label="Go back"
            className="inline-flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full border-none transition-transform hover:opacity-85 active:scale-[0.92]"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <ArrowLeft size={17} strokeWidth={2.1} aria-hidden="true" />
          </button>

          {/* Center Cross-Fade: Eyebrow -> Bold Page Title past 70px */}
          <div className="relative flex min-w-0 flex-1 items-center justify-center h-[24px]">
            <span
              className="absolute inset-x-0 truncate text-center text-[10.5px] font-bold uppercase tracking-[0.14em] transition-all duration-200"
              style={{
                color: '#C88A55',
                opacity: isScrolled ? 0 : 1,
                transform: isScrolled ? 'translateY(-6px)' : 'translateY(0)',
                pointerEvents: isScrolled ? 'none' : 'auto',
              }}
            >
              {meta.sectionLabel}
            </span>
            <span
              className="absolute inset-x-0 truncate text-center text-[14.5px] font-bold tracking-[-0.015em] transition-all duration-200"
              style={{
                color: 'var(--text-primary)',
                opacity: isScrolled ? 1 : 0,
                transform: isScrolled ? 'translateY(0)' : 'translateY(6px)',
                pointerEvents: isScrolled ? 'auto' : 'none',
              }}
            >
              {meta.title}
            </span>
          </div>

          <span className="h-[36px] w-[36px] shrink-0" aria-hidden="true" />
        </div>
      </div>

      {/* Open-Canvas Blog Article Container (ZERO card boxes, ZERO hairlines) */}
      <article
        className="mx-auto w-full max-w-[680px]"
        style={{ padding: '14px 20px 44px' }}
      >
        {isLoadingCms ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Loader2
              size={24}
              className="koma-spinner"
              style={{ color: '#C88A55' }}
              aria-hidden="true"
            />
            <p
              className="mt-3 text-[13.5px] font-medium"
              style={{ color: 'var(--text-muted)' }}
            >
              Loading page…
            </p>
          </div>
        ) : cmsError ? (
          <div className="py-16 text-center">
            <h1
              className="text-[22px] font-extrabold tracking-[-0.02em]"
              style={{ color: 'var(--text-primary)' }}
            >
              Could not load {FALLBACK_PAGE_TITLES[pageId]}
            </h1>
            <p
              className="mx-auto mt-2 max-w-[380px] text-[14px] leading-[1.6]"
              style={{ color: 'var(--text-secondary)' }}
            >
              {cmsError}
            </p>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="mt-6 inline-flex h-[42px] items-center gap-2 rounded-full border-none px-6 text-[13.5px] font-bold transition-colors hover:bg-[#B87A45] active:scale-[0.97]"
              style={{ backgroundColor: '#C88A55', color: '#141413' }}
            >
              <RefreshCw size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        ) : (
          <>
            <header>
              <p
                className="text-[10.5px] font-bold uppercase tracking-[0.14em]"
                style={{ color: '#C88A55' }}
              >
                {meta.eyebrow}
              </p>
              <h1
                className="mt-2.5 text-[28px] lg:text-[34px] font-extrabold leading-[1.14] tracking-[-0.03em]"
                style={{ color: 'var(--text-primary)' }}
              >
                {meta.title}
              </h1>
              {meta.dek && (
                <p
                  className="mt-3 text-[15px] leading-[1.65]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {meta.dek}
                </p>
              )}
              {meta.readTime && (
                <p
                  className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-medium"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Clock size={12.5} strokeWidth={1.85} aria-hidden="true" />
                  <span>{meta.readTime}</span>
                </p>
              )}
            </header>

            {/* DYNAMIC CMS EDITORIAL SECTIONS (Privacy, Terms, DMCA, About, Contact, or custom intro) */}
            {sections.length > 0 && renderEditorialSections(sections)}

            {/* CONTACT DIRECT CHANNELS SUMMARY */}
            {pageId === 'contact' &&
              (cmsPage?.contactEmail || cmsPage?.socialHandle) && (
                <section className="mt-8 space-y-2 border-l-2 pl-4" style={{ borderColor: '#C88A55' }}>
                  <p
                    className="text-[11px] font-bold uppercase tracking-[0.12em]"
                    style={{ color: '#C88A55' }}
                  >
                    Direct Studio Contact
                  </p>
                  {cmsPage.contactEmail && (
                    <p
                      className="text-[14.5px] font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Email: {cmsPage.contactEmail}
                    </p>
                  )}
                  {cmsPage.socialHandle && (
                    <p
                      className="text-[14px]"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Social: {cmsPage.socialHandle}
                    </p>
                  )}
                </section>
              )}

            {/* HELP CENTER & FAQs */}
            {(pageId === 'help' || pageId === 'faq') && faqs.length > 0 && (
              <section
                id="faqs"
                aria-labelledby="faqs-heading"
                className="mt-9 scroll-mt-[74px] lg:scroll-mt-[138px]"
              >
                <p
                  className="text-[10.5px] font-bold uppercase tracking-[0.14em]"
                  style={{ color: '#C88A55' }}
                >
                  Frequently Asked
                </p>
                <h2
                  id="faqs-heading"
                  className="mt-1.5 text-[20px] font-extrabold tracking-[-0.02em]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Reader Questions
                </h2>

                <div className="mt-5 space-y-4">
                  {faqs.map((faq) => {
                    const isOpen = expandedFaqs.includes(faq.id);
                    return (
                      <div
                        key={faq.id}
                        className="transition-all duration-200"
                        style={{
                          borderLeft: isOpen
                            ? '2.5px solid #C88A55'
                            : '2.5px solid transparent',
                          paddingLeft: isOpen ? '14px' : '0px',
                        }}
                      >
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => toggleFaq(faq.id)}
                          className="flex w-full items-start justify-between gap-4 border-none bg-transparent py-1.5 text-left"
                        >
                          <span
                            className="text-[15.5px] font-bold leading-[1.38]"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {faq.question}
                          </span>
                          <span
                            className="mt-0.5 inline-flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-full"
                            style={{
                              backgroundColor: isOpen
                                ? 'rgba(200, 138, 85, 0.16)'
                                : 'var(--bg-subtle)',
                              color: '#C88A55',
                            }}
                            aria-hidden="true"
                          >
                            {isOpen ? (
                              <Minus size={14} strokeWidth={2.4} />
                            ) : (
                              <Plus size={14} strokeWidth={2.4} />
                            )}
                          </span>
                        </button>

                        {isOpen && (
                          <p
                            className="koma-tab-settle mt-2 pb-1 text-[14.5px] leading-[1.72]"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {faq.answer}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* REQUEST MANGA FORM */}
            {pageId === 'request' && (
              <div className="mt-8">
                {reqSubmittedEntry ? (
                  <div
                    className="koma-tab-settle pl-4"
                    style={{ borderLeft: '2.5px solid #C88A55' }}
                  >
                    <span
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em]"
                      style={{ color: '#C88A55' }}
                    >
                      <Check size={13} strokeWidth={2.5} aria-hidden="true" />
                      <span>Request Sent</span>
                    </span>
                    <h2
                      className="mt-1.5 text-[20px] font-extrabold tracking-[-0.02em]"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {reqSubmittedEntry.title}
                    </h2>
                    <p
                      className="mt-2 text-[14.5px] leading-[1.65]"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Thank you — we’ve sent your suggestion
                      {reqSubmittedEntry.author
                        ? ` by ${reqSubmittedEntry.author}`
                        : ''}{' '}
                      to Koma Studio for upcoming catalog additions.
                    </p>
                    <button
                      type="button"
                      onClick={() => setReqSubmittedEntry(null)}
                      className="mt-5 inline-flex h-[40px] items-center rounded-full border-none px-5 text-[13px] font-bold transition-colors hover:bg-[#B87A45] active:scale-[0.97]"
                      style={{ backgroundColor: '#C88A55', color: '#141413' }}
                    >
                      Submit Another Request
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmitMangaRequest}
                    noValidate
                    className="space-y-5"
                  >
                    <div>
                      <label
                        htmlFor="koma-req-title"
                        className="block text-[12px] font-bold uppercase tracking-[0.1em]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Manga Title <span style={{ color: '#C88A55' }}>*</span>
                      </label>
                      <input
                        id="koma-req-title"
                        type="text"
                        required
                        value={reqTitle}
                        onChange={(e) => {
                          setReqTitle(e.target.value);
                          if (reqError) setReqError(null);
                        }}
                        data-invalid={reqError ? 'true' : undefined}
                        placeholder="e.g., Witch Hat Atelier"
                        className="koma-auth-input mt-2 h-[46px] w-full rounded-full px-4 text-[14px]"
                      />
                      {reqError && (
                        <p
                          role="alert"
                          className="mt-2 text-[12.5px] font-medium"
                          style={{ color: '#D96B5E' }}
                        >
                          {reqError}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="koma-req-author"
                        className="block text-[12px] font-bold uppercase tracking-[0.1em]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Author or Artist{' '}
                        <span
                          className="font-medium normal-case tracking-normal"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          (optional)
                        </span>
                      </label>
                      <input
                        id="koma-req-author"
                        type="text"
                        value={reqAuthor}
                        onChange={(e) => setReqAuthor(e.target.value)}
                        placeholder="e.g., Kamome Shirahama"
                        className="koma-auth-input mt-2 h-[46px] w-full rounded-full px-4 text-[14px]"
                      />
                    </div>

                    <div>
                      <span
                        className="block text-[12px] font-bold uppercase tracking-[0.1em]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Genres{' '}
                        <span
                          className="font-medium normal-case tracking-normal"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          (optional)
                        </span>
                      </span>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {EXPLORE_GENRES.map((genre) => {
                          const active = reqGenres.includes(genre);
                          return (
                            <button
                              key={genre}
                              type="button"
                              aria-pressed={active}
                              onClick={() => toggleRequestGenre(genre)}
                              className="inline-flex h-[34px] items-center rounded-full px-3.5 text-[12.5px] transition-colors active:scale-[0.96]"
                              style={
                                active
                                  ? {
                                      backgroundColor: '#C88A55',
                                      color: '#141413',
                                      fontWeight: 700,
                                      border: '1px solid #C88A55',
                                    }
                                  : {
                                      backgroundColor: 'var(--bg-subtle)',
                                      color: 'var(--text-secondary)',
                                      fontWeight: 600,
                                      border: '1px solid transparent',
                                    }
                              }
                            >
                              {genre}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="koma-req-notes"
                        className="block text-[12px] font-bold uppercase tracking-[0.1em]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Notes or Why You Love It{' '}
                        <span
                          className="font-medium normal-case tracking-normal"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          (optional)
                        </span>
                      </label>
                      <textarea
                        id="koma-req-notes"
                        rows={3}
                        value={reqNotes}
                        onChange={(e) => setReqNotes(e.target.value)}
                        placeholder="Share a note on tone, pacing, or edition..."
                        className="koma-auth-input mt-2 w-full resize-none rounded-[20px] px-4 py-3 text-[14px] leading-[1.55]"
                      />
                    </div>

                    <div className="pt-1">
                      <button
                        type="submit"
                        disabled={isSubmittingReq}
                        className="inline-flex h-[46px] items-center justify-center gap-2 rounded-full border-none px-7 text-[14px] font-bold transition-colors hover:bg-[#B87A45] active:scale-[0.98] disabled:opacity-60"
                        style={{
                          backgroundColor: '#C88A55',
                          color: '#141413',
                        }}
                      >
                        {isSubmittingReq && (
                          <Loader2 size={15} className="koma-spinner" aria-hidden="true" />
                        )}
                        <span>{isSubmittingReq ? 'Sending…' : 'Submit Request'}</span>
                      </button>
                    </div>
                  </form>
                )}

                {sessionRequests.length > 0 && (
                  <section aria-label="Recent series requests" className="mt-9">
                    <p
                      className="text-[10.5px] font-bold uppercase tracking-[0.14em]"
                      style={{ color: '#C88A55' }}
                    >
                      Recent Requests ({sessionRequests.length})
                    </p>
                    <ul className="mt-3 space-y-2.5">
                      {sessionRequests.slice(0, 4).map((item) => (
                        <li
                          key={item.id}
                          className="flex items-baseline justify-between gap-3 text-[13.5px]"
                        >
                          <span
                            className="truncate font-semibold"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {item.title}
                            {item.author ? ` · ${item.author}` : ''}
                          </span>
                          <span
                            className="shrink-0 text-[11.5px]"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {item.genres.slice(0, 2).join(', ') || 'Sent'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            )}

            {/* REPORT AN ISSUE FORM */}
            {pageId === 'report' && (
              <div className="mt-8">
                {reportSubmittedEntry ? (
                  <div
                    className="koma-tab-settle pl-4"
                    style={{ borderLeft: '2.5px solid #C88A55' }}
                  >
                    <span
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em]"
                      style={{ color: '#C88A55' }}
                    >
                      <Check size={13} strokeWidth={2.5} aria-hidden="true" />
                      <span>Report Received · {reportSubmittedEntry.category}</span>
                    </span>
                    <h2
                      className="mt-1.5 text-[20px] font-extrabold tracking-[-0.02em]"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      We’ll look into it
                    </h2>
                    <p
                      className="mt-2 text-[14.5px] leading-[1.65]"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Your report
                      {reportSubmittedEntry.target
                        ? ` for “${reportSubmittedEntry.target}”`
                        : ''}{' '}
                      has been sent to Koma Studio for review.
                    </p>
                    <button
                      type="button"
                      onClick={() => setReportSubmittedEntry(null)}
                      className="mt-5 inline-flex h-[40px] items-center rounded-full border-none px-5 text-[13px] font-bold transition-colors hover:bg-[#B87A45] active:scale-[0.97]"
                      style={{ backgroundColor: '#C88A55', color: '#141413' }}
                    >
                      Send Another Report
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmitIssueReport}
                    noValidate
                    className="space-y-5"
                  >
                    <div>
                      <span
                        className="block text-[12px] font-bold uppercase tracking-[0.1em]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Issue Type
                      </span>
                      <div
                        role="radiogroup"
                        aria-label="Issue type"
                        className="mt-2.5 flex flex-wrap gap-2"
                      >
                        {ISSUE_REPORT_CATEGORIES.map((category) => {
                          const active = issueCategory === category;
                          return (
                            <button
                              key={category}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => setIssueCategory(category)}
                              className="inline-flex h-[34px] items-center rounded-full px-3.5 text-[12.5px] transition-colors active:scale-[0.96]"
                              style={
                                active
                                  ? {
                                      backgroundColor: '#C88A55',
                                      color: '#141413',
                                      fontWeight: 700,
                                      border: '1px solid #C88A55',
                                    }
                                  : {
                                      backgroundColor: 'var(--bg-subtle)',
                                      color: 'var(--text-secondary)',
                                      fontWeight: 600,
                                      border: '1px solid transparent',
                                    }
                              }
                            >
                              {category}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="koma-report-target"
                        className="block text-[12px] font-bold uppercase tracking-[0.1em]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Manga Title or Page{' '}
                        <span
                          className="font-medium normal-case tracking-normal"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          (optional)
                        </span>
                      </label>
                      <input
                        id="koma-report-target"
                        type="text"
                        value={issueTarget}
                        onChange={(e) => setIssueTarget(e.target.value)}
                        placeholder="e.g., Ashen Grimoire · Ch. 96"
                        className="koma-auth-input mt-2 h-[46px] w-full rounded-full px-4 text-[14px]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="koma-report-desc"
                        className="block text-[12px] font-bold uppercase tracking-[0.1em]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Describe What Happened <span style={{ color: '#C88A55' }}>*</span>
                      </label>
                      <textarea
                        id="koma-report-desc"
                        rows={4}
                        required
                        value={issueDescription}
                        onChange={(e) => {
                          setIssueDescription(e.target.value);
                          if (issueError) setIssueError(null);
                        }}
                        data-invalid={issueError ? 'true' : undefined}
                        placeholder="Tell us what you noticed, which chapter or screen you were on, and any helpful details..."
                        className="koma-auth-input mt-2 w-full resize-none rounded-[20px] px-4 py-3 text-[14px] leading-[1.55]"
                      />
                      {issueError && (
                        <p
                          role="alert"
                          className="mt-2 text-[12.5px] font-medium"
                          style={{ color: '#D96B5E' }}
                        >
                          {issueError}
                        </p>
                      )}
                    </div>

                    <div className="pt-1">
                      <button
                        type="submit"
                        disabled={isSubmittingReport}
                        className="inline-flex h-[46px] items-center justify-center gap-2 rounded-full border-none px-7 text-[14px] font-bold transition-colors hover:bg-[#B87A45] active:scale-[0.98] disabled:opacity-60"
                        style={{
                          backgroundColor: '#C88A55',
                          color: '#141413',
                        }}
                      >
                        {isSubmittingReport && (
                          <Loader2 size={15} className="koma-spinner" aria-hidden="true" />
                        )}
                        <span>{isSubmittingReport ? 'Sending…' : 'Send Report'}</span>
                      </button>
                    </div>
                  </form>
                )}

                {sessionReports.length > 0 && (
                  <section aria-label="Recent reports" className="mt-9">
                    <p
                      className="text-[10.5px] font-bold uppercase tracking-[0.14em]"
                      style={{ color: '#C88A55' }}
                    >
                      Recent Reports ({sessionReports.length})
                    </p>
                    <ul className="mt-3 space-y-2.5">
                      {sessionReports.slice(0, 4).map((rep) => (
                        <li
                          key={rep.id}
                          className="flex items-baseline justify-between gap-3 text-[13.5px]"
                        >
                          <span
                            className="truncate font-semibold"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {rep.category}
                            {rep.target ? ` · ${rep.target}` : ''}
                          </span>
                          <span
                            className="shrink-0 text-[11.5px]"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            Sent
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            )}
          </>
        )}

        <LegalSignatureEndMark />
      </article>
    </div>
  );
}
