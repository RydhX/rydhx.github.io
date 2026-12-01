import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../lib/lenis';

gsap.registerPlugin(ScrollTrigger);

type IdentityMode = 'serious' | 'offduty';

const DISCIPLINES = [
  'SPATIAL ANALYSIS',
  'WEBGIS ENGINEERING',
  '3D SIMULATION',
  'VISUAL DIRECTION',
];

const CAPTIONS: Record<IdentityMode, string> = {
  serious: 'Field boots. Zero margin error.',
  offduty: 'Locked in, shades stay on.',
};

const PULL_QUOTES: Record<IdentityMode, [string, string]> = {
  serious: ['zero margin', 'error.'],
  offduty: ['shades stay', 'on.'],
};

export default function About() {
  const [mode, setMode] = useState<IdentityMode>('offduty');
  const sectionRef = useRef<HTMLElement>(null);
  const takeoverRef = useRef<HTMLDivElement>(null);
  const seriousLayerRef = useRef<HTMLDivElement>(null);
  const offdutyLayerRef = useRef<HTMLDivElement>(null);
  const stickerRef = useRef<HTMLDivElement>(null);
  const stickerInnerRef = useRef<HTMLDivElement>(null);
  const quoteSeriousRef = useRef<HTMLDivElement>(null);
  const quoteOffRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLDivElement>(null);
  const originRef = useRef<{ x: number; y: number } | null>(null);
  const prevModeRef = useRef<IdentityMode>('offduty');
  const animCtxRef = useRef<gsap.Context | null>(null);

  const isOff = mode === 'offduty';

  useEffect(() => {
    animCtxRef.current = gsap.context(() => {
      if (stickerRef.current) {
        gsap.set(stickerRef.current, { autoAlpha: 1, scale: 1, rotate: 9 });
      }
    }, sectionRef);
    return () => {
      animCtxRef.current?.revert();
      animCtxRef.current = null;
    };
  }, []);

  // Record where the takeover should erupt from (the exact click point)
  const captureOrigin = (e: React.MouseEvent) => {
    const section = sectionRef.current;
    if (!section) return;
    const rect = section.getBoundingClientRect();
    if (e.clientX === 0 && e.clientY === 0) {
      originRef.current = null; // keyboard activation → fall back to toggle
      return;
    }
    originRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const switchTo = (next: IdentityMode, e?: React.MouseEvent) => {
    if (e) captureOrigin(e);
    setMode(next);
  };

  // FULL-SECTION COLOR TAKEOVER + portrait swap + sticker stamp
  useEffect(() => {
    if (prevModeRef.current === mode) return;
    prevModeRef.current = mode;

    const section = sectionRef.current;
    const takeover = takeoverRef.current;
    const incoming = isOff ? offdutyLayerRef.current : seriousLayerRef.current;
    const outgoing = isOff ? seriousLayerRef.current : offdutyLayerRef.current;
    if (!section || !takeover || !incoming || !outgoing) return;

    const reduced = prefersReducedMotion();
    const rect = section.getBoundingClientRect();

    let origin = originRef.current;
    if (!origin && toggleRef.current) {
      const t = toggleRef.current.getBoundingClientRect();
      origin = { x: t.left + t.width / 2 - rect.left, y: t.top + t.height / 2 - rect.top };
    }
    const ox = origin?.x ?? rect.width / 2;
    const oy = origin?.y ?? rect.height / 2;
    const radius = Math.hypot(Math.max(ox, rect.width - ox), Math.max(oy, rect.height - oy)) + 40;

    animCtxRef.current?.add(() => {
      // 1 — Surface takeover erupting or collapsing from the click point
      if (isOff) {
        gsap.fromTo(
          takeover,
          { clipPath: `circle(0px at ${ox}px ${oy}px)` },
          {
            clipPath: `circle(${radius}px at ${ox}px ${oy}px)`,
            duration: reduced ? 0.01 : 1.15,
            ease: 'power4.inOut',
            overwrite: true,
            onComplete: () => {
              gsap.set(takeover, { clipPath: 'circle(150% at 50% 50%)' });
            },
          }
        );
      } else {
        gsap.fromTo(
          takeover,
          { clipPath: `circle(${radius}px at ${ox}px ${oy}px)` },
          {
            clipPath: `circle(0px at ${ox}px ${oy}px)`,
            duration: reduced ? 0.01 : 0.95,
            ease: 'power4.inOut',
            overwrite: true,
          }
        );
      }

      // 2 — Portrait wipe
      gsap.set(incoming, { zIndex: 20, clipPath: 'inset(100% 0% 0% 0%)' });
      gsap.set(outgoing, { zIndex: 10 });
      const img = incoming.querySelector('img');
      if (img) {
        gsap.fromTo(img, { scale: 1.12 }, { scale: 1, duration: 1, ease: 'power3.out', overwrite: true });
      }
      gsap.to(incoming, {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 0.8,
        delay: isOff ? 0.18 : 0,
        ease: 'power4.inOut',
        overwrite: true,
      });

      // 3 — Anime sticker slaps on / peels off
      if (stickerRef.current) {
        if (isOff) {
          gsap.fromTo(
            stickerRef.current,
            { autoAlpha: 0, scale: 0.35, rotate: -24 },
            { autoAlpha: 1, scale: 1, rotate: 9, duration: 0.9, delay: 0.45, ease: 'back.out(2.2)', overwrite: true }
          );
        } else {
          gsap.to(stickerRef.current, {
            autoAlpha: 0,
            scale: 0.6,
            rotate: 26,
            duration: 0.4,
            ease: 'power3.in',
            overwrite: true,
          });
        }
      }

      // 4 — Pull-quote crossfade
      const qIn = isOff ? quoteOffRef.current : quoteSeriousRef.current;
      const qOut = isOff ? quoteSeriousRef.current : quoteOffRef.current;
      if (qIn && qOut) {
        gsap.to(qOut, { autoAlpha: 0, yPercent: -18, duration: 0.5, ease: 'power3.in', overwrite: true });
        gsap.fromTo(
          qIn,
          { autoAlpha: 0, yPercent: 18 },
          { autoAlpha: 1, yPercent: 0, duration: 0.9, delay: 0.35, ease: 'power3.out', overwrite: true }
        );
      }
    });
  }, [isOff, mode]);

  // Scroll reveal + parallax + pointer depth on the sticker
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.about-reveal',
        { y: 32, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          stagger: 0.07,
          ease: 'power3.out',
          scrollTrigger: { trigger: section, start: 'top 72%' },
        }
      );

      gsap.fromTo(
        '.about-quote-track',
        { xPercent: 6 },
        {
          xPercent: -10,
          ease: 'none',
          scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: true },
        }
      );

      gsap.fromTo(
        '.about-sticker-scroll',
        { yPercent: 40 },
        {
          yPercent: -40,
          ease: 'none',
          scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: true },
        }
      );
    }, sectionRef);

    const inner = stickerInnerRef.current;
    let onMove: ((e: MouseEvent) => void) | null = null;
    if (inner && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const xTo = gsap.quickTo(inner, 'x', { duration: 0.8, ease: 'power3.out' });
      const yTo = gsap.quickTo(inner, 'y', { duration: 0.8, ease: 'power3.out' });
      onMove = (e: MouseEvent) => {
        const r = section.getBoundingClientRect();
        xTo(((e.clientX - r.left) / r.width - 0.5) * 34);
        yTo(((e.clientY - r.top) / r.height - 0.5) * 26);
      };
      section.addEventListener('mousemove', onMove, { passive: true });
    }

    return () => {
      ctx.revert();
      if (onMove) section.removeEventListener('mousemove', onMove);
    };
  }, []);

  const ink = isOff ? 'text-monolith-deep' : 'text-monolith';

  const toggleBtn = (target: IdentityMode, label: string, extra = '') => {
    const active = mode === target;
    return (
      <button
        type="button"
        data-cursor="SWITCH"
        aria-pressed={active}
        onClick={(e) => switchTo(target, e)}
        className={`relative flex h-12 items-center justify-center gap-2 font-mono text-[11px] font-bold uppercase tracking-telemetry transition-colors duration-300 ${extra} ${
          active
            ? 'bg-monolith-deep text-acid-volt'
            : 'bg-transparent text-monolith-deep/55 hover:text-monolith-deep'
        }`}
      >
        {active && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-signal-pulse" />}
        <span>{label}</span>
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-[3px] origin-left bg-signal-pulse transition-transform duration-300 ${
            active ? 'scale-x-100' : 'scale-x-0'
          }`}
        />
      </button>
    );
  };

  return (
    <section
      id="about"
      ref={sectionRef}
      data-path="0.02 0.98"
      data-path-label="WP.02 // GRID"
      className={`relative w-full overflow-hidden bg-canvas transition-colors duration-700 ${ink}`}
    >
      {/* Acid Volt takeover surface — defaults to full-bleed OFF-DUTY, collapses on SERIOUS */}
      <div
        ref={takeoverRef}
        aria-hidden="true"
        style={{ clipPath: 'circle(150% at 50% 50%)' }}
        className="pointer-events-none absolute inset-0 z-0 bg-acid-volt"
      />

      {/* Oversized Newsreader italic pull-quote (softened watermark so disciplines read cleanly) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-[2vw] z-[1] select-none overflow-hidden lg:bottom-[1.5vw]"
      >
        <div className="about-quote-track relative h-[2.1em] font-serif text-[21vw] italic leading-[0.92] tracking-[-0.04em] lg:text-[15.5vw]">
          <div
            ref={quoteSeriousRef}
            style={{ opacity: 0, visibility: 'hidden' }}
            className="absolute inset-0 whitespace-nowrap pl-[3vw] text-monolith/[0.04]"
          >
            {PULL_QUOTES.serious[0]}
            <br />
            <span className="pl-[24vw]">{PULL_QUOTES.serious[1]}</span>
          </div>
          <div
            ref={quoteOffRef}
            className="absolute inset-0 whitespace-nowrap pl-[3vw] text-monolith-deep/[0.045]"
          >
            {PULL_QUOTES.offduty[0]}
            <br />
            <span className="pl-[24vw]">{PULL_QUOTES.offduty[1]}</span>
          </div>
        </div>
      </div>

      <div className="relative z-10">
        {/* Telemetry rail */}
        <div className="flex items-center justify-between border-b border-monolith-border-light px-[3vw] py-3 font-mono text-[11px] font-bold uppercase tracking-telemetry">
          <span>02 — BEHIND THE GRID</span>
          <span className="flex items-center gap-2 tabular-telemetry">
            <span aria-hidden="true" className="h-1.5 w-1.5 bg-signal-pulse" />
            <span>
              MODE // <span className={isOff ? '' : 'text-monolith/55'}>{isOff ? 'OFF-DUTY' : 'SERIOUS'}</span>
            </span>
          </span>
        </div>

        <div className="grid grid-cols-1 pb-28 md:pb-32 lg:grid-cols-12 lg:pb-36">
          {/* LEFT 40% — portrait bleeding off the left edge */}
          <div className="relative lg:col-span-5">
            <div className="relative mr-[12vw] lg:mr-0 lg:-mt-px">
              <button
                type="button"
                data-cursor="SWITCH"
                onClick={(e) => switchTo(isOff ? 'serious' : 'offduty', e)}
                aria-label="Toggle portrait mode"
                className="relative block aspect-[4/5] w-full overflow-hidden bg-monolith-deep text-left"
              >
                <div
                  ref={seriousLayerRef}
                  style={{ zIndex: 10, clipPath: 'inset(0% 0% 0% 0%)' }}
                  className="absolute inset-0 h-full w-full bg-monolith will-change-transform"
                >
                  <img
                    src={`${import.meta.env.BASE_URL}assets/foto/foto-profil-2.png`}
                    alt="Ridho Alif Utama — Serious"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-top will-change-transform"
                  />
                </div>
                <div
                  ref={offdutyLayerRef}
                  style={{ zIndex: 20, clipPath: 'inset(0% 0% 0% 0%)' }}
                  className="absolute inset-0 h-full w-full bg-monolith will-change-transform"
                >
                  <img
                    src={`${import.meta.env.BASE_URL}assets/foto/avatar-gw.png`}
                    alt="Ridho Alif Utama — Off-Duty"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-center will-change-transform"
                  />
                </div>
                <span className="absolute bottom-3 left-[3vw] z-30 font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas mix-blend-difference">
                  FIG. 03 — {isOff ? 'OFF-DUTY' : 'SERIOUS'}
                </span>
              </button>

              {/* Tilted anime stamp — visible by default in OFF-DUTY with Signal Pulse corner tape */}
              <div
                className="about-sticker-scroll pointer-events-none absolute -right-[9vw] top-[6%] z-30 w-[34vw] lg:-right-[6vw] lg:w-[13vw]"
              >
                <div ref={stickerInnerRef}>
                  <div
                    ref={stickerRef}
                    style={{ transform: 'rotate(9deg)' }}
                    className="relative border-[5px] border-canvas bg-canvas shadow-[10px_10px_0_0_#0E0E0E]"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-3 -top-2.5 z-10 h-3 w-11 rotate-[14deg] bg-signal-pulse shadow-[2px_2px_0_0_#0E0E0E]"
                    />
                    <img
                      src={`${import.meta.env.BASE_URL}assets/foto/anime-gw.png`}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="block aspect-[4/5] w-full object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Caption plate hanging off the portrait corner */}
              <div className="absolute -bottom-6 -right-[8vw] z-30 lg:-right-[3vw]">
                <div className="about-reveal border border-monolith-deep bg-monolith-deep px-4 py-3">
                  <p className="font-serif text-[17px] italic leading-snug text-canvas md:text-[20px]">
                    {CAPTIONS[mode]}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT 60% — statement + switch + discipline index */}
          <div className="flex flex-col px-[5vw] pt-16 lg:col-span-7 lg:pl-[7vw] lg:pr-[3vw] lg:pt-[4vw]">
            <h2 className="about-reveal font-sans text-[16vw] font-extrabold uppercase leading-[0.8] tracking-[-0.065em] lg:text-[7.4vw]">
              BEHIND
              <br />
              THE GRID
            </h2>

            {/* Segmented switch — OFF-DUTY left (default active), SERIOUS right */}
            <div
              ref={toggleRef}
              role="group"
              aria-label="Identity mode"
              className="about-reveal mt-10 grid w-full max-w-[420px] grid-cols-2 border border-monolith-deep"
            >
              {toggleBtn('offduty', 'OFF-DUTY')}
              {toggleBtn('serious', 'SERIOUS', 'border-l border-monolith-deep')}
            </div>

            <p className="about-reveal mt-12 max-w-[30ch] font-sans text-[clamp(1.45rem,2.3vw,2.4rem)] font-bold leading-[1.1] tracking-[-0.035em]">
              Most maps look dead; most pretty visuals carry{' '}
              <span className="font-serif font-normal italic">zero truth.</span> I fuse hardcore
              GIS engineering with brutalist graphic direction so complex spatial data hits
              instantly.
            </p>

            <ul className="mt-14 border-t border-monolith-border-light">
              {DISCIPLINES.map((discipline, idx) => (
                <li
                  key={discipline}
                  className="about-reveal group flex items-baseline gap-5 border-b border-monolith-border-light py-4 lg:py-5"
                >
                  <span className="tabular-telemetry font-mono text-xs font-bold tracking-telemetry opacity-55 transition-colors duration-200 group-hover:text-signal-pulse group-hover:opacity-100">
                    0{idx + 1}
                  </span>
                  <span className="font-sans text-[clamp(1.5rem,2.6vw,2.6rem)] font-extrabold uppercase leading-none tracking-[-0.05em] transition-transform duration-300 ease-out group-hover:translate-x-3">
                    {discipline}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
