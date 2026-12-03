import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../lib/lenis';

gsap.registerPlugin(ScrollTrigger);

const SOCIAL_LINKS = [
  { label: 'EMAIL', href: 'mailto:info@rydhx.art' },
  { label: 'GITHUB', href: 'https://github.com/RydhX' },
  { label: 'LINKEDIN', href: 'https://www.linkedin.com/in/ridhoalifutama' },
  { label: 'INSTAGRAM', href: 'https://www.instagram.com/rydhx' },
];

interface FooterProps {
  onOpenCommission: () => void;
}

export default function Footer({ onOpenCommission }: FooterProps) {
  const footerRef = useRef<HTMLElement>(null);
  const bgImgRef = useRef<HTMLImageElement>(null);
  const fgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    const curtain = document.getElementById('curtain');
    if (!curtain || !bgImgRef.current || !fgRef.current) return;

    const ctx = gsap.context(() => {
      const scrubConfig = {
        trigger: curtain,
        start: 'bottom bottom',
        end: 'bottom 56px',
        scrub: true,
      } as const;

      gsap.fromTo(
        bgImgRef.current,
        { yPercent: -8, scale: 1.07 },
        { yPercent: 0, scale: 1, ease: 'none', scrollTrigger: scrubConfig }
      );

      gsap.fromTo(
        fgRef.current,
        { y: 42 },
        { y: 0, ease: 'none', scrollTrigger: scrubConfig }
      );
    }, footerRef);

    return () => ctx.revert();
  }, []);

  return (
    <footer
      id="contact"
      ref={footerRef}
      className="sticky bottom-0 z-0 flex h-[calc(100svh-5.75rem)] w-full flex-col justify-between overflow-hidden bg-monolith-deep text-canvas md:h-[calc(100svh-3.5rem)]"
    >
      {/* Full-Bleed Ocean Horizon Photography (~40% Moody Presence, Rich Contrast) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <img
          ref={bgImgRef}
          src={`${import.meta.env.BASE_URL}assets/foto/pantai-1.webp`}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-[114%] w-full object-cover object-[50%_54%] opacity-[0.56] contrast-[1.18] saturate-[0.9]"
        />
        {/* Lifted Sculpted Vignette — Preserves Moody Ocean Horizon */}
        <div className="absolute inset-0 bg-gradient-to-b from-monolith-deep/45 via-monolith-deep/10 to-monolith-deep/68" />
      </div>

      {/* Full-Bleed Curtain Reveal Stage */}
      <div
        ref={fgRef}
        className="relative z-10 flex h-full w-full flex-col justify-between"
      >
        {/* Top Callout + 4 Bare Swiss Links */}
        <div className="shrink-0">
          <div className="flex flex-wrap items-end justify-between gap-4 px-[3vw] pt-5 md:pt-7">
            <div>
              <span className="block font-mono text-[11px] font-bold uppercase tracking-telemetry text-acid-volt">
                04 // LET&apos;S RUN IT
              </span>
              <h2 className="mt-2 font-sans text-[clamp(2.5rem,6.4vw,6.2rem)] font-extrabold uppercase leading-[0.84] tracking-[-0.06em] text-canvas">
                GOT A WILD IDEA<span className="text-signal-pulse">?</span>
              </h2>
            </div>

            <div className="flex flex-col items-start gap-3 md:items-end">
              <div className="hidden text-right font-mono text-[11px] font-bold uppercase tracking-telemetry text-canvas/75 md:block">
                <div className="tabular-telemetry text-acid-volt">-6.9175° S // 107.6191° E</div>
                <div className="mt-1">©26 DOCI — BANDUNG</div>
              </div>

              <button
                type="button"
                onClick={onOpenCommission}
                className="inline-flex h-11 items-center gap-2.5 border border-acid-volt bg-acid-volt px-5 font-mono text-[11px] font-bold uppercase tracking-telemetry text-monolith-deep outline-none transition-colors duration-150 hover:border-signal-pulse hover:bg-signal-pulse hover:text-canvas focus-visible:ring-2 focus-visible:ring-canvas md:h-12 md:px-6"
              >
                <span aria-hidden="true" className="h-1.5 w-1.5 bg-signal-pulse" />
                <span>COMMISSION BRIEF ↗</span>
              </button>
            </div>
          </div>

          {/* 4 Bare Text Links — Full-Bleed Hairline Bar with Signal Pulse Hover Underline & Arrow */}
          <div className="mt-5 grid grid-cols-2 border-y border-monolith-border bg-monolith-deep/40 md:mt-6 md:grid-cols-4">
            {SOCIAL_LINKS.map((link, idx) => (
              <a
                key={link.label}
                href={link.href}
                target={link.href.startsWith('http') ? '_blank' : undefined}
                rel={link.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                className={`group relative flex h-12 items-center justify-between px-[3vw] font-mono text-xs font-bold uppercase tracking-telemetry text-canvas transition-colors duration-200 hover:bg-monolith-deep/85 focus-visible:bg-monolith-deep/85 md:h-14 md:px-[2.2vw] ${
                  idx % 2 === 1 ? 'border-l border-monolith-border' : ''
                } ${idx >= 2 ? 'border-t border-monolith-border md:border-t-0' : ''} ${
                  idx >= 1 ? 'md:border-l md:border-monolith-border' : ''
                }`}
              >
                <span>{link.label}</span>
                <span
                  aria-hidden="true"
                  className="text-canvas/55 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-signal-pulse group-focus-visible:text-signal-pulse"
                >
                  ↗
                </span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-signal-pulse transition-transform duration-200 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
                />
              </a>
            ))}
          </div>
        </div>

        {/* Bottom Edge-to-Edge Wordmark Anchor */}
        <div className="flex min-h-0 w-full flex-col justify-end">
          <div className="flex items-center justify-between px-[3vw] pb-2 font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/75 md:hidden">
            <span className="tabular-telemetry text-acid-volt">-6.9175° S // 107.6191° E</span>
            <span>©26 DOCI</span>
          </div>

          <div className="min-h-0 w-full overflow-hidden">
            <img
              src={`${import.meta.env.BASE_URL}assets/logo/logo-main-white-landscape.svg`}
              alt="DOCI"
              loading="lazy"
              decoding="async"
              className="block h-auto w-full select-none opacity-95"
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
