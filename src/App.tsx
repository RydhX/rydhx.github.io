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
import CommissionDrawer from './components/CommissionDrawer';
import CvModal from './components/CvModal';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [isCommissionOpen, setIsCommissionOpen] = useState(false);
  const [isCvOpen, setIsCvOpen] = useState(false);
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

  // Pause Lenis smooth scroll while any modal/drawer overlay is open so internal scrolling is native
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!isReady) return;

    const isOverlayOpen = isCommissionOpen || isCvOpen;
    if (isOverlayOpen) {
      lenis?.stop();
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      lenis?.start();
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isCommissionOpen, isCvOpen, isReady]);

  const handleOpenCommission = useCallback(() => {
    setIsCvOpen(false);
    setIsCommissionOpen(true);
  }, []);

  const handleCloseCommission = useCallback(() => {
    setIsCommissionOpen(false);
  }, []);

  const handleOpenCv = useCallback(() => {
    setIsCommissionOpen(false);
    setIsCvOpen(true);
  }, []);

  const handleCloseCv = useCallback(() => {
    setIsCvOpen(false);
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

    // Footer lives under the sticky curtain when viewport height allows;
    // if the footer falls back to normal flow on short/mobile viewports, scroll to its top edge.
    if (targetId === '#contact') {
      const contactEl = document.getElementById('contact');
      if (contactEl && window.getComputedStyle(contactEl).position !== 'sticky') {
        const navOffset = window.innerWidth < 768 ? -92 : -56;
        lenis.scrollTo(contactEl, { offset: navOffset, duration: 1.25 });
      } else {
        lenis.scrollTo('bottom', { duration: 1.4 });
      }
      return;
    }

    const navOffset = window.innerWidth < 768 ? -92 : -56;
    lenis.scrollTo(targetId, { offset: navOffset, duration: 1.15 });
  }, []);

  return (
    <div className="relative min-h-screen w-full bg-monolith-deep text-canvas">
      {/* Static 128x128 tiled Film Grain Overlay (zero live SVG filter repaints) */}
      <div
        aria-hidden="true"
        className="film-grain pointer-events-none fixed inset-0 z-[90]"
      />

      {/* Desktop Reactive Inertial Cursor */}
      <CustomCursor />

      {/* Chande-Style Modular Preloader */}
      <Preloader onComplete={handlePreloaderComplete} />

      {/* Fixed Minimalist Mecha-HUD Topbar (hidden in Hero, shutter-reveals on Page 2) */}
      <Navbar
        onNavigate={handleNavigate}
        onOpenCommission={handleOpenCommission}
        onOpenCv={handleOpenCv}
        isReady={isReady}
      />

      {/* Tactical Slide-Over Design Commission & Brief Drawer */}
      <CommissionDrawer isOpen={isCommissionOpen} onClose={handleCloseCommission} />

      {/* Brutalist-Swiss Interactive CV Dossier Modal */}
      <CvModal isOpen={isCvOpen} onClose={handleCloseCv} />

      {/* CURTAIN — solid z-10 sheet that physically slides up to uncover the Footer */}
      <div
        id="curtain"
        className="relative z-10 bg-monolith-deep"
      >
        <main>
          <Hero isReady={isReady} />
          <KineticMarquee />
          <SelectedWorks />
          <About />
          <TrackRecord onOpenCv={handleOpenCv} />
        </main>

        {/* Scroll-drawn flight path spanning Hero → Curtain edge */}
        <SpatialPathOverlay isReady={isReady} />

        {/* Curtain lip: crisp 1px #0E0E0E architectural separation leading into Acid Volt footer */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 z-20 h-px bg-[#0E0E0E]" />
      </div>

      {/* Acid Volt Swiss-Grid Brutalist Footer, uncovered by the curtain */}
      <Footer
        onNavigate={handleNavigate}
        onOpenCommission={handleOpenCommission}
        onOpenCv={handleOpenCv}
      />
    </div>
  );
}
