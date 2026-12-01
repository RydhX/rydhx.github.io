import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

interface PreloaderProps {
  onComplete: () => void;
}

export default function Preloader({ onComplete }: PreloaderProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let rafId = 0;
    let cancelled = false;
    let exitCtx: gsap.Context | null = null;
    const easeFn = gsap.parseEase('power2.inOut');
    const DURATION_MS = 1400;

    const startProgress = () => {
      if (cancelled) return;
      let prevTime = performance.now();
      let elapsed = 0;
      let lastFormatted = '00%';

      const step = (now: number) => {
        if (cancelled) return;
        // Clamp frame delta so background shader compile never skips progress frames
        const dt = Math.min(Math.max(0, now - prevTime), 48);
        prevTime = now;
        elapsed += dt;

        const raw = Math.min(1, elapsed / DURATION_MS);
        const p = easeFn(raw);

        if (progressRef.current) {
          progressRef.current.style.transform = `scaleX(${p.toFixed(5)})`;
        }

        if (tipRef.current && trackRef.current) {
          const trackW = trackRef.current.clientWidth;
          const tipX = Math.max(0, p * trackW - 6);
          tipRef.current.style.opacity = p > 0.005 ? '1' : '0';
          tipRef.current.style.transform = `translate3d(${tipX.toFixed(2)}px, 0, 0)`;
        }

        if (counterRef.current) {
          const next = `${String(Math.round(p * 100)).padStart(2, '0')}%`;
          if (next !== lastFormatted) {
            counterRef.current.textContent = next;
            lastFormatted = next;
          }
        }

        if (raw < 1) {
          rafId = window.requestAnimationFrame(step);
          return;
        }

        onComplete();

        exitCtx = gsap.context(() => {
          const tl = gsap.timeline({
            onComplete: () => {
              if (!cancelled) setDone(true);
            },
          });

          tl.to(
            barRef.current,
            {
              opacity: 0,
              y: -18,
              duration: 0.42,
              ease: 'power3.in',
            },
            0.04
          );

          tl.to(
            rootRef.current,
            {
              yPercent: -100,
              duration: 0.95,
              ease: 'power4.inOut',
            },
            0.1
          );
        }, rootRef);
      };

      rafId = window.requestAnimationFrame(step);
    };

    // Ensure initial 00% frame paints cleanly before starting the 60fps sweep
    rafId = window.requestAnimationFrame(() => {
      rafId = window.requestAnimationFrame(startProgress);
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      exitCtx?.revert();
    };
  }, [onComplete]);

  if (done) return null;

  return (
    <div
      ref={rootRef}
      className="swiss-grid-bg fixed inset-0 z-[100] flex items-center justify-center border-b border-monolith-border bg-monolith-deep"
    >
      {/* Vertical Swiss Grid Guide Hairlines */}
      <div className="pointer-events-none absolute inset-0 mx-auto grid max-w-[1600px] grid-cols-4 px-5 md:px-10">
        <div className="border-l border-monolith-border/50" />
        <div className="border-l border-monolith-border/50" />
        <div className="border-l border-monolith-border/50" />
        <div className="border-x border-monolith-border/50" />
      </div>

      {/* Single Horizontal Modular Bar */}
      <div
        ref={barRef}
        className="relative z-10 w-full border-y border-monolith-border bg-monolith-deep/95"
      >
        <div className="mx-auto grid max-w-[1600px] grid-cols-12 items-center px-5 md:px-10">
          {/* Logo Cell */}
          <div className="col-span-4 flex h-16 items-center border-r border-monolith-border pr-3 md:col-span-3 md:pr-4">
            <img
              src={`${import.meta.env.BASE_URL}assets/logo/logo-main-white-landscape.svg`}
              alt="DOCI"
              className="h-6 w-auto select-none md:h-7"
            />
          </div>

          {/* Labels + Solid Acid Volt Progress Block with Signal Pulse Tip */}
          <div className="col-span-5 flex h-16 flex-col justify-between border-r border-monolith-border px-3 py-3 md:col-span-7 md:px-6">
            <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-medium uppercase tracking-telemetry text-canvas/75 md:text-[11px]">
              <span>01 SPATIAL</span>
              <span className="text-signal-pulse">
                <span className="font-bold">02</span> VISUALS
              </span>
            </div>
            <div
              ref={trackRef}
              className="relative h-2.5 w-full overflow-hidden border border-monolith-border bg-monolith"
            >
              <div
                ref={progressRef}
                style={{ transform: 'scaleX(0)' }}
                className="h-full w-full origin-left bg-acid-volt will-change-transform"
              />
              <div
                ref={tipRef}
                aria-hidden="true"
                style={{ opacity: 0, transform: 'translate3d(0px, 0, 0)' }}
                className="pointer-events-none absolute inset-y-0 left-0 w-[6px] bg-signal-pulse shadow-[0_0_10px_rgba(255,22,117,0.8)] will-change-transform"
              />
            </div>
          </div>

          {/* Counter Cell */}
          <div className="col-span-3 flex h-16 items-center justify-end pl-4 md:col-span-2">
            <span
              ref={counterRef}
              className="tabular-telemetry font-mono text-sm font-bold uppercase tracking-telemetry text-canvas md:text-base"
            >
              00%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
