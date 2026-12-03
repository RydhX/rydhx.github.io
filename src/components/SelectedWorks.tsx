import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import SpatialHairlineOverlay, { type DropVariant } from './SpatialHairlineOverlay';
import ProjectDeckModal, { type ProjectDeckConfig } from './ProjectDeckModal';

gsap.registerPlugin(ScrollTrigger);

type PlateShape = 'cinema' | 'portrait' | 'square' | 'wide';
type PlateAlign = 'high' | 'low' | 'center';

interface DropItem {
  index: string;
  title: string;
  category: string;
  caption: string;
  image: string;
  imageFocus: string;
  variant: DropVariant;
  shape: PlateShape;
  align: PlateAlign;
  href?: string;
  deck?: ProjectDeckConfig;
}

const SDSS_JAKSEL_SLIDES = Array.from(
  { length: 15 },
  (_, idx) =>
    `${import.meta.env.BASE_URL}assets/decks/sdss-jaksel/slide-${String(idx + 1).padStart(2, '0')}.webp`
);

const DROPS: DropItem[] = [
  {
    index: '01',
    title: 'AETHER 3D FLOOD ENGINE',
    category: 'THREE.JS / GLSL / WEB WORKER',
    caption: 'Live 3D flood & landslide Monte Carlo simulation engine.',
    image: `${import.meta.env.BASE_URL}assets/aether-cover.webp`,
    imageFocus: 'object-center',
    variant: 'flood',
    shape: 'cinema',
    align: 'low',
    href: 'https://aether.rydhx.art',
  },
  {
    index: '02',
    title: 'INTIVA SPATIAL OS',
    category: 'ENTERPRISE WEBGIS',
    caption: 'Million-polygon parcel intelligence built for field command.',
    image: `${import.meta.env.BASE_URL}assets/foto/gsp-2.webp`,
    imageFocus: 'object-[50%_62%]',
    variant: 'webgis',
    shape: 'portrait',
    align: 'high',
  },
  {
    index: '03',
    title: 'RETAIL SITE MCDA',
    category: 'ESDA / VIKOR MCDA / GIS',
    caption: 'Blue Ocean coffee shop site selection across 1,598 South Jakarta hexbins.',
    image: `${import.meta.env.BASE_URL}assets/foto/fotoku-1.webp`,
    imageFocus: 'object-[50%_42%]',
    variant: 'mcda',
    shape: 'square',
    align: 'center',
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
    variant: 'urban',
    shape: 'wide',
    align: 'high',
  },
];

/**
 * Plate geometry. Desktop sizes are height-driven (svh) so every plate keeps
 * its exact ratio inside the pinned stage; mobile falls back to width + ratio.
 */
const SHAPES: Record<PlateShape, { article: string; frame: string }> = {
  cinema: {
    article: 'w-full lg:w-[calc(38svh*21/9)]',
    frame: 'aspect-[21/9] lg:aspect-auto lg:h-[38svh]',
  },
  portrait: {
    article: 'w-[74%] self-end lg:w-[calc(60svh*3/4)] lg:self-auto',
    frame: 'aspect-[3/4] lg:aspect-auto lg:h-[60svh]',
  },
  square: {
    article: 'w-[82%] lg:w-[46svh]',
    frame: 'aspect-square lg:aspect-auto lg:h-[46svh]',
  },
  wide: {
    article: 'w-full lg:w-[calc(42svh*16/10)]',
    frame: 'aspect-[16/10] lg:aspect-auto lg:h-[42svh]',
  },
};

const ALIGN: Record<PlateAlign, string> = {
  high: 'lg:justify-start lg:pt-[3svh]',
  low: 'lg:justify-end lg:pb-[5svh]',
  center: 'lg:justify-center',
};

// Where the ghost index sits relative to its plate
const INDEX_POS: Record<PlateAlign, string> = {
  high: '-bottom-[4vw] -right-[7vw] lg:-bottom-[15vw]',
  low: '-top-[4vw] -left-[5vw] lg:-top-[16vw]',
  center: '-top-[6vw] -right-[9vw] lg:-top-[11vw]',
};

function DropPlate({
  drop,
  isDefaultActive,
  onOpenDeck,
}: {
  drop: DropItem;
  isDefaultActive?: boolean;
  onOpenDeck: (deck: ProjectDeckConfig) => void;
}) {
  const shape = SHAPES[drop.shape];
  const metaFirst = drop.align === 'low';

  const meta = (
    <div className={`relative z-10 flex items-start justify-between gap-6 ${metaFirst ? 'mb-5' : 'mt-5'}`}>
      <div className="min-w-0">
        <div className="mb-2 flex items-center gap-3 font-mono text-[11px] font-bold uppercase tracking-telemetry">
          <span className="text-acid-volt">{drop.index}</span>
          <span className="h-px w-6 bg-canvas/30" />
          <span className="text-canvas/60">{drop.category}</span>
        </div>
        <h3 className="font-sans text-[clamp(1.4rem,2.1vw,2.2rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.045em] text-canvas transition-colors duration-200 group-hover:text-acid-volt">
          {drop.title}
        </h3>
        <p className="mt-2 max-w-[34ch] font-serif text-[17px] italic leading-snug text-canvas/70 md:text-[19px]">
          {drop.caption}
        </p>
      </div>
      <span
        aria-hidden="true"
        className="shrink-0 pt-1 font-mono text-xl leading-none text-canvas/35 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-acid-volt"
      >
        ↗
      </span>
    </div>
  );

  const plateClassName = `drop-plate group relative flex shrink-0 flex-col outline-none lg:h-full ${shape.article} ${ALIGN[drop.align]}`;

  const content = (
    <>
      {metaFirst && meta}

      <div className="relative">
        {/* Oversized ghost index — slower horizontal parallax */}
        <span
          aria-hidden="true"
          className={`drop-index pointer-events-none absolute z-0 select-none font-sans text-[34vw] font-extrabold leading-[0.8] tracking-[-0.07em] text-canvas opacity-[0.06] lg:text-[24vw] ${INDEX_POS[drop.align]}`}
        >
          {drop.index}
        </span>

        {/* Masked editorial plate */}
        <div className={`drop-frame relative z-10 w-full overflow-hidden bg-monolith-deep ${shape.frame}`}>
          <div className="drop-img-wrap absolute inset-y-0 -left-[7%] w-[114%]">
            <img
              src={drop.image}
              alt={drop.title}
              loading="lazy"
              decoding="async"
              className={`h-full w-full object-cover ${drop.imageFocus} opacity-60 grayscale contrast-125 transition-[transform,opacity,filter] duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.08] group-hover:opacity-90 group-hover:grayscale-0 group-focus-visible:scale-[1.08] group-focus-visible:opacity-90`}
            />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-monolith-deep/80 via-monolith-deep/10 to-transparent" />
          <SpatialHairlineOverlay variant={drop.variant} />
        </div>

        {/* Corner targeting reticles (+) with Signal Pulse center dot */}
        <span aria-hidden="true" className="reticle reticle-tl z-20">
          <span className="reticle-dot" />
        </span>
        <span aria-hidden="true" className="reticle reticle-tr z-20">
          <span className="reticle-dot" />
        </span>
        <span aria-hidden="true" className="reticle reticle-bl z-20">
          <span className="reticle-dot" />
        </span>
        <span aria-hidden="true" className="reticle reticle-br z-20">
          <span className="reticle-dot" />
        </span>
      </div>

      {!metaFirst && meta}
    </>
  );

  if (drop.href) {
    return (
      <a
        href={drop.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${drop.index} — ${drop.title}`}
        data-cursor="VIEW"
        data-active={isDefaultActive ? '1' : '0'}
        className={plateClassName}
      >
        {content}
      </a>
    );
  }

  if (drop.deck) {
    return (
      <button
        type="button"
        onClick={() => onOpenDeck(drop.deck!)}
        aria-label={`${drop.index} — ${drop.title} (Open slide deck)`}
        data-cursor="VIEW"
        data-active={isDefaultActive ? '1' : '0'}
        className={`${plateClassName} text-left`}
      >
        {content}
      </button>
    );
  }

  return (
    <article
      data-cursor="VIEW"
      data-active={isDefaultActive ? '1' : '0'}
      tabIndex={0}
      className={plateClassName}
    >
      {content}
    </article>
  );
}

export default function SelectedWorks() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const counterIndexRef = useRef<HTMLSpanElement>(null);
  const [activeDeck, setActiveDeck] = useState<ProjectDeckConfig | null>(null);
  const [isDeckOpen, setIsDeckOpen] = useState(false);

  const handleOpenDeck = useCallback((deck: ProjectDeckConfig) => {
    setActiveDeck(deck);
    setIsDeckOpen(true);
  }, []);

  const handleCloseDeck = useCallback(() => {
    setIsDeckOpen(false);
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add('(min-width: 1024px)', () => {
        const stage = stageRef.current;
        const track = trackRef.current;
        if (!stage || !track) return;

        const plates = gsap.utils.toArray<HTMLElement>('.drop-plate', track);
        const proxy = { skew: 0 };
        const skewSetter = gsap.quickSetter(plates, 'skewX', 'deg');

        const getScrollDistance = () => Math.max(0, track.scrollWidth - stage.clientWidth);

        const horizontalTween = gsap.to(track, {
          x: () => -getScrollDistance(),
          ease: 'none',
          scrollTrigger: {
            trigger: stage,
            pin: true,
            scrub: 1,
            start: 'top 56px',
            end: () => `+=${getScrollDistance() + 320}`,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (progressRef.current) {
                gsap.set(progressRef.current, { scaleX: self.progress });
              }

              const currentIdx = Math.min(
                DROPS.length,
                Math.max(1, Math.floor(self.progress * DROPS.length + 0.15))
              );

              if (counterIndexRef.current) {
                const nextText = `0${currentIdx}`;
                if (counterIndexRef.current.textContent !== nextText) {
                  counterIndexRef.current.textContent = nextText;
                }
              }

              plates.forEach((plate, idx) => {
                const active = idx === currentIdx - 1 ? '1' : '0';
                if (plate.dataset.active !== active) {
                  plate.dataset.active = active;
                }
              });

              const targetSkew = gsap.utils.clamp(-3, 3, self.getVelocity() / -600);
              if (Math.abs(targetSkew) > Math.abs(proxy.skew)) {
                proxy.skew = targetSkew;
                gsap.to(proxy, {
                  skew: 0,
                  duration: 0.7,
                  ease: 'power3.out',
                  overwrite: true,
                  onUpdate: () => skewSetter(proxy.skew),
                });
              }
            },
          },
        });

        // Per-plate parallax driven by the horizontal container animation
        plates.forEach((plate) => {
          const index = plate.querySelector('.drop-index');
          const imgWrap = plate.querySelector('.drop-img-wrap');

          if (index) {
            gsap.fromTo(
              index,
              { x: () => -window.innerWidth * 0.14 },
              {
                x: () => window.innerWidth * 0.14,
                ease: 'none',
                scrollTrigger: {
                  trigger: plate,
                  containerAnimation: horizontalTween,
                  start: 'left right',
                  end: 'right left',
                  scrub: true,
                  invalidateOnRefresh: true,
                },
              }
            );
          }

          if (imgWrap) {
            gsap.fromTo(
              imgWrap,
              { xPercent: -5 },
              {
                xPercent: 5,
                ease: 'none',
                scrollTrigger: {
                  trigger: plate,
                  containerAnimation: horizontalTween,
                  start: 'left right',
                  end: 'right left',
                  scrub: true,
                },
              }
            );
          }
        });

        return () => {
          horizontalTween.kill();
          gsap.set(plates, { clearProps: 'all' });
          gsap.set(track, { clearProps: 'all' });
        };
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="work"
      ref={sectionRef}
      data-path="0.97 0.03 0.96"
      data-path-label="WP.01 // DROPS"
      className="relative w-full bg-monolith pt-[3vw] text-canvas"
    >
      <div
        ref={stageRef}
        className="relative z-10 flex w-full flex-col overflow-hidden lg:h-[calc(100svh-3.5rem)]"
      >
        {/* Telemetry rail */}
        <div className="flex items-center justify-between border-b border-monolith-border px-[3vw] py-3 font-mono text-[11px] font-medium uppercase tracking-telemetry">
          <span className="text-acid-volt">01 — SELECTED DROPS</span>
          <span className="tabular-telemetry text-canvas/60">
            <span ref={counterIndexRef} className="text-canvas">
              01
            </span>
            <span className="mx-1.5 font-bold text-signal-pulse">/</span>
            <span>0{DROPS.length}</span>
          </span>
        </div>

        {/* Gallery track: horizontal on desktop, staggered stack on mobile */}
        <div className="relative min-h-0 flex-1 pt-12 lg:pt-0">
          <div
            ref={trackRef}
            className="flex flex-col gap-[22vw] px-[5vw] pb-24 lg:h-full lg:w-max lg:flex-row lg:items-stretch lg:gap-[7vw] lg:px-[3vw] lg:pb-0"
          >
            {/* Intro slab */}
            <div className="relative flex shrink-0 flex-col justify-between lg:h-full lg:w-[36vw] lg:py-[5svh]">
              <h2 className="font-sans text-[19vw] font-extrabold uppercase leading-[0.8] tracking-[-0.065em] text-canvas lg:text-[10.5vw]">
                SELECTED
                <br />
                <span className="text-acid-volt">DROPS</span>
                <span className="ml-[0.08em] align-top font-serif text-[0.22em] font-normal italic tracking-normal text-canvas/70">
                  (04)
                </span>
              </h2>
              <p className="mt-6 hidden font-mono text-[11px] font-bold uppercase tracking-telemetry text-canvas/45 lg:block">
                SCROLL TO TRAVERSE →
              </p>
            </div>

            {DROPS.map((drop, idx) => (
              <DropPlate
                key={drop.index}
                drop={drop}
                isDefaultActive={idx === 0}
                onOpenDeck={handleOpenDeck}
              />
            ))}

            {/* Tail spacer so the last plate can settle mid-screen */}
            <div aria-hidden="true" className="hidden shrink-0 lg:block lg:w-[6vw]" />
          </div>
        </div>

        {/* Desktop kinetic scrub rail */}
        <div className="hidden h-[2px] w-full bg-monolith-border lg:block">
          <div
            ref={progressRef}
            className="h-full w-full origin-left scale-x-0 bg-acid-volt will-change-transform"
          />
        </div>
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
