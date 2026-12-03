import { useEffect, useId, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  CV_CERTIFICATES,
  CV_COURSES,
  CV_EDUCATION,
  CV_EXPERIENCES,
  CV_LANGUAGES,
  CV_ORGANIZATIONS,
  CV_PROFILE,
  CV_PROJECTS,
  CV_PUBLICATION,
  CV_SKILL_GROUPS,
  type ExperienceDomain,
} from '../data/cvData';
import { prefersReducedMotion } from '../lib/lenis';

interface CvModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type CvTab = 'experience' | 'skills' | 'education' | 'leadership';
type DomainFilter = 'ALL' | ExperienceDomain;

const TABS: { id: CvTab; code: string; label: string }[] = [
  { id: 'experience', code: '01', label: 'EXPERIENCE' },
  { id: 'skills', code: '02', label: 'SKILLS & CERTS' },
  { id: 'education', code: '03', label: 'EDUCATION & RESEARCH' },
  { id: 'leadership', code: '04', label: 'LEADERSHIP' },
];

const DOMAIN_FILTERS: { id: DomainFilter; label: string }[] = [
  { id: 'ALL', label: 'ALL' },
  { id: 'GIS & TECH', label: 'GIS & TECH' },
  { id: 'DESIGN', label: 'DESIGN' },
  { id: 'OPS & ENG', label: 'OPS & ENG' },
];

export default function CvModal({ isOpen, onClose }: CvModalProps) {
  const titleId = useId();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const scrollBodyRef = useRef<HTMLDivElement>(null);
  const stageContentRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const [activeTab, setActiveTab] = useState<CvTab>('experience');
  const [domainFilter, setDomainFilter] = useState<DomainFilter>('ALL');
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [doiCopied, setDoiCopied] = useState(false);
  const [showBio, setShowBio] = useState(false);

  const reducedMotion = prefersReducedMotion();

  const domainCounts = useMemo(() => {
    const counts: Record<DomainFilter, number> = {
      ALL: CV_EXPERIENCES.length,
      'GIS & TECH': 0,
      DESIGN: 0,
      'OPS & ENG': 0,
    };
    for (const exp of CV_EXPERIENCES) {
      counts[exp.domain] += 1;
    }
    return counts;
  }, []);

  const filteredExperiences = useMemo(() => {
    if (domainFilter === 'ALL') return CV_EXPERIENCES;
    return CV_EXPERIENCES.filter((exp) => exp.domain === domainFilter);
  }, [domainFilter]);

  // Keyboard ESC handler + focus management
  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus({ preventScroll: true });
    }, 45);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus?.({ preventScroll: true });
    };
  }, [isOpen, onClose]);

  // Smooth staggered GSAP entrance when opening modal, switching tabs, or changing domain filter
  useEffect(() => {
    if (!isOpen || !stageContentRef.current) return;

    scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'auto' });

    if (prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const items = stageContentRef.current?.querySelectorAll<HTMLElement>('[data-cv-stagger]');
      if (!items || items.length === 0) return;

      gsap.fromTo(
        items,
        { y: 14, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.36,
          stagger: 0.035,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }
      );
    }, stageContentRef);

    return () => ctx.revert();
  }, [isOpen, activeTab, domainFilter]);

  const toggleRoleCollapse = (id: string) => {
    setCollapsedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleCopyDoi = async () => {
    try {
      await navigator.clipboard.writeText(CV_PUBLICATION.doi);
      setDoiCopied(true);
      window.setTimeout(() => setDoiCopied(false), 1800);
    } catch {
      setDoiCopied(false);
    }
  };

  const getDomainAccent = (domain: ExperienceDomain) => {
    switch (domain) {
      case 'GIS & TECH':
        return 'border-acid-volt/70 bg-acid-volt/[0.1] text-acid-volt';
      case 'DESIGN':
        return 'border-signal-pulse/70 bg-signal-pulse/[0.12] text-signal-pulse';
      case 'OPS & ENG':
        return 'border-[#2A2A2A] bg-[#161616] text-canvas/80';
    }
  };

  return (
    <div
      aria-hidden={!isOpen}
      inert={!isOpen || undefined}
      data-lenis-prevent=""
      className={`fixed inset-0 z-[105] flex items-center justify-center p-0 sm:p-4 md:p-6 ${
        isOpen
          ? 'visible pointer-events-auto [transition:visibility_0s_linear_0s]'
          : reducedMotion
            ? 'invisible pointer-events-none [transition:visibility_0s_linear_120ms]'
            : 'invisible pointer-events-none [transition:visibility_0s_linear_320ms]'
      }`}
    >
      {/* Dimmed Monolith Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`absolute inset-0 bg-[#070707]/85 backdrop-blur-[3px] ${
          reducedMotion
            ? 'transition-opacity duration-100'
            : 'transition-opacity duration-300 ease-out'
        } ${isOpen ? 'opacity-100' : 'opacity-0'}`}
      />

      {/* Brutalist-Swiss Interactive Dossier Surface */}
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-lenis-prevent=""
        className={`relative z-10 flex h-[100dvh] w-full max-w-[1160px] flex-col border border-[#2A2A2A] bg-[#0E0E0E] text-canvas shadow-[0_32px_96px_rgba(0,0,0,0.9)] will-change-transform sm:h-[92dvh] ${
          reducedMotion
            ? 'transition-opacity duration-100'
            : 'transition-[transform,opacity] duration-[320ms] ease-[cubic-bezier(0.16,1,0.3,1)]'
        } ${
          isOpen
            ? 'translate-y-0 scale-100 opacity-100'
            : reducedMotion
              ? 'translate-y-0 scale-100 opacity-0'
              : 'translate-y-5 scale-[0.985] opacity-0'
        }`}
      >
        {/* Top 2px Acid Volt Lock Bar */}
        <span aria-hidden="true" className="block h-[2px] w-full shrink-0 bg-acid-volt" />

        {/* Top Telemetry Bar + Primary Actions */}
        <div className="flex h-11 shrink-0 items-stretch justify-between border-b border-[#2A2A2A] bg-[#0E0E0E] pl-4 md:pl-6">
          <div className="flex items-center gap-3 font-mono text-[10px] font-bold uppercase tracking-telemetry">
            <span className="text-acid-volt">DOSSIER.CV // VERIFIED</span>
            <span className="hidden items-center gap-1.5 text-canvas/60 sm:inline-flex">
              <span aria-hidden="true" className="hud-live-dot h-1.5 w-1.5 bg-acid-volt" />
              <span>LIVE RECORD</span>
            </span>
          </div>

          <div className="flex items-stretch">
            <a
              href={CV_PROFILE.pdfUrl}
              download="CV-Ridho-Alif-Utama.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 border-l border-[#2A2A2A] bg-acid-volt px-3.5 font-mono text-[10px] font-bold uppercase tracking-telemetry text-monolith-deep transition-colors duration-150 hover:bg-canvas md:px-4 md:text-[11px]"
            >
              <span>DOWNLOAD PDF ↗</span>
            </a>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close CV Dossier"
              className="flex items-center gap-1.5 border-l border-[#2A2A2A] px-3.5 font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/85 transition-colors duration-150 hover:bg-signal-pulse hover:text-canvas focus-visible:bg-signal-pulse focus-visible:text-canvas md:px-4 md:text-[11px]"
            >
              <span>CLOSE</span>
              <span className="hidden text-canvas/55 sm:inline">[ESC]</span>
            </button>
          </div>
        </div>

        {/* Interactive Dossier Identity Header */}
        <header className="shrink-0 border-b border-[#2A2A2A] bg-[#0E0E0E]">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Identity Cell */}
            <div className="flex items-start gap-4 px-4 py-4 md:px-6 md:py-5 lg:col-span-8 lg:border-r lg:border-[#2A2A2A]">
              <div className="relative h-14 w-14 shrink-0 border border-[#2A2A2A] bg-[#141414] p-1 md:h-16 md:w-16">
                <img
                  src={CV_PROFILE.avatarUrl}
                  alt={CV_PROFILE.name}
                  className="h-full w-full object-contain"
                />
                <span
                  aria-hidden="true"
                  className="absolute -bottom-px -right-px h-2.5 w-2.5 bg-acid-volt"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-telemetry">
                  <span className="border border-acid-volt/50 bg-acid-volt/[0.1] px-2 py-0.5 text-acid-volt">
                    {CV_PROFILE.degreeBadge}
                  </span>
                  <span className="hidden border border-[#2A2A2A] bg-[#141414] px-2 py-0.5 text-canvas/70 sm:inline-block">
                    {CV_PROFILE.disciplineBadge}
                  </span>
                </div>

                <h2
                  id={titleId}
                  className="mt-1.5 font-sans text-[clamp(1.45rem,2.8vw,2.25rem)] font-extrabold uppercase leading-[0.92] tracking-[-0.045em] text-canvas"
                >
                  {CV_PROFILE.name}
                  <span className="text-acid-volt">.</span>
                </h2>

                <p className="mt-1 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-canvas/70">
                  {CV_PROFILE.headline}
                </p>

                {/* Contact & Verified External Links */}
                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[10px] font-bold uppercase tracking-telemetry">
                  <a
                    href={`mailto:${CV_PROFILE.email}`}
                    className="text-acid-volt transition-colors hover:text-signal-pulse"
                  >
                    {CV_PROFILE.email}
                  </a>
                  <span className="text-canvas/30">//</span>
                  {CV_PROFILE.socials.map((soc) => (
                    <a
                      key={soc.label}
                      href={soc.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-canvas/75 transition-colors hover:text-acid-volt"
                    >
                      {soc.label} ↗
                    </a>
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowBio((prev) => !prev)}
                    aria-expanded={showBio}
                    className="ml-auto border border-[#2A2A2A] bg-[#141414] px-2 py-0.5 text-[9px] text-canvas/75 transition-colors hover:border-acid-volt hover:text-acid-volt"
                  >
                    {showBio ? 'HIDE BIO −' : 'PROFILE BIO +'}
                  </button>
                </div>
              </div>
            </div>

            {/* Right Key Stats Counter Matrix */}
            <div className="grid grid-cols-4 border-t border-[#2A2A2A] lg:col-span-4 lg:grid-cols-2 lg:border-t-0">
              {CV_PROFILE.stats.map((stat, idx) => (
                <div
                  key={stat.label}
                  className={`flex flex-col justify-center px-3 py-2.5 md:px-4 md:py-3 ${
                    idx % 2 === 1 ? 'lg:border-l lg:border-[#2A2A2A]' : ''
                  } ${idx >= 2 ? 'lg:border-t lg:border-[#2A2A2A]' : ''} ${
                    idx > 0 ? 'border-l border-[#2A2A2A] lg:border-l-0' : ''
                  }`}
                >
                  <span className="tabular-telemetry font-sans text-base font-extrabold leading-none tracking-[-0.04em] text-acid-volt md:text-xl">
                    {stat.value}
                  </span>
                  <span className="mt-1 font-mono text-[9px] font-bold uppercase tracking-telemetry text-canvas/55 md:text-[10px]">
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Expandable Profile Bio Drawer */}
          {showBio && (
            <div className="border-t border-[#2A2A2A] bg-[#121212] px-4 py-3.5 md:px-6">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/50">
                <span>EXECUTIVE PROFILE // {CV_PROFILE.location}</span>
                <span className="text-acid-volt">{CV_PROFILE.disciplineBadge}</span>
              </div>
              <p className="mt-2 max-w-[92ch] font-sans text-xs leading-relaxed text-canvas/80 md:text-[13px]">
                {CV_PROFILE.summary}
              </p>
            </div>
          )}

          {/* 4-Tab Swiss Navigation Rail */}
          <nav
            role="tablist"
            aria-label="CV Dossier Sections"
            className="grid grid-cols-2 border-t border-[#2A2A2A] sm:grid-cols-4"
          >
            {TABS.map((tab, idx) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex h-11 items-center justify-center gap-1.5 px-2 font-mono text-[10px] font-bold uppercase tracking-telemetry transition-colors duration-150 md:h-12 md:text-[11px] ${
                    idx % 2 === 1 ? 'border-l border-[#2A2A2A]' : ''
                  } ${idx >= 2 ? 'border-t border-[#2A2A2A] sm:border-t-0 sm:border-l sm:border-[#2A2A2A]' : ''} ${
                    isActive
                      ? 'bg-acid-volt text-monolith-deep'
                      : 'bg-[#0E0E0E] text-canvas/70 hover:bg-[#161616] hover:text-canvas'
                  }`}
                >
                  <span className={isActive ? 'text-monolith-deep/65' : 'text-canvas/40'}>
                    {tab.code}
                  </span>
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </header>

        {/* Native Scrollable Content Stage */}
        <div
          ref={scrollBodyRef}
          data-lenis-prevent=""
          className="swiss-grid-bg min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 md:px-6 md:py-6"
        >
          <div ref={stageContentRef}>
            {/* ============================================================ */}
            {/* TAB 01: EXPERIENCE TIMELINE + DOMAIN FILTER                  */}
            {/* ============================================================ */}
            {activeTab === 'experience' && (
              <div role="tabpanel" aria-label="Experience" className="space-y-5">
                {/* Domain Filter Bar */}
                <div
                  data-cv-stagger=""
                  className="flex flex-wrap items-center justify-between gap-3 border border-[#2A2A2A] bg-[#0E0E0E] p-3"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    {DOMAIN_FILTERS.map((filter) => {
                      const active = domainFilter === filter.id;
                      return (
                        <button
                          key={filter.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setDomainFilter(filter.id)}
                          className={`tabular-telemetry flex h-8 items-center gap-1.5 border px-3 font-mono text-[10px] font-bold uppercase tracking-telemetry transition-colors duration-150 ${
                            active
                              ? 'border-acid-volt bg-acid-volt text-monolith-deep'
                              : 'border-[#2A2A2A] bg-[#141414] text-canvas/75 hover:border-acid-volt/60 hover:text-acid-volt'
                          }`}
                        >
                          <span>{filter.label}</span>
                          <span
                            className={
                              active ? 'text-monolith-deep/70' : 'text-canvas/45'
                            }
                          >
                            [{domainCounts[filter.id]}]
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <span className="tabular-telemetry font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/50">
                    SHOWING {filteredExperiences.length} / {CV_EXPERIENCES.length} ROLES
                  </span>
                </div>

                {/* Vertical Structural Timeline */}
                <div className="relative space-y-3 pl-5 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-[#2A2A2A] md:pl-7">
                  {filteredExperiences.map((exp, idx) => {
                    const isCollapsed = Boolean(collapsedIds[exp.id]);
                    const serial = String(idx + 1).padStart(2, '0');
                    return (
                      <article
                        key={exp.id}
                        data-cv-stagger=""
                        className="group relative border border-[#2A2A2A] bg-[#121212] transition-colors duration-150 hover:border-acid-volt/55"
                      >
                        {/* Timeline Node Marker */}
                        <span
                          aria-hidden="true"
                          className={`absolute -left-[22px] top-5 h-2.5 w-2.5 border border-[#0E0E0E] md:-left-[30px] ${
                            exp.domain === 'GIS & TECH'
                              ? 'bg-acid-volt'
                              : exp.domain === 'DESIGN'
                                ? 'bg-signal-pulse'
                                : 'bg-canvas/55'
                          }`}
                        />

                        {/* Card Header (clickable to toggle detail bullets) */}
                        <button
                          type="button"
                          onClick={() => toggleRoleCollapse(exp.id)}
                          aria-expanded={!isCollapsed}
                          className="flex w-full flex-col gap-2 px-4 py-3.5 text-left md:flex-row md:items-start md:justify-between md:px-5 md:py-4"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-telemetry">
                              <span className="text-canvas/45">EXP.{serial}</span>
                              <span
                                className={`border px-1.5 py-0.5 text-[9px] ${getDomainAccent(exp.domain)}`}
                              >
                                {exp.domain}
                              </span>
                              {exp.unit && (
                                <span className="border border-[#2A2A2A] bg-[#0E0E0E] px-1.5 py-0.5 text-[9px] text-canvas/70">
                                  {exp.unit}
                                </span>
                              )}
                            </div>

                            <h3 className="mt-1.5 font-sans text-base font-extrabold tracking-[-0.025em] text-canvas transition-colors group-hover:text-acid-volt md:text-lg">
                              {exp.role}
                            </h3>
                            <div className="mt-0.5 font-mono text-xs font-medium text-canvas/75">
                              {exp.organization}
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center justify-between gap-3 md:flex-col md:items-end md:text-right">
                            <div>
                              <div className="tabular-telemetry font-mono text-[11px] font-bold uppercase tracking-telemetry text-acid-volt">
                                {exp.period}
                              </div>
                              <div className="mt-0.5 font-mono text-[10px] uppercase tracking-telemetry text-canvas/50">
                                {exp.location}
                              </div>
                            </div>
                            <span className="font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/45 transition-colors group-hover:text-acid-volt">
                              {isCollapsed ? '[+ EXPAND]' : '[− COLLAPSE]'}
                            </span>
                          </div>
                        </button>

                        {/* Bullet Readout */}
                        {!isCollapsed && (
                          <div className="border-t border-[#2A2A2A] bg-[#0E0E0E]/65 px-4 py-3 md:px-5 md:py-3.5">
                            <ul className="space-y-1.5">
                              {exp.bullets.map((bullet, bIdx) => (
                                <li
                                  key={bIdx}
                                  className="flex items-start gap-2.5 text-xs leading-relaxed text-canvas/80 md:text-[13px]"
                                >
                                  <span
                                    aria-hidden="true"
                                    className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-acid-volt/80"
                                  />
                                  <span>{bullet}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB 02: SKILLS MATRIX, LANGUAGES, CERTIFICATES & COURSES     */}
            {/* ============================================================ */}
            {activeTab === 'skills' && (
              <div role="tabpanel" aria-label="Skills and Certificates" className="space-y-6">
                {/* 4-Block Skill Matrix */}
                <div>
                  <div
                    data-cv-stagger=""
                    className="mb-3 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-telemetry"
                  >
                    <span className="text-acid-volt">02.A // CAPABILITY MATRIX</span>
                    <span className="text-canvas/45">4 CORE DISCIPLINES</span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {CV_SKILL_GROUPS.map((group) => (
                      <div
                        key={group.code}
                        data-cv-stagger=""
                        className="border border-[#2A2A2A] bg-[#121212] p-4 transition-colors duration-150 hover:border-acid-volt/50"
                      >
                        <div className="flex items-center justify-between border-b border-[#2A2A2A] pb-2.5">
                          <h3 className="font-sans text-sm font-extrabold uppercase tracking-[-0.02em] text-canvas md:text-base">
                            {group.category}
                          </h3>
                          <span className="font-mono text-[10px] font-bold uppercase tracking-telemetry text-acid-volt">
                            {group.code}
                          </span>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {group.skills.map((skill) => (
                            <span
                              key={skill}
                              className="border border-[#2A2A2A] bg-[#0E0E0E] px-2.5 py-1 font-mono text-[11px] text-canvas/85 transition-colors hover:border-acid-volt hover:text-acid-volt"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Languages Matrix */}
                <div>
                  <div
                    data-cv-stagger=""
                    className="mb-3 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-telemetry"
                  >
                    <span className="text-acid-volt">02.B // LANGUAGES & RUNTIME</span>
                    <span className="text-canvas/45">3 ACTIVE</span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    {CV_LANGUAGES.map((lang) => (
                      <div
                        key={lang.name}
                        data-cv-stagger=""
                        className="border border-[#2A2A2A] bg-[#121212] p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-sans text-sm font-extrabold uppercase tracking-[-0.02em] text-canvas">
                            {lang.name}
                          </span>
                          <span className="border border-acid-volt/50 bg-acid-volt/[0.1] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-telemetry text-acid-volt">
                            {lang.tier}
                          </span>
                        </div>
                        <p className="mt-2 font-mono text-[11px] leading-relaxed text-canvas/70">
                          {lang.note}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 8 Certificates Ledger */}
                <div>
                  <div
                    data-cv-stagger=""
                    className="mb-3 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-telemetry"
                  >
                    <span className="text-acid-volt">02.C // VERIFIED CERTIFICATES</span>
                    <span className="tabular-telemetry text-canvas/45">
                      {CV_CERTIFICATES.length} CREDENTIALS
                    </span>
                  </div>

                  <div
                    data-cv-stagger=""
                    className="divide-y divide-[#2A2A2A] border border-[#2A2A2A] bg-[#121212]"
                  >
                    {CV_CERTIFICATES.map((cert, idx) => (
                      <div
                        key={cert.id}
                        className="grid grid-cols-1 gap-1.5 px-4 py-3 transition-colors hover:bg-[#171717] md:grid-cols-12 md:items-center md:gap-4"
                      >
                        <div className="md:col-span-6">
                          <div className="flex items-baseline gap-2">
                            <span className="tabular-telemetry font-mono text-[10px] font-bold text-canvas/40">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="font-sans text-[13px] font-bold text-canvas">
                              {cert.title}
                            </span>
                          </div>
                          <div className="pl-5 font-mono text-[10px] uppercase tracking-telemetry text-canvas/55">
                            {cert.issuer}
                          </div>
                        </div>

                        <div className="pl-5 md:col-span-4 md:pl-0">
                          <span className="inline-block border border-[#2A2A2A] bg-[#0E0E0E] px-2 py-0.5 font-mono text-[10px] text-canvas/80">
                            ID: {cert.credentialId}
                          </span>
                        </div>

                        <div className="tabular-telemetry pl-5 font-mono text-[10px] font-bold uppercase tracking-telemetry text-acid-volt md:col-span-2 md:pl-0 md:text-right">
                          {cert.period}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 5 Specialized Courses */}
                <div>
                  <div
                    data-cv-stagger=""
                    className="mb-3 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-telemetry"
                  >
                    <span className="text-acid-volt">02.D // COURSES & SPECIALIZATIONS</span>
                    <span className="tabular-telemetry text-canvas/45">
                      {CV_COURSES.length} MODULES
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {CV_COURSES.map((course) => (
                      <article
                        key={course.id}
                        data-cv-stagger=""
                        className="flex flex-col justify-between border border-[#2A2A2A] bg-[#121212] p-4 transition-colors hover:border-acid-volt/50"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase tracking-telemetry">
                            <span className="text-acid-volt">{course.provider}</span>
                            <span className="tabular-telemetry text-canvas/50">
                              {course.period}
                            </span>
                          </div>
                          <h3 className="mt-1.5 font-sans text-sm font-extrabold text-canvas">
                            {course.title}
                          </h3>
                          <p className="mt-2 text-xs leading-relaxed text-canvas/75">
                            {course.summary}
                          </p>
                        </div>
                        <div className="mt-3 border-t border-[#2A2A2A] pt-2 font-mono text-[9px] uppercase tracking-telemetry text-canvas/45">
                          FORMAT // {course.location}
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB 03: EDUCATION, FEATURED PROJECTS & DOI PUBLICATION       */}
            {/* ============================================================ */}
            {activeTab === 'education' && (
              <div role="tabpanel" aria-label="Education and Research" className="space-y-6">
                {/* Academic Credentials */}
                <div>
                  <div
                    data-cv-stagger=""
                    className="mb-3 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-telemetry"
                  >
                    <span className="text-acid-volt">03.A // ACADEMIC RECORD</span>
                    <span className="text-canvas/45">UGM // SMK</span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {CV_EDUCATION.map((edu) => (
                      <article
                        key={edu.id}
                        data-cv-stagger=""
                        className="flex flex-col justify-between border border-[#2A2A2A] bg-[#121212] p-5"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="border border-acid-volt bg-acid-volt/[0.12] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-telemetry text-acid-volt">
                              {edu.badge}
                            </span>
                            <span className="tabular-telemetry font-mono text-[11px] font-bold uppercase tracking-telemetry text-canvas/65">
                              {edu.period}
                            </span>
                          </div>

                          <h3 className="mt-3 font-sans text-lg font-extrabold tracking-[-0.03em] text-canvas">
                            {edu.institution}
                          </h3>
                          <div className="mt-1 font-mono text-xs font-medium text-acid-volt/90">
                            {edu.degree}
                          </div>
                          <p className="mt-3 text-xs leading-relaxed text-canvas/80 md:text-[13px]">
                            {edu.summary}
                          </p>
                        </div>

                        <div className="mt-4 border-t border-[#2A2A2A] pt-2.5 font-mono text-[10px] uppercase tracking-telemetry text-canvas/50">
                          LOCATION // {edu.location}
                        </div>
                      </article>
                    ))}
                  </div>
                </div>

                {/* Featured Spatial Projects */}
                <div>
                  <div
                    data-cv-stagger=""
                    className="mb-3 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-telemetry"
                  >
                    <span className="text-acid-volt">03.B // FEATURED SPATIAL PROJECTS</span>
                    <span className="text-canvas/45">APPLIED GEOSPATIAL R&amp;D</span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {CV_PROJECTS.map((proj) => (
                      <article
                        key={proj.id}
                        data-cv-stagger=""
                        className="border border-[#2A2A2A] bg-[#121212] p-5 transition-colors hover:border-acid-volt/55"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase tracking-telemetry">
                          <span className="text-signal-pulse">{proj.code}</span>
                          <span className="tabular-telemetry text-canvas/60">{proj.period}</span>
                        </div>

                        <h3 className="mt-2 font-sans text-lg font-extrabold tracking-[-0.03em] text-canvas">
                          {proj.title}
                        </h3>
                        <div className="mt-0.5 font-mono text-[11px] text-acid-volt">
                          {proj.subtitle}
                        </div>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {proj.tags.map((tag) => (
                            <span
                              key={tag}
                              className="border border-[#2A2A2A] bg-[#0E0E0E] px-2 py-0.5 font-mono text-[10px] uppercase tracking-telemetry text-canvas/75"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>

                        <ul className="mt-4 space-y-2 border-t border-[#2A2A2A] pt-3.5">
                          {proj.bullets.map((bullet, bIdx) => (
                            <li
                              key={bIdx}
                              className="flex items-start gap-2.5 text-xs leading-relaxed text-canvas/80 md:text-[13px]"
                            >
                              <span
                                aria-hidden="true"
                                className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-acid-volt"
                              />
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      </article>
                    ))}
                  </div>
                </div>

                {/* ResearchGate Publication + DOI Badge */}
                <div data-cv-stagger="">
                  <div className="mb-3 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-telemetry">
                    <span className="text-acid-volt">03.C // SCIENTIFIC PUBLICATION</span>
                    <span className="text-canvas/45">{CV_PUBLICATION.platform}</span>
                  </div>

                  <article className="border border-acid-volt/65 bg-[#121212] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 bg-acid-volt px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-telemetry text-monolith-deep">
                        <span>DOI</span>
                        <span className="tabular-telemetry">{CV_PUBLICATION.doi}</span>
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleCopyDoi}
                          className="h-8 border border-[#2A2A2A] bg-[#0E0E0E] px-3 font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas transition-colors hover:border-acid-volt hover:text-acid-volt"
                        >
                          {doiCopied ? 'DOI COPIED ✓' : 'COPY DOI'}
                        </button>
                        <a
                          href={CV_PUBLICATION.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center border border-acid-volt bg-acid-volt/[0.1] px-3 font-mono text-[10px] font-bold uppercase tracking-telemetry text-acid-volt transition-colors hover:bg-acid-volt hover:text-monolith-deep"
                        >
                          OPEN RECORD ↗
                        </a>
                      </div>
                    </div>

                    <h3 className="mt-3.5 font-sans text-base font-extrabold leading-snug tracking-[-0.02em] text-canvas md:text-lg">
                      {CV_PUBLICATION.title}
                    </h3>

                    <p className="mt-2 font-mono text-xs text-canvas/65">
                      {CV_PUBLICATION.citation} {CV_PUBLICATION.doi}
                    </p>
                  </article>
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB 04: ORGANIZATIONAL LEADERSHIP & ADVOCACY TIMELINE        */}
            {/* ============================================================ */}
            {activeTab === 'leadership' && (
              <div role="tabpanel" aria-label="Leadership and Organizations" className="space-y-4">
                <div
                  data-cv-stagger=""
                  className="flex flex-wrap items-center justify-between gap-2 border border-[#2A2A2A] bg-[#0E0E0E] px-4 py-3 font-mono text-[10px] font-bold uppercase tracking-telemetry"
                >
                  <span className="text-acid-volt">
                    04 // GOVERNANCE, MEDIA &amp; EXTERNAL RELATIONS
                  </span>
                  <span className="tabular-telemetry text-canvas/55">
                    {CV_ORGANIZATIONS.length} POSITIONS // UGM
                  </span>
                </div>

                <div className="relative space-y-3 pl-5 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-[#2A2A2A] md:pl-7">
                  {CV_ORGANIZATIONS.map((org, idx) => (
                    <article
                      key={org.id}
                      data-cv-stagger=""
                      className="relative border border-[#2A2A2A] bg-[#121212] p-4 transition-colors duration-150 hover:border-acid-volt/50 md:p-5"
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute -left-[22px] top-5 h-2.5 w-2.5 border border-[#0E0E0E] md:-left-[30px] ${
                          idx === 0 ? 'bg-acid-volt' : idx <= 2 ? 'bg-signal-pulse' : 'bg-canvas/60'
                        }`}
                      />

                      <div className="flex flex-col gap-1.5 md:flex-row md:items-start md:justify-between">
                        <div>
                          <div className="font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/45">
                            ORG.{String(idx + 1).padStart(2, '0')}
                          </div>
                          <h3 className="mt-1 font-sans text-base font-extrabold tracking-[-0.025em] text-canvas md:text-lg">
                            {org.role}
                          </h3>
                          <div className="mt-0.5 font-mono text-xs font-medium text-acid-volt/90">
                            {org.organization}
                          </div>
                        </div>

                        <div className="shrink-0 md:text-right">
                          <div className="tabular-telemetry font-mono text-[11px] font-bold uppercase tracking-telemetry text-canvas/85">
                            {org.period}
                          </div>
                          <div className="mt-0.5 font-mono text-[10px] uppercase tracking-telemetry text-canvas/50">
                            {org.location}
                          </div>
                        </div>
                      </div>

                      <ul className="mt-3.5 space-y-1.5 border-t border-[#2A2A2A] pt-3">
                        {org.bullets.map((bullet, bIdx) => (
                          <li
                            key={bIdx}
                            className="flex items-start gap-2.5 text-xs leading-relaxed text-canvas/80 md:text-[13px]"
                          >
                            <span
                              aria-hidden="true"
                              className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-acid-volt/80"
                            />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Bottom Telemetry Footer */}
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#2A2A2A] bg-[#0E0E0E] px-4 py-2.5 font-mono text-[10px] uppercase tracking-telemetry text-canvas/50 md:px-6">
          <div className="flex items-center gap-3">
            <span className="text-acid-volt">DOCI // DOSSIER V2.0</span>
            <span className="hidden sm:inline">{CV_PROFILE.location}</span>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={`mailto:${CV_PROFILE.email}`}
              className="text-canvas/75 transition-colors hover:text-acid-volt"
            >
              {CV_PROFILE.email}
            </a>
            <span className="text-canvas/25">|</span>
            <span>ESC TO CLOSE</span>
          </div>
        </footer>
      </section>
    </div>
  );
}
