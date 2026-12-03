import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { mountMechaHero, type MechaHeroController } from '../lib/mechaHero';
import PilotCommsHud from './PilotCommsHud';

gsap.registerPlugin(ScrollTrigger);

interface HeroProps {
  isReady: boolean;
}

export default function Hero({ isReady }: HeroProps) {
  const heroWrapperRef = useRef<HTMLElement>(null);
  const mechaContainerRef = useRef<HTMLDivElement>(null);
  const mechaRef = useRef<MechaHeroController | null>(null);
  const explodeProgressRef = useRef(0);
  const hudExplodedRef = useRef(false);
  const [isHudExploded, setIsHudExploded] = useState(false);
  const lineTopRef = useRef<HTMLSpanElement>(null);
  const lineBottomRef = useRef<HTMLSpanElement>(null);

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

        {/* Subtle lower dusk-to-monolith gradient so display typography stays 100% crisp */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[24] h-[32svh] bg-gradient-to-t from-monolith-deep via-monolith-deep/60 to-transparent"
        />

        {/* Non-interactive Foreground Framing Overlay (pointer-events-none lets OrbitControls drag anywhere) */}
        <div className="pointer-events-none relative z-30 flex h-full w-full select-none flex-col pt-6 md:pt-10">
          {/* Anime/Mecha Pilot Comms HUD */}
          <div className="hero-fade pointer-events-none mt-2 px-[3vw] md:my-auto md:pr-0">
            <PilotCommsHud isExploded={isHudExploded} isReady={isReady} />
          </div>

          {/* Monumental Display Name — 100% visual hierarchy framing the floating RX-78V & dusk skyline */}
          <div className="mt-auto pb-[2.75rem] md:mt-0 md:pb-[2.6rem]">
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
