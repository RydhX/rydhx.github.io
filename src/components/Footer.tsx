import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

interface FooterProps {
  onNavigate: (targetId: string) => void;
  onOpenCommission: () => void;
  onOpenCv: () => void;
}

interface SiteDirectoryItem {
  label: string;
  href?: string;
  action?: 'cv';
}

const SITE_LINKS: SiteDirectoryItem[] = [
  { label: 'WORK', href: '#work' },
  { label: 'ABOUT', href: '#about' },
  { label: 'RECEIPTS', href: '#receipts' },
  { label: 'CV', action: 'cv' },
];

const LIVE_APP_LINKS = [
  { label: 'AETHER 3D', href: 'https://aether.rydhx.art' },
  { label: 'SDSS JAKSEL', href: 'https://rydhx.art/sdss_jaksel/' },
];

interface SocialCellItem {
  label: string;
  href: string;
  external?: boolean;
  icon: ReactNode;
}

const SOCIAL_CELLS: SocialCellItem[] = [
  {
    label: 'EMAIL',
    href: 'mailto:info@rydhx.art',
    icon: (
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-4 w-4 shrink-0">
        <rect x="1.5" y="3" width="13" height="10" stroke="currentColor" strokeWidth="1.4" />
        <path d="M1.75 3.5L8 8.5L14.25 3.5" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    ),
  },
  {
    label: 'GITHUB',
    href: 'https://github.com/RydhX',
    external: true,
    icon: (
      <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className="h-4 w-4 shrink-0">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M8 1.25a6.75 6.75 0 0 0-2.134 13.154c.337.062.46-.146.46-.325 0-.16-.006-.585-.01-1.149-1.873.407-2.268-.903-2.268-.903-.306-.778-.748-.985-.748-.985-.611-.418.046-.41.046-.41.676.048 1.032.694 1.032.694.6 1.03 1.576.732 1.96.56.06-.435.235-.732.427-.9-1.495-.17-3.067-.748-3.067-3.329 0-.735.262-1.336.693-1.807-.07-.17-.3-.855.066-1.782 0 0 .565-.181 1.851.69a6.44 6.44 0 0 1 3.372 0c1.285-.871 1.85-.69 1.85-.69.367.927.136 1.612.067 1.782.432.471.692 1.072.692 1.807 0 2.588-1.575 3.157-3.075 3.324.242.208.457.62.457 1.25 0 .902-.008 1.63-.008 1.852 0 .18.121.39.463.324A6.751 6.751 0 0 0 8 1.25Z"
        />
      </svg>
    ),
  },
  {
    label: 'LINKEDIN',
    href: 'https://www.linkedin.com/in/ridhoalifutama',
    external: true,
    icon: (
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-4 w-4 shrink-0">
        <rect x="1.75" y="1.75" width="12.5" height="12.5" stroke="currentColor" strokeWidth="1.35" />
        <circle cx="5.1" cy="5.15" r="0.95" fill="currentColor" />
        <path d="M5.1 7.1V11.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
        <path
          d="M7.95 11.6V7.1M7.95 8.85C7.95 7.75 8.7 7.05 9.75 7.05C10.8 7.05 11.35 7.72 11.35 8.85V11.6"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="square"
        />
      </svg>
    ),
  },
  {
    label: 'INSTAGRAM',
    href: 'https://www.instagram.com/rydhx',
    external: true,
    icon: (
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-4 w-4 shrink-0">
        <rect x="1.75" y="1.75" width="12.5" height="12.5" rx="2.6" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="8" cy="8" r="2.85" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="11.65" cy="4.35" r="0.85" fill="currentColor" />
      </svg>
    ),
  },
];

function PlusMark({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 11 11"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none h-[11px] w-[11px] shrink-0 select-none text-[#0E0E0E] ${className}`}
    >
      <path d="M5.5 0V11M0 5.5H11" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function DociMark({ className = '' }: { className?: string }) {
  const logoUrl = `${import.meta.env.BASE_URL}assets/logo/logo-main-black-landscape.svg`;
  return (
    <span
      role="img"
      aria-label="DOCI"
      style={{
        WebkitMaskImage: `url("${logoUrl}")`,
        maskImage: `url("${logoUrl}")`,
        WebkitMaskSize: 'contain',
        maskSize: 'contain',
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        maskPosition: 'center',
      }}
      className={`inline-block aspect-[2000/889] shrink-0 select-none bg-current ${className}`}
    />
  );
}

function formatBandungTime(): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    const now = new Date();
    const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
    const wib = new Date(utcMs + 7 * 3_600_000);
    return wib.toTimeString().slice(0, 8);
  }
}

export default function Footer({ onNavigate, onOpenCommission, onOpenCv }: FooterProps) {
  const footerRef = useRef<HTMLElement>(null);
  const wordmarkTextRef = useRef<SVGTextElement>(null);
  const [wordmarkViewBox, setWordmarkViewBox] = useState('-2 5 999 122');
  const [wibTime, setWibTime] = useState<string>(() => formatBandungTime());
  const [canStick, setCanStick] = useState(true);

  // Live Bandung (WIB / UTC+7) telemetry clock
  useEffect(() => {
    setWibTime(formatBandungTime());
    const id = window.setInterval(() => {
      setWibTime(formatBandungTime());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Measure exact rendered glyph width + tight cap-height bounds so RYDHX—DOCI fits 100% edge-to-edge
  useLayoutEffect(() => {
    let cancelled = false;

    const measureWordmark = () => {
      if (cancelled || !wordmarkTextRef.current) return;
      try {
        const box = wordmarkTextRef.current.getBBox();
        if (box.width > 0 && box.height > 0) {
          const padX = 2;
          // Baseline is y=120 at 148px Plus Jakarta Sans (cap top ~9.7, overshoot bottom ~122.2)
          const capTop = 5;
          const capHeight = 122;
          const next = `${(box.x - padX).toFixed(2)} ${capTop} ${(box.width + padX * 2).toFixed(
            2
          )} ${capHeight}`;
          setWordmarkViewBox((prev) => (prev === next ? prev : next));
        }
      } catch {
        // Fallback default viewBox remains active if SVG is hidden during measurement
      }
    };

    measureWordmark();
    if (document.fonts?.ready) {
      document.fonts.ready.then(measureWordmark);
    }
    window.addEventListener('resize', measureWordmark);
    return () => {
      cancelled = true;
      window.removeEventListener('resize', measureWordmark);
    };
  }, []);

  // Only keep sticky bottom-0 active when footer fits cleanly below the fixed navbar;
  // on shorter viewports / stacked mobile screens, fall back to normal flow so Band 1 is never cut off.
  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;

    const updateStickyEligibility = () => {
      const navAllowance = window.innerWidth < 768 ? 92 : 56;
      const availableHeight = window.innerHeight - navAllowance;
      const fitsInViewport = el.offsetHeight <= availableHeight;
      setCanStick((prev) => (prev === fitsInViewport ? prev : fitsInViewport));
    };

    updateStickyEligibility();
    const ro = new ResizeObserver(updateStickyEligibility);
    ro.observe(el);
    window.addEventListener('resize', updateStickyEligibility);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateStickyEligibility);
    };
  }, []);

  const handleAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (href.startsWith('#')) {
      e.preventDefault();
      onNavigate(href);
    }
  };

  const handleBackToTop = () => {
    onNavigate('#top');
  };

  return (
    <footer
      id="contact"
      ref={footerRef}
      data-cursor-surface="volt"
      className={`${
        canStick ? 'sticky bottom-0' : 'relative'
      } z-0 w-full bg-[#C8FF00] px-3 py-3 text-[#0E0E0E] selection:bg-[#0E0E0E] selection:text-[#C8FF00] sm:px-5 sm:py-4 md:px-[2.5vw] md:py-5`}
    >
      {/* Clean Outer 1px #0E0E0E/30 Swiss-Grid Architectural Frame */}
      <div className="relative mx-auto w-full border border-[#0E0E0E]/30">
        {/* Subtle Outer Top-Left & Top-Right Frame Registration Marks */}
        <PlusMark className="absolute -left-[6px] -top-[6px] z-20" />
        <PlusMark className="absolute -right-[6px] -top-[6px] z-20" />

        {/* ================================================================ */}
        {/* BAND 1 — TOP INFO & DIRECTORY (2-column split on desktop)        */}
        {/* ================================================================ */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Cell: Callout, Tagline, Coordinates, Monogram, Bottom-Left + */}
          <div className="relative flex flex-col justify-between px-5 pb-9 pt-5 sm:px-6 sm:pb-10 sm:pt-6 md:px-8 md:pt-7 lg:col-span-7">
            <div>
              <div className="flex items-start justify-between gap-4">
                <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-telemetry text-[#0E0E0E]">
                  <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 bg-[#0E0E0E]" />
                  <span>04 // LET&apos;S RUN IT</span>
                </span>

                {/* Small #0E0E0E DOCI Monogram Mark in Top-Right of Cell */}
                <DociMark className="h-6 text-[#0E0E0E] sm:h-7" />
              </div>

              <h2 className="mt-3 font-sans text-[clamp(2.2rem,4.6vw,4.35rem)] font-extrabold uppercase leading-[0.88] tracking-[-0.055em] text-[#0E0E0E]">
                GOT A WILD IDEA?
              </h2>

              <p className="mt-2.5 max-w-[44ch] font-sans text-sm font-semibold leading-snug tracking-[-0.01em] text-[#0E0E0E]/85 sm:text-[15px]">
                Geospatial intelligence &amp; visual systems — Bandung, ID
              </p>
            </div>

            <div className="mt-4 font-mono text-[11px] font-bold uppercase tracking-telemetry tabular-telemetry text-[#0E0E0E]/80">
              -6.9175° S // 107.6191° E
            </div>

            {/* Bottom-Left + Registration Mark */}
            <PlusMark className="absolute bottom-2.5 left-2.5" />
          </div>

          {/* Right Cell: 2 Clean Link Columns (SITE & LIVE APPS) + Bottom-Right + */}
          <div className="relative border-t border-[#0E0E0E]/[0.28] px-5 pb-9 pt-5 sm:px-6 sm:pb-10 sm:pt-6 md:px-8 md:pt-7 lg:col-span-5 lg:border-l lg:border-t-0">
            <div className="grid grid-cols-2 gap-4 sm:gap-7 lg:gap-8">
              {/* Column 1: SITE */}
              <div>
                <div className="mb-1.5 border-b border-[#0E0E0E]/[0.28] pb-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#0E0E0E]/70">
                  SITE
                </div>
                <ul className="flex flex-col">
                  {SITE_LINKS.map((item) => (
                    <li key={item.label} className="border-b border-dashed border-[#0E0E0E]/[0.28]">
                      {item.action === 'cv' ? (
                        <button
                          type="button"
                          onClick={onOpenCv}
                          className="flex w-full items-center justify-between px-2 py-2 text-left font-mono text-[11px] font-bold uppercase tracking-telemetry text-[#0E0E0E] outline-none transition-none hover:bg-[#0E0E0E] hover:text-[#C8FF00] focus-visible:bg-[#0E0E0E] focus-visible:text-[#C8FF00] sm:text-xs"
                        >
                          <span>{item.label}</span>
                          <span aria-hidden="true">↗</span>
                        </button>
                      ) : (
                        <a
                          href={item.href}
                          onClick={(e) => handleAnchorClick(e, item.href!)}
                          className="flex w-full items-center justify-between px-2 py-2 font-mono text-[11px] font-bold uppercase tracking-telemetry text-[#0E0E0E] outline-none transition-none hover:bg-[#0E0E0E] hover:text-[#C8FF00] focus-visible:bg-[#0E0E0E] focus-visible:text-[#C8FF00] sm:text-xs"
                        >
                          <span>{item.label}</span>
                          <span aria-hidden="true">↗</span>
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Column 2: LIVE APPS */}
              <div>
                <div className="mb-1.5 border-b border-[#0E0E0E]/[0.28] pb-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#0E0E0E]/70">
                  LIVE APPS
                </div>
                <ul className="flex flex-col">
                  {LIVE_APP_LINKS.map((app) => (
                    <li key={app.label} className="border-b border-dashed border-[#0E0E0E]/[0.28]">
                      <a
                        href={app.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex w-full items-center justify-between gap-1.5 whitespace-nowrap px-2 py-2 font-mono text-[11px] font-bold uppercase tracking-telemetry text-[#0E0E0E] outline-none transition-none hover:bg-[#0E0E0E] hover:text-[#C8FF00] focus-visible:bg-[#0E0E0E] focus-visible:text-[#C8FF00] sm:text-xs"
                      >
                        <span>{app.label}</span>
                        <span aria-hidden="true">↗</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Bottom-Right + Registration Mark */}
            <PlusMark className="absolute bottom-2.5 right-2.5" />
          </div>
        </div>

        {/* ================================================================ */}
        {/* BAND 2 — CONTACT & SOCIAL STRIP (2-block split)                  */}
        {/* ================================================================ */}
        <div className="grid grid-cols-1 border-t border-[#0E0E0E]/[0.28] lg:grid-cols-12">
          {/* Left Block: Direct Clickable Email + COMMISSION BRIEF ↗ CTA */}
          <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 md:px-8 lg:col-span-7">
            <div className="flex flex-col items-start gap-0.5">
              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#0E0E0E]/65">
                DIRECT DISPATCH
              </span>
              <a
                href="mailto:info@rydhx.art"
                className="-mx-2 inline-flex items-center gap-2 px-2 py-1 font-mono text-sm font-bold uppercase tracking-telemetry text-[#0E0E0E] outline-none transition-none hover:bg-[#0E0E0E] hover:text-[#C8FF00] focus-visible:bg-[#0E0E0E] focus-visible:text-[#C8FF00] sm:text-base"
              >
                <span>info@rydhx.art</span>
                <span aria-hidden="true" className="text-xs">
                  ↗
                </span>
              </a>
            </div>

            <button
              type="button"
              onClick={onOpenCommission}
              data-cursor-on-volt=""
              className="inline-flex h-11 w-full items-center justify-center gap-2.5 border border-[#0E0E0E] bg-[#0E0E0E] px-5 font-mono text-[11px] font-bold uppercase tracking-telemetry text-[#C8FF00] outline-none transition-none hover:bg-[#C8FF00] hover:text-[#0E0E0E] hover:shadow-[4px_4px_0_0_#0E0E0E] focus-visible:bg-[#C8FF00] focus-visible:text-[#0E0E0E] sm:w-auto md:h-12 md:px-6"
            >
              <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 bg-current" />
              <span>COMMISSION BRIEF ↗</span>
            </button>
          </div>

          {/* Right Block: 4 Equal-Width Bordered Social Grid Cells */}
          <div className="grid grid-cols-4 border-t border-[#0E0E0E]/[0.28] lg:col-span-5 lg:border-l lg:border-t-0">
            {SOCIAL_CELLS.map((cell, idx) => (
              <a
                key={cell.label}
                href={cell.href}
                target={cell.external ? '_blank' : undefined}
                rel={cell.external ? 'noopener noreferrer' : undefined}
                aria-label={cell.label}
                className={`group relative flex min-h-[4.25rem] flex-col items-center justify-center gap-1.5 px-1.5 py-3 text-[#0E0E0E] outline-none transition-none hover:bg-[#0E0E0E] hover:text-[#C8FF00] focus-visible:bg-[#0E0E0E] focus-visible:text-[#C8FF00] lg:h-full ${
                  idx > 0 ? 'border-l border-[#0E0E0E]/[0.28]' : ''
                }`}
              >
                <span
                  aria-hidden="true"
                  className="absolute right-1.5 top-1 font-mono text-[9px] leading-none opacity-60 group-hover:opacity-100"
                >
                  ↗
                </span>
                {cell.icon}
                <span className="font-mono text-[9px] font-bold uppercase tracking-[0.06em] sm:text-[10px] sm:tracking-telemetry">
                  {cell.label}
                </span>
              </a>
            ))}
          </div>
        </div>

        {/* ================================================================ */}
        {/* BAND 3 — MONUMENTAL WORDMARK (Single Clean Layer — Zero Clipping)*/}
        {/* ================================================================ */}
        <div className="border-t border-[#0E0E0E]/[0.28] px-4 py-5 sm:px-6 sm:py-6 md:px-8 md:py-7">
          <svg
            viewBox={wordmarkViewBox}
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="RYDHX—DOCI"
            className="block h-auto w-full select-none text-[#0E0E0E]"
          >
            <text
              ref={wordmarkTextRef}
              x="0"
              y="120"
              fill="currentColor"
              style={{
                fontFamily: '"Plus Jakarta Sans", sans-serif',
                fontWeight: 800,
                fontSize: '148px',
                letterSpacing: '-0.045em',
              }}
            >
              RYDHX
              <tspan dy="-0.08em">—</tspan>
              <tspan dy="0.08em">DOCI</tspan>
            </text>
          </svg>
        </div>

        {/* ================================================================ */}
        {/* BAND 4 — BOTTOM ANCHOR STRIP                                     */}
        {/* ================================================================ */}
        <div className="border-t border-[#0E0E0E]/[0.28]">
          <div className="flex h-11 items-stretch justify-between md:h-12">
            {/* Left: Mini DOCI Mark */}
            <div className="flex items-center border-r border-[#0E0E0E]/[0.28] px-4 sm:px-6 md:px-8">
              <DociMark className="h-4 text-[#0E0E0E] sm:h-[18px]" />
            </div>

            {/* Middle / Right: Live Bandung Time (WIB) + Copyright */}
            <div className="flex min-w-0 flex-1 items-center justify-center gap-3 px-3 font-mono text-[10px] font-bold uppercase tracking-telemetry text-[#0E0E0E] sm:justify-end sm:gap-5 sm:px-6 sm:text-[11px]">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap tabular-telemetry">
                <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 bg-[#0E0E0E]" />
                <span>BDG {wibTime} WIB</span>
              </span>

              <span aria-hidden="true" className="hidden h-3 w-px bg-[#0E0E0E]/[0.28] md:inline-block" />

              <span className="hidden whitespace-nowrap md:inline">
                © 2026 RIDHO ALIF UTAMA
              </span>
            </div>

            {/* Far Right: Functional BACK TO TOP ↑ Button */}
            <button
              type="button"
              onClick={handleBackToTop}
              className="flex shrink-0 items-center gap-1.5 border-l border-[#0E0E0E]/[0.28] px-3.5 font-mono text-[10px] font-bold uppercase tracking-telemetry text-[#0E0E0E] outline-none transition-none hover:bg-[#0E0E0E] hover:text-[#C8FF00] focus-visible:bg-[#0E0E0E] focus-visible:text-[#C8FF00] sm:px-5 sm:text-[11px] md:px-7"
            >
              <span>BACK TO TOP</span>
              <span aria-hidden="true">↑</span>
            </button>
          </div>

          {/* Mobile Copyright Sub-bar so Band 4 Never Overflows Horizontally */}
          <div className="border-t border-[#0E0E0E]/[0.28] px-4 py-2 text-center font-mono text-[10px] font-bold uppercase tracking-telemetry text-[#0E0E0E]/85 md:hidden">
            © 2026 RIDHO ALIF UTAMA
          </div>
        </div>

        {/* Subtle Outer Bottom-Left & Bottom-Right Frame Registration Marks */}
        <PlusMark className="absolute -bottom-[6px] -left-[6px] z-20" />
        <PlusMark className="absolute -bottom-[6px] -right-[6px] z-20" />
      </div>
    </footer>
  );
}
