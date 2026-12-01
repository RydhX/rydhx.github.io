import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import TopographicCanvas from './TopographicCanvas';

gsap.registerPlugin(ScrollTrigger);

interface HeroProps {
  isReady: boolean;
}

const BASE_LAT = 6.9175;
const BASE_LNG = 107.6191;

export default function Hero({ isReady }: HeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const photoFrameRef = useRef<HTMLDivElement>(null);
  const photoImgRef = useRef<HTMLImageElement>(null);
  const plateRef = useRef<HTMLDivElement>(null);
  const plateFrameRef = useRef<HTMLDivElement>(null);
  const lineTopRef = useRef<HTMLSpanElement>(null);
  const lineBottomRef = useRef<HTMLSpanElement>(null);
  const coordsRef = useRef<HTMLSpanElement>(null);

  // Live mouse-reactive Bandung coordinates (DOM ref update, zero React re-renders)
  useEffect(() => {
    let raf = 0;
    const handleMouseMove = (e: MouseEvent) => {
      if (raf || window.scrollY > window.innerHeight) return;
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
        photoFrameRef.current,
        { clipPath: 'inset(100% 0% 0% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.35, ease: 'power4.inOut' },
        0.18
      );

      tl.fromTo(
        photoImgRef.current,
        { scale: 1.22 },
        { scale: 1.06, duration: 1.7, ease: 'power3.out' },
        0.18
      );

      tl.fromTo(
        plateFrameRef.current,
        { clipPath: 'inset(0% 0% 100% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'power4.inOut' },
        0.55
      );

      tl.fromTo(
        '.hero-fade',
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.9, stagger: 0.06 },
        0.6
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [isReady]);

  // Multi-speed scroll depth: lines split, photo drifts, depth plate races ahead
  useEffect(() => {
    const ctx = gsap.context(() => {
      const section = sectionRef.current;
      if (!section) return;

      const scrub = {
        trigger: section,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      } as const;

      gsap.fromTo(photoImgRef.current, { yPercent: -5 }, { yPercent: 7, ease: 'none', scrollTrigger: scrub });
      gsap.to(photoFrameRef.current, { yPercent: -14, ease: 'none', scrollTrigger: scrub });
      gsap.to(plateRef.current, { yPercent: -150, rotate: -7, ease: 'none', scrollTrigger: scrub });
      gsap.to(lineTopRef.current, { xPercent: -9, ease: 'none', scrollTrigger: scrub });
      gsap.to(lineBottomRef.current, { xPercent: 7, ease: 'none', scrollTrigger: scrub });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="top"
      ref={sectionRef}
      data-path="0.97 0.58 0.04"
      data-path-label="WP.00 // ORIGIN"
      className="relative flex min-h-[calc(100svh-5.75rem)] w-full flex-col overflow-hidden bg-monolith-deep md:min-h-[calc(100svh-3.5rem)]"
    >
      {/* 3D Procedural Topographic Wireframe Engine */}
      <TopographicCanvas />

      {/* Bottom fade so the giant type sits on solid ink */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-monolith-deep via-monolith-deep/10 to-monolith-deep/50"
      />

      {/* Edge-to-edge telemetry rail */}
      <div className="hero-fade relative z-40 flex items-center justify-between border-b border-monolith-border px-[3vw] py-3 font-mono text-[10px] font-medium uppercase tracking-telemetry text-canvas/60 md:text-[11px]">
        <span className="font-bold text-canvas">©26</span>
        <span className="flex items-center gap-2 tabular-telemetry text-acid-volt">
          <span aria-hidden="true" className="relative flex h-2.5 w-2.5 items-center justify-center">
            <span className="absolute h-full w-full rounded-full border border-signal-pulse/65" />
            <span className="h-1.5 w-1.5 rounded-full bg-signal-pulse" />
          </span>
          <span ref={coordsRef}>-6.9175° S // 107.6191° E</span>
        </span>
        <span className="hidden items-center gap-2 md:inline-flex">
          <span aria-hidden="true" className="h-1.5 w-1.5 bg-signal-pulse" />
          <span>BANDUNG / ID</span>
        </span>
      </div>

      {/* Stage: everything below is free-positioned against the viewport, not a container */}
      <div className="relative flex flex-1 flex-col justify-end">
        {/* Kicker — floating top-left on the open field */}
        <p className="hero-fade absolute left-[3vw] top-[5svh] z-30 max-w-[15ch] font-serif text-[clamp(1.35rem,2.2vw,2.4rem)] italic leading-[1.05] text-canvas/90">
          Raw coordinates.
          <br />
          Visual firepower.
        </p>

        {/* Main editorial frame — gsp-2 — lifted so portrait clears RIDHO ALIF cleanly */}
        <div
          ref={photoFrameRef}
          style={{ clipPath: 'inset(100% 0% 0% 0%)' }}
          className="absolute bottom-[25vw] right-[7vw] z-20 aspect-[4/5] max-h-[45svh] w-[46vw] overflow-hidden bg-monolith will-change-transform md:bottom-[17.2vw] md:right-[12.5vw] md:max-h-[54svh] md:w-[21vw] lg:bottom-[16.8vw] lg:right-[13vw] lg:w-[19.5vw]"
        >
          <img
            ref={photoImgRef}
            src={`${import.meta.env.BASE_URL}assets/foto/gsp-2.webp`}
            alt="Ridho Alif Utama seated on industrial steel stairs"
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className="h-[114%] w-full object-cover object-[50%_56%] will-change-transform"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-monolith-deep/85 via-monolith-deep/15 to-transparent" />
          <span className="absolute left-3 top-3 font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/80">
            FIG. 01
          </span>
        </div>

        {/* Depth plate — gsp-3 — races ahead on scroll, overlapping gsp-2 shoulder */}
        <div
          ref={plateRef}
          className="absolute right-[3vw] top-[3.5svh] z-[25] w-[23vw] rotate-[3deg] will-change-transform md:right-[3.8vw] md:top-[5.5svh] md:w-[11vw]"
        >
          <div
            ref={plateFrameRef}
            style={{ clipPath: 'inset(0% 0% 100% 0%)' }}
            className="relative aspect-[4/5] w-full overflow-hidden border border-canvas/25 bg-monolith"
          >
            <img
              src={`${import.meta.env.BASE_URL}assets/foto/gsp-3.webp`}
              alt=""
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-cover object-[45%_35%] grayscale contrast-125"
            />
          </div>
          <span className="hero-fade mt-2 block font-mono text-[9px] font-bold uppercase tracking-telemetry text-acid-volt md:text-[10px]">
            FIG. 02 — FIELD
          </span>
        </div>

        {/* Monumental name — bleeding edge to edge, sitting cleanly above the lower stair edge */}
        <h1 className="relative z-30 font-sans font-extrabold uppercase leading-[0.84] tracking-[-0.06em] text-canvas">
          {/* Line 1 — RIDHO ALIF 100% legible in foreground */}
          <span className="relative z-30 block overflow-hidden">
            <span
              ref={lineTopRef}
              className="block whitespace-nowrap pl-[1.2vw] [text-shadow:0_6px_24px_rgba(14,14,14,0.65)]"
            >
              <span className="hero-line-inner block text-[15.2vw] md:text-[13vw]">RIDHO ALIF</span>
            </span>
          </span>

          {/* Line 2 — IN FRONT of the photo, cutting across it */}
          <span
            ref={lineBottomRef}
            className="relative z-30 flex items-end justify-between gap-[2vw] pb-[3.8vw] pr-[1.2vw] md:pb-[3.6vw]"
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
    </section>
  );
}
