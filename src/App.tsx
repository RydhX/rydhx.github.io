import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { setLenis } from './lib/lenis';
import CustomCursor from './components/CustomCursor';
import Preloader from './components/Preloader';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import KineticMarquee from './components/KineticMarquee';
import SelectedWorks from './components/SelectedWorks';
import About from './components/About';
import TrackRecord from './components/TrackRecord';
import Footer from './components/Footer';
import SpatialPathOverlay from './components/SpatialPathOverlay';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const lenis = new Lenis({
      autoRaf: false,
      lerp: 0.09,
      smoothWheel: true,
    });
    lenisRef.current = lenis;
    setLenis(lenis);

    // Pause scroll during initial Chande preloader
    lenis.stop();

    lenis.on('scroll', ScrollTrigger.update);

    const updateLenis = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(updateLenis);
    gsap.ticker.lagSmoothing(500, 33);

    return () => {
      gsap.ticker.remove(updateLenis);
      lenis.destroy();
      lenisRef.current = null;
      setLenis(null);
    };
  }, []);

  const handlePreloaderComplete = useCallback(() => {
    gsap.ticker.lagSmoothing(0);
    setIsReady(true);
    if (lenisRef.current) {
      lenisRef.current.start();
    }
    window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
  }, []);

  const handleNavigate = useCallback((targetId: string) => {
    const lenis = lenisRef.current;
    if (!lenis) {
      document.querySelector(targetId)?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    if (targetId === '#top') {
      lenis.scrollTo(0, { duration: 1.15 });
      return;
    }

    // Footer lives under the sticky curtain: its own box is pinned, so
    // the real destination is the very end of the document.
    if (targetId === '#contact') {
      lenis.scrollTo('bottom', { duration: 1.4 });
      return;
    }

    lenis.scrollTo(targetId, { offset: -56, duration: 1.15 });
  }, []);

  return (
    <div className="relative min-h-screen w-full bg-monolith-deep text-canvas">
      {/* Subtle SVG Film Grain Overlay (opacity: 0.03, pointer-events: none) */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[90] h-full w-full opacity-[0.03]"
      >
        <filter id="doci-film-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#doci-film-grain)" />
      </svg>

      {/* Desktop Reactive Inertial Cursor */}
      <CustomCursor />

      {/* Chande-Style Modular Preloader */}
      <Preloader onComplete={handlePreloaderComplete} />

      {/* Sticky Modular Topbar */}
      <Navbar onNavigate={handleNavigate} />

      {/* CURTAIN — solid z-10 sheet that physically slides up to uncover the Footer */}
      <div
        id="curtain"
        className="relative z-10 bg-monolith-deep shadow-[0_48px_80px_-24px_rgba(0,0,0,0.85)]"
      >
        <main>
          <Hero isReady={isReady} />
          <KineticMarquee />
          <SelectedWorks />
          <About />
          <TrackRecord />
        </main>

        {/* Scroll-drawn flight path spanning Hero → Curtain edge */}
        <SpatialPathOverlay isReady={isReady} />

        {/* Curtain lip: hairline that leads the reveal */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 z-20 h-px bg-acid-volt" />
      </div>

      {/* Sticky bottom-0 z-0 Footer, uncovered by the curtain */}
      <Footer />
    </div>
  );
}
