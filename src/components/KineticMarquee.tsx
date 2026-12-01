import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { getScrollVelocity, prefersReducedMotion } from '../lib/lenis';

const PHRASES = ['SPATIAL INTELLIGENCE', 'VISUAL FIREPOWER', 'ZERO BORING MAPS'];
const COPIES = 3;

function MarqueeCopy({ ariaHidden }: { ariaHidden?: boolean }) {
  return (
    <span aria-hidden={ariaHidden} className="marquee-copy flex shrink-0 items-center">
      {PHRASES.map((phrase) => (
        <span key={phrase} className="flex items-center">
          <span className="whitespace-nowrap">{phrase}</span>
          <span className="mx-[0.28em] whitespace-nowrap font-mono font-medium tracking-[-0.12em] text-monolith-deep/35">
            {'//'}
          </span>
        </span>
      ))}
    </span>
  );
}

export default function KineticMarquee() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const readoutRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;

    const reduced = prefersReducedMotion();
    const setX = gsap.quickSetter(track, 'x', 'px');
    const setSkew = gsap.quickSetter(track, 'skewX', 'deg');

    let copyWidth = 0;
    let x = 0;
    let direction = 1;
    let boost = 0;
    let skew = 0;
    let inView = false;
    let lastReadout = '';

    const measure = () => {
      const first = track.querySelector<HTMLElement>('.marquee-copy');
      copyWidth = first ? first.offsetWidth : 0;
    };
    measure();

    const ro = new ResizeObserver(measure);
    ro.observe(track);

    let tickerAttached = false;

    const tick = (_time: number, deltaMs: number) => {
      if (!inView || !copyWidth) return;
      const dt = Math.min(deltaMs, 50) / 16.667;
      const v = getScrollVelocity();

      // Scroll direction decides travel direction; speed decides throttle
      if (Math.abs(v) > 0.35) direction = v > 0 ? 1 : -1;
      const targetBoost = reduced ? 0 : Math.min(Math.abs(v) * 1.15, 70);
      boost += (targetBoost - boost) * 0.12 * dt;

      const base = reduced ? 0.4 : 1.35;
      x -= direction * (base + boost) * dt;
      x = gsap.utils.wrap(-copyWidth, 0, x);

      const targetSkew = reduced ? 0 : gsap.utils.clamp(-16, 16, -v * 0.42);
      skew += (targetSkew - skew) * 0.14 * dt;

      setX(x);
      setSkew(skew);

      if (readoutRef.current) {
        const dirLabel = direction > 0 ? '+' : '−';
        const next = `${dirLabel}${String(Math.round(Math.abs(v) * 10)).padStart(3, '0')}`;
        if (next !== lastReadout) {
          readoutRef.current.textContent = next;
          lastReadout = next;
        }
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        track.style.willChange = inView ? 'transform' : 'auto';
        if (inView && !tickerAttached) {
          gsap.ticker.add(tick);
          tickerAttached = true;
        } else if (!inView && tickerAttached) {
          gsap.ticker.remove(tick);
          tickerAttached = false;
        }
      },
      { rootMargin: '120px 0px' }
    );
    io.observe(section);

    return () => {
      if (tickerAttached) {
        gsap.ticker.remove(tick);
      }
      track.style.willChange = 'auto';
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      data-path="0.5"
      aria-label="Spatial intelligence, visual firepower, zero boring maps"
      className="relative z-20 w-full overflow-x-clip bg-gradient-to-b from-monolith-deep from-50% to-monolith to-50% py-[2.5vw]"
    >
      <div className="relative left-1/2 w-[112vw] -translate-x-1/2 -rotate-[2.2deg] border-y-2 border-monolith-deep bg-acid-volt text-monolith-deep">
        {/* Telemetry rail — live scroll velocity readout */}
        <div className="flex items-center justify-between border-b border-monolith-deep/25 px-[8vw] py-1.5 font-mono text-[10px] font-bold uppercase tracking-telemetry md:text-[11px]">
          <span>SCROLL VELOCITY</span>
          <span className="tabular-telemetry">
            VEL <span ref={readoutRef}>+000</span>
          </span>
        </div>

        <div className="overflow-hidden py-[0.9vw]">
          <div
            ref={trackRef}
            className="flex w-max origin-center font-sans text-[17vw] font-extrabold uppercase leading-[0.8] tracking-[-0.06em] md:text-[10.5vw] lg:text-[8.6vw]"
          >
            {Array.from({ length: COPIES }).map((_, i) => (
              <MarqueeCopy key={i} ariaHidden={i > 0 ? true : undefined} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
