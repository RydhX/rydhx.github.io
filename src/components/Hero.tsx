import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { mountMechaHero, type MechaHeroController } from '../lib/mechaHero';
import PilotCommsHud from './PilotCommsHud';

gsap.registerPlugin(ScrollTrigger);

interface HeroProps {
  isReady: boolean;
}

const BASE_LAT = 6.9175;
const BASE_LNG = 107.6191;

const DECK_RADIALS = [-260, 20, 270, 480, 650, 800, 950, 1120, 1330, 1580, 1860];
const DECK_ROWS = [700, 730, 766, 810, 864, 930];
const GANTRY_TICKS = [180, 280, 380, 480, 580];

export default function Hero({ isReady }: HeroProps) {
  const heroWrapperRef = useRef<HTMLElement>(null);
  const mechaContainerRef = useRef<HTMLDivElement>(null);
  const mechaRef = useRef<MechaHeroController | null>(null);
  const explodeProgressRef = useRef(0);
  const hudExplodedRef = useRef(false);
  const [isHudExploded, setIsHudExploded] = useState(false);
  const lineTopRef = useRef<HTMLSpanElement>(null);
  const lineBottomRef = useRef<HTMLSpanElement>(null);
  const coordsRef = useRef<HTMLSpanElement>(null);
  const armorTelemetryRef = useRef<HTMLSpanElement>(null);

  // Defer 3D Mecha WebGL mount by ~180ms so Preloader animates at locked 60fps
  useEffect(() => {
    const container = mechaContainerRef.current;
    if (!container) return;

    let disposed = false;
    let idleId: number | null = null;

    const initMecha = () => {
      if (disposed || !mechaContainerRef.current) return;
      const instance = mountMechaHero(mechaContainerRef.current, {
        initialPose: 'hover',
        autoRotate: true,
        autoRotateSpeed: 0.75,
        enableZoom: false,
        rimLightColor: 0xb8f200,
      });
      instance.setExplode(explodeProgressRef.current);
      mechaRef.current = instance;
      mechaContainerRef.current.style.opacity = '1';
    };

    const timerId = window.setTimeout(() => {
      if ('requestIdleCallback' in window) {
        idleId = window.requestIdleCallback(initMecha, { timeout: 100 });
      } else {
        initMecha();
      }
    }, 180);

    return () => {
      disposed = true;
      window.clearTimeout(timerId);
      if (idleId !== null && 'cancelIdleCallback' in window) {
        window.cancelIdleCallback(idleId);
      }
      mechaRef.current?.destroy();
      mechaRef.current = null;
    };
  }, []);

  // Live mouse-reactive Bandung spatial coordinates (DOM ref update, zero React re-renders)
  useEffect(() => {
    let raf = 0;
    const handleMouseMove = (e: MouseEvent) => {
      const wrapper = heroWrapperRef.current;
      if (raf || (wrapper && window.scrollY > wrapper.offsetHeight)) return;
      const clientX = e.clientX;
      const clientY = e.clientY;
      raf = window.requestAnimationFrame(() => {
        if (coordsRef.current) {
          const nx = clientX / Math.max(window.innerWidth, 1) - 0.5;
          const ny = clientY / Math.max(window.innerHeight, 1) - 0.5;
          const lat = (BASE_LAT + ny * 0.0142).toFixed(4);
          const lng = (BASE_LNG + nx * 0.0186).toFixed(4);
          coordsRef.current.textContent = `-${lat}° S // ${lng}° E`;
        }
        raf = 0;
      });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  // Entry reveal synced with Preloader curtain
  useEffect(() => {
    if (!isReady) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });

      tl.fromTo(
        '.hero-line-inner',
        { yPercent: 108 },
        { yPercent: 0, duration: 1.25, stagger: 0.09 },
        0.05
      );

      tl.fromTo(
        '.hero-fade',
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.9, stagger: 0.06 },
        0.42
      );
    }, heroWrapperRef);

    return () => ctx.revert();
  }, [isReady]);

  // Scroll-driven exploded armor choreography across the pinned Hero runway
  useEffect(() => {
    const heroWrapper = heroWrapperRef.current;
    if (!heroWrapper) return;

    const ctx = gsap.context(() => {
      const proxy = { explode: 0 };

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: heroWrapper,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
        onUpdate: () => {
          explodeProgressRef.current = proxy.explode;
          mechaRef.current?.setExplode(proxy.explode);
          if (armorTelemetryRef.current) {
            const pct = String(Math.round(proxy.explode * 100)).padStart(3, '0');
            armorTelemetryRef.current.textContent = `SEP // ${pct}%`;
          }
          const nextExploded = proxy.explode >= 0.2;
          if (nextExploded !== hudExplodedRef.current) {
            hudExplodedRef.current = nextExploded;
            setIsHudExploded(nextExploded);
          }
        },
      });

      tl.to(proxy, { explode: 1, ease: 'none', duration: 1 }, 0);
      tl.to(lineTopRef.current, { xPercent: 1.6, ease: 'none', duration: 1 }, 0);
      tl.to(lineBottomRef.current, { xPercent: -1.4, ease: 'none', duration: 1 }, 0);
    }, heroWrapperRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="top"
      ref={heroWrapperRef}
      data-path="0.97 0.95"
      data-path-label="WP.00 // ORIGIN"
      className="relative h-[135svh] w-full bg-monolith-deep md:h-[175svh]"
    >
      {/* Sticky Full-Viewport Studio Bay Stage */}
      <div className="mecha-hangar-chamber sticky top-0 h-[100svh] w-full overflow-hidden">
        {/* Zero-WebGL Architectural Hangar Bay & Perspective Deck Hairlines */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1600 1000"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
          fill="none"
        >
          <defs>
            <linearGradient id="hangar-key-cone" x1="800" y1="56" x2="800" y2="760" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E4EEF8" stopOpacity="0.068" />
              <stop offset="48%" stopColor="#E4EEF8" stopOpacity="0.022" />
              <stop offset="100%" stopColor="#E4EEF8" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="hangar-volt-cone" x1="560" y1="64" x2="860" y2="720" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#B8F200" stopOpacity="0.036" />
              <stop offset="55%" stopColor="#B8F200" stopOpacity="0.01" />
              <stop offset="100%" stopColor="#B8F200" stopOpacity="0" />
            </linearGradient>
            <clipPath id="hangar-deck-clip">
              <rect x="0" y="675" width="1600" height="325" />
            </clipPath>
          </defs>

          {/* Overhead cool-white + faint Acid Volt studio key-light cones */}
          <polygon points="560,56 1040,56 1340,780 260,780" fill="url(#hangar-key-cone)" />
          <polygon points="460,56 820,56 1060,760 220,760" fill="url(#hangar-volt-cone)" />

          {/* Structural gantry columns, upper chamfers & ceiling light rig */}
          <g stroke="rgba(244,244,242,0.075)" strokeWidth="1">
            <line x1="48" y1="56" x2="48" y2="960" vectorEffect="non-scaling-stroke" />
            <line x1="1552" y1="56" x2="1552" y2="960" vectorEffect="non-scaling-stroke" />
            <line x1="248" y1="96" x2="248" y2="675" stroke="rgba(244,244,242,0.045)" vectorEffect="non-scaling-stroke" />
            <line x1="1352" y1="96" x2="1352" y2="675" stroke="rgba(244,244,242,0.045)" vectorEffect="non-scaling-stroke" />

            {/* Angled upper gantry trusses */}
            <path d="M 48 210 L 188 96 L 1412 96 L 1552 210" vectorEffect="non-scaling-stroke" />
            <line x1="560" y1="96" x2="520" y2="56" vectorEffect="non-scaling-stroke" />
            <line x1="1040" y1="96" x2="1080" y2="56" vectorEffect="non-scaling-stroke" />
            <line x1="560" y1="112" x2="1040" y2="112" stroke="rgba(184,242,0,0.22)" vectorEffect="non-scaling-stroke" />

            {/* Outer pier elevation calibration ticks */}
            {GANTRY_TICKS.map((y) => (
              <g key={y}>
                <line x1="48" y1={y} x2="60" y2={y} vectorEffect="non-scaling-stroke" />
                <line x1="1540" y1={y} x2="1552" y2={y} vectorEffect="non-scaling-stroke" />
              </g>
            ))}
          </g>

          {/* Rear bulkhead horizon datum */}
          <line
            x1="48"
            y1="675"
            x2="1552"
            y2="675"
            stroke="rgba(244,244,242,0.09)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />

          {/* Perspective floor grid */}
          <g clipPath="url(#hangar-deck-clip)" stroke="rgba(244,244,242,0.058)" strokeWidth="1">
            {DECK_RADIALS.map((targetX) => (
              <line
                key={targetX}
                x1="800"
                y1="545"
                x2={targetX}
                y2="1000"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {DECK_ROWS.map((rowY) => (
              <line
                key={rowY}
                x1="0"
                y1={rowY}
                x2="1600"
                y2={rowY}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>

          {/* Hangar floor turntable calibration rings beneath hovering RX-78V */}
          <ellipse
            cx="800"
            cy="748"
            rx="270"
            ry="44"
            stroke="rgba(244,244,242,0.09)"
            strokeWidth="1"
            strokeDasharray="4 6"
            vectorEffect="non-scaling-stroke"
          />
          <ellipse
            cx="800"
            cy="748"
            rx="184"
            ry="29"
            stroke="rgba(184,242,0,0.2)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
          <line x1="514" y1="748" x2="540" y2="748" stroke="rgba(184,242,0,0.4)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <line x1="1060" y1="748" x2="1086" y2="748" stroke="rgba(184,242,0,0.4)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        </svg>

        {/* Interactive 3D RX-78V Vanguard Mecha Centerpiece */}
        <div
          ref={mechaContainerRef}
          data-mecha-stage=""
          className="absolute inset-0 z-20 opacity-0 transition-opacity duration-500 ease-out"
        />

        {/* Subtle lower floor vignette so foreground editorial display type stays 100% crisp */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[24] h-[36svh] bg-gradient-to-t from-monolith-deep via-monolith-deep/70 to-transparent"
        />

        {/* Extreme-edge vertical gantry telemetry markers (passive, zero controls) */}
        <div
          aria-hidden="true"
          className="hero-fade pointer-events-none absolute left-[0.8vw] top-1/2 z-30 hidden -translate-y-1/2 select-none lg:flex"
        >
          <span className=" rotate-180 whitespace-nowrap font-mono text-[9px] font-medium uppercase tracking-telemetry text-canvas/35 [writing-mode:vertical-rl]">
            HANGAR // SEC-01
          </span>
        </div>

        <div
          aria-hidden="true"
          className="hero-fade pointer-events-none absolute right-[0.8vw] top-1/2 z-30 hidden -translate-y-1/2 select-none items-center gap-2 lg:flex"
        >
          <span className="rotate-90 whitespace-nowrap font-mono text-[9px] font-medium uppercase tracking-telemetry text-canvas/45">
            <span className="mr-1.5 inline-block h-1.5 w-1.5 bg-signal-pulse align-middle" />
            <span ref={armorTelemetryRef} className="tabular-telemetry">
              SEP // 000%
            </span>
          </span>
        </div>

        {/* Non-interactive Foreground Framing Overlay (pointer-events-none lets OrbitControls drag anywhere) */}
        <div className="pointer-events-none relative z-30 flex h-full w-full select-none flex-col pt-[5.75rem] md:pt-14">
          {/* Top Edge-to-Edge Bay Telemetry Rail */}
          <div>
            <div className="hero-fade flex items-center justify-between border-b border-monolith-border bg-monolith-deep/45 px-[3vw] py-2.5 font-mono text-[10px] font-medium uppercase tracking-telemetry text-canvas/60 md:py-3 md:text-[11px]">
              <span className="flex items-center gap-2.5">
                <span className="font-bold text-canvas">©26</span>
                <span aria-hidden="true" className="h-2.5 w-px bg-monolith-border" />
                <span className="inline-flex items-center gap-1.5 text-canvas/75">
                  <span aria-hidden="true" className="h-1.5 w-1.5 bg-signal-pulse" />
                  <span>BAY 01 // VANGUARD</span>
                </span>
              </span>

              <span className="flex items-center gap-2 tabular-telemetry text-acid-volt">
                <span aria-hidden="true" className="relative flex h-2.5 w-2.5 items-center justify-center">
                  <span className="absolute h-full w-full rounded-full border border-signal-pulse/65" />
                  <span className="h-1.5 w-1.5 rounded-full bg-signal-pulse" />
                </span>
                <span ref={coordsRef} className="hidden sm:inline">
                  -6.9175° S // 107.6191° E
                </span>
                <span className="sm:hidden">RX-78V</span>
              </span>

              <span className="hidden items-center gap-2 md:inline-flex">
                <span aria-hidden="true" className="h-1.5 w-1.5 bg-signal-pulse" />
                <span>RX-78V // BANDUNG, ID</span>
              </span>
            </div>

            {/* Editorial Kicker — floating top-left on the open studio field */}
            <p className="hero-fade mt-2.5 max-w-[15ch] pl-[3vw] font-serif text-[clamp(1.25rem,2.15vw,2.35rem)] italic leading-[1.05] text-canvas/90 md:mt-[3.8svh]">
              Raw coordinates.
              <br />
              Visual firepower.
            </p>
          </div>

          {/* Anime/Mecha Pilot Comms HUD — compact top-left strip on mobile, left-middle negative space on desktop */}
          <div className="hero-fade pointer-events-none mt-2.5 px-[3vw] md:my-auto md:pr-0">
            <PilotCommsHud isExploded={isHudExploded} isReady={isReady} />
          </div>

          {/* Monumental Display Name — 100% legible framing the floating 3D mecha */}
          <div className="mt-auto pb-[6.25rem] md:mt-0 md:pb-[4.25rem]">
            <h1 className="font-sans font-extrabold uppercase leading-[0.84] tracking-[-0.06em] text-canvas">
              <span className="block overflow-hidden">
                <span
                  ref={lineTopRef}
                  className="block whitespace-nowrap pl-[1.2vw] will-change-transform [text-shadow:0_8px_28px_rgba(14,14,14,0.88)]"
                >
                  <span className="hero-line-inner block text-[15.2vw] md:text-[13vw]">
                    RIDHO ALIF
                  </span>
                </span>
              </span>

              <span
                ref={lineBottomRef}
                className="flex items-end justify-between gap-[2vw] pr-[1.2vw] will-change-transform [text-shadow:0_8px_28px_rgba(14,14,14,0.88)]"
              >
                <span className="mb-[1.6vw] block overflow-hidden pl-[3vw]">
                  <span className="hero-line-inner block font-sans text-[3.6vw] font-extrabold leading-[0.92] tracking-[-0.035em] md:text-[2.15vw]">
                    <span className="block text-acid-volt">SPATIAL DATA &amp;</span>
                    <span className="block text-canvas">VISUAL DESIGNER</span>
                  </span>
                </span>
                <span className="block overflow-hidden">
                  <span className="hero-line-inner block text-[15.2vw] md:text-[13vw]">UTAMA</span>
                </span>
              </span>
            </h1>
          </div>
        </div>

        {/* Extreme Bottom Bay Datum Line */}
        <div
          aria-hidden="true"
          className="hero-fade pointer-events-none absolute inset-x-[3vw] bottom-3 z-30 flex select-none items-center justify-between font-mono text-[9px] uppercase tracking-telemetry text-canvas/40 md:text-[10px]"
        >
          <span className="inline-flex items-center gap-2">
            <span className="h-1.5 w-1.5 bg-acid-volt/80" />
            <span>SYS // HOVER-LOCK ACTIVE</span>
          </span>
          <span className="hidden text-canvas/30 sm:inline">ORBIT ENABLED // SCROLL TO EXPLODE</span>
        </div>
      </div>
    </section>
  );
}
