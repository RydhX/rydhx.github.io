import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../lib/lenis';

gsap.registerPlugin(ScrollTrigger);

interface ReceiptRow {
  index: string;
  year: string;
  role: string;
  org: string;
  impact: string;
  metric: string;
  image: string;
  imageFocus: string;
}

// Concise table cells (5 words max)
const RECEIPTS: ReceiptRow[] = [
  {
    index: '01',
    year: '2025—26',
    role: 'SPATIAL FRONTEND ARCHITECT',
    org: 'INTIVA STUDIO',
    impact: 'Shipped enterprise WebGIS at scale',
    metric: '1.2M PARCELS @ 60FPS',
    image: `${import.meta.env.BASE_URL}assets/foto/gsp-2.webp`,
    imageFocus: 'object-[50%_58%]',
  },
  {
    index: '02',
    year: '2024—25',
    role: 'GIS & 3D ENGINEER',
    org: 'AETHER LABS',
    impact: 'Built real-time terrain flood engine',
    metric: 'LIVE WATERSHED MESH',
    image: `${import.meta.env.BASE_URL}assets/aether-cover.webp`,
    imageFocus: 'object-center',
  },
  {
    index: '03',
    year: '2023—24',
    role: 'SPATIAL DATA DESIGNER',
    org: 'DOCI INDEPENDENT',
    impact: 'Directed retail MCDA site models',
    metric: 'VIKOR HEXBIN ENGINE',
    image: `${import.meta.env.BASE_URL}assets/sdss-cover.webp`,
    imageFocus: 'object-center',
  },
  {
    index: '04',
    year: '2022—23',
    role: 'VISUAL & GEOSPATIAL LEAD',
    org: 'BANDUNG URBAN LAB',
    impact: 'Unified cartography and brand systems',
    metric: 'URBAN TELEMETRY GRID',
    image: `${import.meta.env.BASE_URL}assets/foto/gsp-1.webp`,
    imageFocus: 'object-center',
  },
];

const BASE_TILT = -2.5;
const CARD_WIDTH = 288;
const CARD_HEIGHT = 216;

interface TrackRecordProps {
  onOpenCv: () => void;
}

export default function TrackRecord({ onOpenCv }: TrackRecordProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const rowsWrapRef = useRef<HTMLDivElement>(null);
  const plateOuterRef = useRef<HTMLDivElement>(null);
  const plateInnerRef = useRef<HTMLDivElement>(null);
  const reelRef = useRef<HTMLDivElement>(null);

  const [activeIdx, setActiveIdx] = useState(0);
  const isVisibleRef = useRef(false);
  const pointerRef = useRef({ x: 0, y: 0, time: 0 });
  const settleTimerRef = useRef<number>(0);

  // Scroll entry stagger for Swiss rows
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.receipt-row',
        { y: 22, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.07,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 78%',
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  // Desktop cursor-following floating preview plate (gsap.quickTo + velocity tilt)
  useEffect(() => {
    const media = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1024px)');
    if (!media.matches) return;

    const outer = plateOuterRef.current;
    const inner = plateInnerRef.current;
    const rowsWrap = rowsWrapRef.current;
    if (!outer || !inner || !rowsWrap) return;

    const reduced = prefersReducedMotion();

    gsap.set(inner, { autoAlpha: 0, scale: 0.88, rotation: BASE_TILT });

    const xTo = gsap.quickTo(outer, 'x', {
      duration: reduced ? 0.05 : 0.34,
      ease: 'power3.out',
    });
    const yTo = gsap.quickTo(outer, 'y', {
      duration: reduced ? 0.05 : 0.34,
      ease: 'power3.out',
    });
    const rotTo = gsap.quickTo(inner, 'rotation', {
      duration: reduced ? 0.05 : 0.42,
      ease: 'power3.out',
    });

    const computeTargetPos = (clientX: number, clientY: number) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const offsetX = clientX + CARD_WIDTH + 44 > vw ? -(CARD_WIDTH + 28) : 28;
      const rawY = clientY - CARD_HEIGHT * 0.48;
      const clampedY = gsap.utils.clamp(72, Math.max(72, vh - CARD_HEIGHT - 20), rawY);
      return { x: clientX + offsetX, y: clampedY };
    };

    const showPlate = (clientX: number, clientY: number) => {
      const { x, y } = computeTargetPos(clientX, clientY);
      if (!isVisibleRef.current) {
        isVisibleRef.current = true;
        gsap.set(outer, { x, y });
        pointerRef.current = { x: clientX, y: clientY, time: performance.now() };
        gsap.to(inner, {
          autoAlpha: 1,
          scale: 1,
          duration: reduced ? 0.1 : 0.32,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      }
    };

    const hidePlate = () => {
      if (!isVisibleRef.current) return;
      isVisibleRef.current = false;
      window.clearTimeout(settleTimerRef.current);
      rotTo(BASE_TILT);
      gsap.to(inner, {
        autoAlpha: 0,
        scale: 0.88,
        duration: reduced ? 0.1 : 0.24,
        ease: 'power3.in',
        overwrite: 'auto',
      });
    };

    const handleMove = (e: MouseEvent) => {
      showPlate(e.clientX, e.clientY);

      const { x, y } = computeTargetPos(e.clientX, e.clientY);
      xTo(x);
      yTo(y);

      if (!reduced) {
        const now = performance.now();
        const dt = Math.max(12, now - pointerRef.current.time);
        const vx = (e.clientX - pointerRef.current.x) / dt;
        const vy = (e.clientY - pointerRef.current.y) / dt;
        const velocityTilt = gsap.utils.clamp(-10, 10, vx * 5.2 - vy * 1.4);
        rotTo(BASE_TILT + velocityTilt);

        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = window.setTimeout(() => {
          rotTo(BASE_TILT);
        }, 90);

        pointerRef.current = { x: e.clientX, y: e.clientY, time: now };
      }
    };

    const handleScroll = () => {
      if (!isVisibleRef.current) return;
      const rect = rowsWrap.getBoundingClientRect();
      const py = pointerRef.current.y;
      if (py < rect.top || py > rect.bottom) {
        hidePlate();
      }
    };

    rowsWrap.addEventListener('mousemove', handleMove, { passive: true });
    rowsWrap.addEventListener('mouseleave', hidePlate);
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.clearTimeout(settleTimerRef.current);
      rowsWrap.removeEventListener('mousemove', handleMove);
      rowsWrap.removeEventListener('mouseleave', hidePlate);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // Slide 4-frame reel smoothly when switching hovered row
  useEffect(() => {
    if (!reelRef.current) return;
    gsap.to(reelRef.current, {
      yPercent: -activeIdx * 25,
      duration: prefersReducedMotion() ? 0.01 : 0.52,
      ease: 'power4.out',
      overwrite: true,
    });
  }, [activeIdx]);

  const activeRow = RECEIPTS[activeIdx] || RECEIPTS[0];

  return (
    <section
      id="receipts"
      ref={sectionRef}
      className="relative w-full bg-monolith text-canvas"
    >
      {/* Top 1px Boundary */}
      <div className="relative z-10 flex items-center justify-between border-b border-monolith-border px-[3vw] py-3 font-mono text-[11px] font-bold uppercase tracking-telemetry">
        <span className="text-[#C8FF00]">03 — THE RECEIPTS</span>
        <span className="tabular-telemetry text-canvas/55">2022 — 2026</span>
      </div>

      <div className="relative z-10 w-full">
        {/* Header Bar + CV Dossier Button */}
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-monolith-border px-[3vw] py-8 md:py-12">
          <h2 className="font-sans text-[clamp(2.4rem,5.6vw,5.4rem)] font-extrabold uppercase leading-[0.84] tracking-[-0.06em] text-canvas">
            THE RECEIPTS
          </h2>

          <button
            type="button"
            onClick={onOpenCv}
            className="inline-flex h-12 items-center border border-[#C8FF00] bg-[#C8FF00] px-6 font-mono text-[11px] font-bold uppercase tracking-telemetry text-monolith-deep transition-colors duration-150 hover:border-canvas hover:bg-canvas"
          >
            OPEN CV DOSSIER ↗
          </button>
        </div>

        {/* Bare 4-Row Swiss Matrix */}
        <div role="table" aria-label="Track record" className="w-full">
          {/* Column Header Row */}
          <div
            role="row"
            className="hidden grid-cols-12 border-b border-monolith-border px-[3vw] py-3.5 font-mono text-[11px] font-medium uppercase tracking-telemetry text-canvas/45 md:grid"
          >
            <div role="columnheader" className="col-span-2">
              YEAR
            </div>
            <div role="columnheader" className="col-span-4">
              ROLE
            </div>
            <div role="columnheader" className="col-span-3">
              ORG
            </div>
            <div role="columnheader" className="col-span-3 text-right">
              IMPACT
            </div>
          </div>

          {/* 4 Data Rows with Full-Row Acid Volt Hover Highlight */}
          <div ref={rowsWrapRef}>
            {RECEIPTS.map((row, idx) => (
              <div
                key={row.year}
                role="row"
                tabIndex={0}
                onMouseEnter={() => setActiveIdx(idx)}
                onFocus={() => setActiveIdx(idx)}
                className={`receipt-row group grid grid-cols-1 gap-1.5 px-[3vw] py-6 outline-none transition-colors duration-150 hover:bg-[#C8FF00] hover:text-monolith-deep focus-visible:bg-[#C8FF00] focus-visible:text-monolith-deep md:grid-cols-12 md:items-baseline md:gap-4 md:py-8 ${
                  idx < RECEIPTS.length - 1 ? 'border-b border-monolith-border' : ''
                }`}
              >
                <div
                  role="cell"
                  className="tabular-telemetry flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-telemetry text-[#C8FF00] transition-colors duration-150 group-hover:text-monolith-deep group-focus-visible:text-monolith-deep md:col-span-2"
                >
                  <span>{row.year}</span>
                </div>
                <div
                  role="cell"
                  className="font-sans text-lg font-extrabold uppercase tracking-[-0.035em] text-canvas transition-colors duration-150 group-hover:text-monolith-deep group-focus-visible:text-monolith-deep md:col-span-4 md:text-2xl"
                >
                  {row.role}
                </div>
                <div
                  role="cell"
                  className="font-mono text-xs font-medium uppercase tracking-telemetry text-canvas/75 transition-colors duration-150 group-hover:text-monolith-deep group-focus-visible:text-monolith-deep md:col-span-3"
                >
                  {row.org}
                </div>
                <div
                  role="cell"
                  className="font-serif text-[18px] italic text-canvas/85 transition-colors duration-150 group-hover:text-monolith-deep group-focus-visible:text-monolith-deep md:col-span-3 md:text-right md:text-[21px]"
                >
                  {row.impact}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Desktop Cursor-Following Clean Preview Plate */}
      <div
        ref={plateOuterRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[80] hidden will-change-transform lg:block"
      >
        <div
          ref={plateInnerRef}
          style={{ opacity: 0, visibility: 'hidden' }}
          className="w-[288px] origin-center border border-[#C8FF00] bg-monolith-deep text-canvas shadow-[10px_10px_0_0_#0E0E0E] will-change-transform"
        >
          {/* Clean Top Strip */}
          <div className="flex items-center justify-between border-b border-monolith-border px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-telemetry">
            <span className="text-[#C8FF00]">{activeRow.index}</span>
            <span className="tabular-telemetry text-canvas/75">{activeRow.year}</span>
          </div>

          {/* 4-Panel Masked Visual Reel (Zero Overlay Clutter) */}
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-monolith">
            <div ref={reelRef} className="h-[400%] w-full will-change-transform">
              {RECEIPTS.map((item) => (
                <div key={item.index} className="relative h-1/4 w-full overflow-hidden">
                  <img
                    src={item.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className={`h-full w-full object-cover ${item.imageFocus}`}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Clean Metric Strip */}
          <div className="border-t border-monolith-border px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas">
            {activeRow.metric}
          </div>
        </div>
      </div>
    </section>
  );
}
