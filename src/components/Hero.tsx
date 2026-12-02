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

  // Defer 3D Mecha + Dusk Cityscape WebGL mount by ~180ms so Preloader animates at locked 60fps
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
        rimLightColor: 0xff6b35,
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
      {/* Sticky Full-Viewport 3D Japanese Dusk Stage */}
      <div className="mecha-dusk-stage sticky top-0 h-[100svh] w-full overflow-hidden">
        {/* Interactive 3D RX-78V Vanguard + Low-Poly Dusk Japanese Cityscape */}
        <div
          ref={mechaContainerRef}
          data-mecha-stage=""
          className="absolute inset-0 z-20 opacity-0 transition-opacity duration-500 ease-out"
        />

        {/* Ghosted Background-Layer Telemetry Readouts (opacity 0.18-0.22 + mix-blend-screen) */}
        <div
          aria-hidden="true"
          className="hero-fade pointer-events-none absolute inset-x-0 top-0 z-[21] select-none"
        >
          <div className="flex items-center justify-between border-b border-canvas/[0.06] px-[3vw] py-2.5 font-mono text-[10px] font-medium uppercase tracking-telemetry text-canvas opacity-[0.22] mix-blend-screen md:py-3 md:text-[11px]">
            <span className="flex items-center gap-2.5">
              <span className="font-bold">©26</span>
              <span className="h-2.5 w-px bg-canvas/30" />
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 bg-canvas/70" />
                <span>BAY 01 // VANGUARD</span>
              </span>
            </span>

            <span className="flex items-center gap-2 tabular-telemetry">
              <span className="relative flex h-2 w-2 items-center justify-center">
                <span className="absolute h-full w-full rounded-full border border-canvas/60" />
                <span className="h-1 w-1 rounded-full bg-canvas" />
              </span>
              <span ref={coordsRef} className="hidden sm:inline">
                -6.9175° S // 107.6191° E
              </span>
              <span className="sm:hidden">RX-78V</span>
            </span>

            <span className="hidden items-center gap-2 md:inline-flex">
              <span className="h-1.5 w-1.5 bg-canvas/70" />
              <span>RX-78V // BANDUNG, ID</span>
            </span>
          </div>
        </div>

        {/* Right-Edge Ghosted Vertical Armor Separation Telemetry */}
        <div
          aria-hidden="true"
          className="hero-fade pointer-events-none absolute right-[0.8vw] top-1/2 z-[21] hidden -translate-y-1/2 select-none items-center gap-2 lg:flex"
        >
          <span className="rotate-90 whitespace-nowrap font-mono text-[9px] font-medium uppercase tracking-telemetry text-canvas opacity-[0.20] mix-blend-screen">
            <span className="mr-1.5 inline-block h-1.5 w-1.5 bg-canvas/80 align-middle" />
            <span ref={armorTelemetryRef} className="tabular-telemetry">
              SEP // 000%
            </span>
          </span>
        </div>

        {/* Ghosted Bottom Datum Readout */}
        <div
          aria-hidden="true"
          className="hero-fade pointer-events-none absolute inset-x-[3vw] bottom-3 z-[25] select-none"
        >
          <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-telemetry text-canvas opacity-[0.19] mix-blend-screen md:text-[10px]">
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 bg-canvas/80" />
              <span>SYS // HOVER-LOCK ACTIVE</span>
            </span>
            <span className="hidden sm:inline">ORBIT ENABLED // SCROLL TO EXPLODE</span>
          </div>
        </div>

        {/* Subtle lower dusk-to-monolith gradient so display typography stays 100% crisp */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[24] h-[32svh] bg-gradient-to-t from-monolith-deep via-monolith-deep/60 to-transparent"
        />

        {/* Non-interactive Foreground Framing Overlay (pointer-events-none lets OrbitControls drag anywhere) */}
        <div className="pointer-events-none relative z-30 flex h-full w-full select-none flex-col pt-11 md:pt-12">
          {/* Anime/Mecha Pilot Comms HUD — clean top-left on mobile, unobstructed left-middle on desktop */}
          <div className="hero-fade pointer-events-none mt-2 px-[3vw] md:my-auto md:pr-0">
            <PilotCommsHud isExploded={isHudExploded} isReady={isReady} />
          </div>

          {/* Monumental Display Name — 100% visual hierarchy framing the floating RX-78V & dusk skyline */}
          <div className="mt-auto pb-[3.25rem] md:mt-0 md:pb-[2.85rem]">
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
      </div>
    </section>
  );
}
