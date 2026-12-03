import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getScrollVelocity, prefersReducedMotion } from '../lib/lenis';
import ProjectDeckModal, { type ProjectDeckConfig } from './ProjectDeckModal';

gsap.registerPlugin(ScrollTrigger);

type CardLayout = 'cinema' | 'split-wide' | 'split-square';

interface WorkItem {
  index: string;
  title: string;
  category: string;
  caption: string;
  image: string;
  imageFocus: string;
  layout: CardLayout;
  actionLabel: string;
  href?: string;
  deck?: ProjectDeckConfig;
}

const SDSS_JAKSEL_SLIDES = Array.from(
  { length: 12 },
  (_, idx) =>
    `${import.meta.env.BASE_URL}assets/decks/sdss-jaksel/slide-${String(idx + 1).padStart(2, '0')}.webp`
);

const WORKS: WorkItem[] = [
  {
    index: '01',
    title: 'AETHER 3D FLOOD ENGINE',
    category: 'THREE.JS / GLSL / WEB WORKER',
    caption: 'Live 3D flood and landslide simulation engine.',
    image: `${import.meta.env.BASE_URL}assets/aether-cover.webp`,
    imageFocus: 'object-center',
    layout: 'cinema',
    actionLabel: 'LAUNCH LIVE ↗',
    href: 'https://aether.rydhx.art',
  },
  {
    index: '02',
    title: 'INTIVA SPATIAL OS',
    category: 'ENTERPRISE WEBGIS',
    caption: 'Million-polygon parcel intelligence built for field command.',
    image: `${import.meta.env.BASE_URL}assets/foto/gsp-2.webp`,
    imageFocus: 'object-[50%_56%]',
    layout: 'split-wide',
    actionLabel: 'ENTERPRISE GIS',
  },
  {
    index: '03',
    title: 'RETAIL SITE MCDA',
    category: 'ESDA / VIKOR MCDA / GIS',
    caption: 'Blue Ocean retail scoring across 1,598 hexbins.',
    image: `${import.meta.env.BASE_URL}assets/sdss-cover.webp`,
    imageFocus: 'object-center',
    layout: 'split-square',
    actionLabel: 'VIEW 12 SLIDES ↗',
    deck: {
      code: '03',
      title: 'RETAIL SITE MCDA',
      category: 'ESDA / VIKOR MCDA / GIS',
      slides: SDSS_JAKSEL_SLIDES,
      liveUrl: 'https://rydhx.art/sdss_jaksel/',
      liveLabel: 'LAUNCH LIVE SDSS ↗',
      pdfUrl: `${import.meta.env.BASE_URL}assets/sdss-jaksel.pdf`,
      pdfDownloadName: 'sdss-jaksel.pdf',
    },
  },
  {
    index: '04',
    title: 'URBAN TELEMETRY',
    category: 'VISUAL DIRECTION',
    caption: 'Brutalist cartography system translating live city pulse.',
    image: `${import.meta.env.BASE_URL}assets/foto/gsp-1.webp`,
    imageFocus: 'object-center',
    layout: 'split-wide',
    actionLabel: 'VISUAL SYSTEM',
  },
];

function WorkCard({
  item,
  stackIndex,
  isLast,
  onOpenDeck,
}: {
  item: WorkItem;
  stackIndex: number;
  isLast: boolean;
  onOpenDeck: (deck: ProjectDeckConfig) => void;
}) {
  const isInteractive = Boolean(item.href || item.deck);
  const topOffsetRem = 4.25 + stackIndex * 1.35;

  const topStrip = (
    <div className="flex items-center justify-between gap-4 border-b border-monolith-border bg-[#0E0E0E] px-5 py-3 font-mono text-[11px] font-bold uppercase tracking-telemetry sm:px-7">
      <div className="flex min-w-0 items-center gap-3">
        <span className="tabular-telemetry text-[#C8FF00]">{item.index}</span>
        <span aria-hidden="true" className="h-3 w-px shrink-0 bg-canvas/20" />
        <span className="truncate text-canvas/65">{item.category}</span>
      </div>
      <span
        className={`shrink-0 px-2.5 py-1 text-[10px] transition-colors duration-150 ${
          isInteractive
            ? 'border border-[#C8FF00]/50 text-[#C8FF00] group-hover:border-[#C8FF00] group-hover:bg-[#C8FF00] group-hover:text-[#0E0E0E] group-focus-visible:bg-[#C8FF00] group-focus-visible:text-[#0E0E0E]'
            : 'text-canvas/45'
        }`}
      >
        {item.actionLabel}
      </span>
    </div>
  );

  const body =
    item.layout === 'cinema' ? (
      <div className="flex flex-col">
        {/* Full-Width 21:9 Uncropped Cinema Stage */}
        <div className="relative aspect-[21/9] w-full overflow-hidden border-b border-monolith-border bg-[#0A0A0A]">
          <img
            src={item.image}
            alt={item.title}
            loading="eager"
            decoding="async"
            className={`work-card-img h-full w-full object-cover ${item.imageFocus} transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform group-hover:scale-[1.035]`}
          />
        </div>

        {/* Clean Brutalist Editorial Bar */}
        <div className="flex flex-col justify-between gap-4 bg-[#121212] px-5 py-6 sm:px-7 md:flex-row md:items-end md:py-7">
          <div>
            <h3 className="font-sans text-[clamp(1.75rem,3.4vw,3.35rem)] font-extrabold uppercase leading-[0.88] tracking-[-0.05em] text-canvas transition-colors duration-150 group-hover:text-[#C8FF00]">
              {item.title}
            </h3>
            <p className="mt-2 font-serif text-[18px] italic leading-snug text-canvas/75 md:text-[21px]">
              {item.caption}
            </p>
          </div>
          <span
            aria-hidden="true"
            className="hidden h-12 w-12 shrink-0 items-center justify-center border border-monolith-border font-mono text-lg text-canvas transition-colors duration-150 group-hover:border-[#C8FF00] group-hover:bg-[#C8FF00] group-hover:text-[#0E0E0E] md:flex"
          >
            ↗
          </span>
        </div>
      </div>
    ) : item.layout === 'split-square' ? (
      <div className="grid grid-cols-1 bg-[#121212] lg:grid-cols-12">
        {/* Left Editorial Spec */}
        <div className="flex flex-col justify-between border-b border-monolith-border p-6 sm:p-8 lg:col-span-7 lg:border-b-0 lg:border-r lg:p-10">
          <div className="hidden font-mono text-xs font-bold uppercase tracking-telemetry text-canvas/35 lg:block">
            PROJECT {item.index}
          </div>

          <div className="my-auto py-2 lg:py-6">
            <h3 className="font-sans text-[clamp(2rem,3.9vw,3.9rem)] font-extrabold uppercase leading-[0.86] tracking-[-0.055em] text-canvas transition-colors duration-150 group-hover:text-[#C8FF00]">
              {item.title}
            </h3>
            <p className="mt-3 max-w-[30ch] font-serif text-[18px] italic leading-snug text-canvas/75 md:text-[22px]">
              {item.caption}
            </p>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-monolith-border pt-4 font-mono text-[11px] font-bold uppercase tracking-telemetry">
            <span className="text-canvas/65">INTERACTIVE PRESENTATION</span>
            <span className="text-[#C8FF00] transition-transform duration-200 group-hover:translate-x-1">
              OPEN 12-SLIDE DECK ↗
            </span>
          </div>
        </div>

        {/* Right 1:1 Uncropped Square Artwork Stage */}
        <div className="flex items-center justify-center bg-[#0A0A0A] p-4 sm:p-6 lg:col-span-5 lg:p-7">
          <div className="relative aspect-square w-full max-w-[440px] overflow-hidden border border-monolith-border">
            <img
              src={item.image}
              alt={item.title}
              loading="lazy"
              decoding="async"
              className={`work-card-img h-full w-full object-cover ${item.imageFocus} transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform group-hover:scale-[1.035]`}
            />
          </div>
        </div>
      </div>
    ) : (
      <div className="grid grid-cols-1 bg-[#121212] lg:grid-cols-12">
        {/* Left Editorial Spec */}
        <div className="flex flex-col justify-between border-b border-monolith-border p-6 sm:p-8 lg:col-span-5 lg:border-b-0 lg:border-r lg:p-10">
          <div className="hidden font-mono text-xs font-bold uppercase tracking-telemetry text-canvas/35 lg:block">
            PROJECT {item.index}
          </div>

          <div className="my-auto py-2 lg:py-6">
            <h3 className="font-sans text-[clamp(2rem,3.6vw,3.5rem)] font-extrabold uppercase leading-[0.86] tracking-[-0.055em] text-canvas transition-colors duration-150 group-hover:text-[#C8FF00]">
              {item.title}
            </h3>
            <p className="mt-3 max-w-[28ch] font-serif text-[18px] italic leading-snug text-canvas/75 md:text-[21px]">
              {item.caption}
            </p>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-monolith-border pt-4 font-mono text-[11px] font-bold uppercase tracking-telemetry text-canvas/55">
            <span>{item.category}</span>
            <span aria-hidden="true" className="text-canvas/40 group-hover:text-[#C8FF00]">
              —
            </span>
          </div>
        </div>

        {/* Right 16:10 Architectural Stage */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0A0A0A] lg:col-span-7 lg:aspect-auto lg:min-h-[420px]">
          <img
            src={item.image}
            alt={item.title}
            loading="lazy"
            decoding="async"
            className={`work-card-img h-full w-full object-cover ${item.imageFocus} transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform group-hover:scale-[1.04]`}
          />
        </div>
      </div>
    );

  const interactiveSurfaceClass =
    'group relative block w-full overflow-hidden border border-monolith-border bg-[#121212] text-left outline-none focus-visible:border-[#C8FF00]';

  return (
    <div
      style={
        {
          '--stack-top': `${topOffsetRem}rem`,
          zIndex: 10 + stackIndex * 10,
        } as React.CSSProperties
      }
      className={`work-card-slot relative md:sticky md:[top:var(--stack-top)] ${
        isLast ? 'mb-0' : 'mb-10 md:mb-[15vh]'
      }`}
    >
      <div className="work-card-stack relative origin-top will-change-transform">
        <div className="work-card-skew relative will-change-transform">
          {/* Acid Volt Razor Leading Edge Behind Curtain Reveal */}
          <div
            aria-hidden="true"
            className="work-volt-flash pointer-events-none absolute inset-0 bg-[#C8FF00]"
          />

          <div className="work-card-curtain relative bg-[#121212] shadow-[0_-18px_48px_rgba(0,0,0,0.72)] will-change-[clip-path]">
            {item.href ? (
              <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${item.index} — ${item.title}`}
                data-cursor="LAUNCH ↗"
                className={interactiveSurfaceClass}
              >
                {topStrip}
                {body}
              </a>
            ) : item.deck ? (
              <button
                type="button"
                onClick={() => onOpenDeck(item.deck!)}
                aria-label={`${item.index} — ${item.title} (Open 12-slide deck)`}
                data-cursor="DECK ↗"
                className={interactiveSurfaceClass}
              >
                {topStrip}
                {body}
              </button>
            ) : (
              <article className={interactiveSurfaceClass}>
                {topStrip}
                {body}
              </article>
            )}

            {/* Recession Depth Veil Animated as Next Card Stacks Over */}
            <div
              aria-hidden="true"
              className="work-card-dim pointer-events-none absolute inset-0 z-30 bg-[#070707] opacity-0"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SelectedWorks() {
  const sectionRef = useRef<HTMLElement>(null);
  const headerWrapRef = useRef<HTMLDivElement>(null);
  const headlineTopRef = useRef<HTMLSpanElement>(null);
  const headlineBottomRef = useRef<HTMLSpanElement>(null);
  const [activeDeck, setActiveDeck] = useState<ProjectDeckConfig | null>(null);
  const [isDeckOpen, setIsDeckOpen] = useState(false);

  const handleOpenDeck = useCallback((deck: ProjectDeckConfig) => {
    setActiveDeck(deck);
    setIsDeckOpen(true);
  }, []);

  const handleCloseDeck = useCallback(() => {
    setIsDeckOpen(false);
  }, []);

  // Lando-style kinetic scroll typography, clip-path curtain wipes, and sticky card stacking
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      // 1 — Scroll-scrubbed horizontal + scale motion on monumental display typography
      if (headerWrapRef.current && headlineTopRef.current && headlineBottomRef.current) {
        gsap.set(headlineTopRef.current, { xPercent: -7, scale: 0.94 });
        gsap.to(headlineTopRef.current, {
          xPercent: 5,
          scale: 1.03,
          ease: 'none',
          scrollTrigger: {
            trigger: headerWrapRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.55,
            invalidateOnRefresh: true,
          },
        });

        gsap.set(headlineBottomRef.current, { xPercent: 8, scale: 1.05 });
        gsap.to(headlineBottomRef.current, {
          xPercent: -5,
          scale: 0.96,
          ease: 'none',
          scrollTrigger: {
            trigger: headerWrapRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.55,
            invalidateOnRefresh: true,
          },
        });
      }

      const slots = gsap.utils.toArray<HTMLElement>('.work-card-slot', section);

      slots.forEach((slot, idx) => {
        const curtain = slot.querySelector<HTMLElement>('.work-card-curtain');
        const voltFlash = slot.querySelector<HTMLElement>('.work-volt-flash');
        const img = slot.querySelector<HTMLElement>('.work-card-img');
        const stack = slot.querySelector<HTMLElement>('.work-card-stack');
        const dim = slot.querySelector<HTMLElement>('.work-card-dim');

        // 2 — Aggressive angled Lando-style clip-path curtain reveal + counter-scale
        if (voltFlash) {
          gsap.fromTo(
            voltFlash,
            { clipPath: 'polygon(0% 100%, 100% 82%, 100% 100%, 0% 100%)' },
            {
              clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
              ease: 'none',
              scrollTrigger: {
                trigger: slot,
                start: 'top 98%',
                end: 'top 56%',
                scrub: 0.25,
                invalidateOnRefresh: true,
              },
            }
          );
        }

        if (curtain) {
          gsap.fromTo(
            curtain,
            { clipPath: 'polygon(0% 100%, 100% 86%, 100% 100%, 0% 100%)' },
            {
              clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
              ease: 'none',
              scrollTrigger: {
                trigger: slot,
                start: 'top 95%',
                end: 'top 42%',
                scrub: 0.4,
                invalidateOnRefresh: true,
              },
            }
          );
        }

        if (img) {
          gsap.fromTo(
            img,
            { scale: 1.14 },
            {
              scale: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: slot,
                start: 'top 96%',
                end: 'top 36%',
                scrub: 0.5,
                invalidateOnRefresh: true,
              },
            }
          );
        }

        // 3 — Sticky layered card stacking recession as the next card glides on top (desktop/tablet)
        const nextSlot = slots[idx + 1];
        if (nextSlot && stack) {
          const mm = gsap.matchMedia();
          mm.add('(min-width: 768px)', () => {
            const targetScale = 0.93 + idx * 0.014;
            gsap.to(stack, {
              scale: targetScale,
              y: -14,
              ease: 'none',
              scrollTrigger: {
                trigger: nextSlot,
                start: 'top 86%',
                end: () => `top ${88 + idx * 22}px`,
                scrub: 0.45,
                invalidateOnRefresh: true,
              },
            });

            if (dim) {
              gsap.to(dim, {
                opacity: 0.56,
                ease: 'none',
                scrollTrigger: {
                  trigger: nextSlot,
                  start: 'top 86%',
                  end: () => `top ${88 + idx * 22}px`,
                  scrub: 0.45,
                  invalidateOnRefresh: true,
                },
              });
            }
          });
        }
      });
    }, sectionRef);

    const rafId = window.requestAnimationFrame(() => {
      if (document.body.style.overflow !== 'hidden') {
        ScrollTrigger.refresh();
      }
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      ctx.revert();
    };
  }, []);

  // 4 — Subtle scroll-velocity skew via gsap.quickTo smoothly returning to 0deg
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || prefersReducedMotion()) return;

    const skewEls = Array.from(section.querySelectorAll<HTMLElement>('.work-card-skew'));
    if (skewEls.length === 0) return;

    const skewTos = skewEls.map((el) =>
      gsap.quickTo(el, 'skewY', {
        duration: 0.42,
        ease: 'power3.out',
      })
    );

    let inView = false;
    let tickerAttached = false;
    let wasSettled = true;

    const tick = () => {
      if (!inView) return;
      const v = getScrollVelocity();
      const isIdle = Math.abs(v) < 0.06;

      if (isIdle) {
        if (!wasSettled) {
          for (const toSkew of skewTos) toSkew(0);
          wasSettled = true;
        }
        return;
      }

      wasSettled = false;
      const clampedSkew = gsap.utils.clamp(-2.4, 2.4, v * 0.072);
      for (const toSkew of skewTos) {
        toSkew(clampedSkew);
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView && !tickerAttached) {
          gsap.ticker.add(tick);
          tickerAttached = true;
        } else if (!inView && tickerAttached) {
          for (const toSkew of skewTos) toSkew(0);
          wasSettled = true;
          gsap.ticker.remove(tick);
          tickerAttached = false;
        }
      },
      { rootMargin: '160px 0px' }
    );

    io.observe(section);

    return () => {
      if (tickerAttached) {
        gsap.ticker.remove(tick);
      }
      io.disconnect();
      gsap.set(skewEls, { clearProps: 'transform' });
    };
  }, []);

  return (
    <section
      id="work"
      ref={sectionRef}
      className="relative w-full bg-monolith text-canvas"
    >
      {/* Crisp 1px Top Grid Boundary */}
      <div className="flex items-center justify-between border-b border-monolith-border px-[3vw] py-3 font-mono text-[11px] font-bold uppercase tracking-telemetry">
        <span className="text-[#C8FF00]">01 — SELECTED WORKS</span>
        <span className="tabular-telemetry text-canvas/55">04 PROJECTS</span>
      </div>

      {/* Lando-Style Scroll-Scrubbed Kinetic Display Header */}
      <div
        ref={headerWrapRef}
        className="overflow-hidden border-b border-monolith-border py-10 sm:py-14 md:py-20"
      >
        <h2 className="px-[3vw] font-sans text-[16.5vw] font-extrabold uppercase leading-[0.82] tracking-[-0.065em] text-canvas md:text-[12.2vw]">
          <span
            ref={headlineTopRef}
            className="block origin-left whitespace-nowrap will-change-transform"
          >
            SELECTED
          </span>
          <span
            ref={headlineBottomRef}
            className="mt-[0.04em] flex origin-right items-start justify-end whitespace-nowrap text-[#C8FF00] will-change-transform"
          >
            <span>WORKS</span>
            <span className="ml-[0.12em] mt-[0.06em] font-serif text-[0.22em] font-normal italic tracking-normal text-canvas/65">
              (04)
            </span>
          </span>
        </h2>
      </div>

      {/* Sticky Layered Card Stack (01 – 04) */}
      <div className="mx-auto w-full max-w-[1480px] px-[3vw] py-12 sm:py-16 md:py-24">
        {WORKS.map((item, idx) => (
          <WorkCard
            key={item.index}
            item={item}
            stackIndex={idx}
            isLast={idx === WORKS.length - 1}
            onOpenDeck={handleOpenDeck}
          />
        ))}
      </div>

      {/* Reusable Brutalist-Swiss Slide Deck Modal */}
      <ProjectDeckModal
        isOpen={isDeckOpen}
        deck={activeDeck}
        onClose={handleCloseDeck}
      />
    </section>
  );
}
