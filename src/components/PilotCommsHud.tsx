import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../lib/lenis';

type PilotExpression = 'neutral' | 'smile';

interface CommsLine {
  expression: PilotExpression;
  text: string;
}

interface PilotCommsHudProps {
  isExploded: boolean;
  isReady: boolean;
}

const IDLE_LINES: readonly [CommsLine, CommsLine] = [
  {
    expression: 'neutral',
    text: "Ridho here. Spatial data shouldn't look boring.",
  },
  {
    expression: 'smile',
    text: 'Drag to inspect the unit — scroll down to pop the armor.',
  },
];

const EXPLODED_LINE: CommsLine = {
  expression: 'smile',
  text: 'Armor lock disengaged. Exploded telemetry online.',
};

const IDLE_CYCLE_MS = 5000;
const IDLE_TYPE_STEP_MS = 23;
const EXPLODED_TYPE_STEP_MS = 14;
const WAVE_BARS = [0, 1, 2, 3, 4, 5, 6] as const;

export default function PilotCommsHud({ isExploded, isReady }: PilotCommsHudProps) {
  const [expression, setExpression] = useState<PilotExpression>('neutral');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSnapping, setIsSnapping] = useState(false);
  const [snapSeed, setSnapSeed] = useState(0);
  const [isBorderFlashing, setIsBorderFlashing] = useState(false);
  const [srAnnouncement, setSrAnnouncement] = useState<string>(IDLE_LINES[0].text);

  const readoutRef = useRef<HTMLSpanElement>(null);
  const currentExpressionRef = useRef<PilotExpression>('neutral');
  const wasExplodedRef = useRef(false);
  const snapTimerRef = useRef<number>(0);
  const flashTimerRef = useRef<number>(0);

  // Cleanup ephemeral snap/flash timers on unmount
  useEffect(() => {
    return () => {
      if (snapTimerRef.current) window.clearTimeout(snapTimerRef.current);
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  // Dual-expression idle loop & scroll-exploded override choreography
  useEffect(() => {
    if (!isReady && !isExploded) return;

    let cancelled = false;
    let typeTimer = 0;
    let cycleTimer = 0;
    let startDelayTimer = 0;
    const reducedMotion = prefersReducedMotion();

    const applyExpression = (next: PilotExpression) => {
      if (currentExpressionRef.current !== next) {
        currentExpressionRef.current = next;
        setExpression(next);

        if (!reducedMotion) {
          setIsSnapping(true);
          setSnapSeed((s) => s + 1);
          if (snapTimerRef.current) window.clearTimeout(snapTimerRef.current);
          snapTimerRef.current = window.setTimeout(() => {
            setIsSnapping(false);
          }, 150);
        }
      }
    };

    const typeLine = (fullText: string, charIntervalMs: number) => {
      if (typeTimer) window.clearTimeout(typeTimer);
      setSrAnnouncement(fullText);

      if (reducedMotion) {
        if (readoutRef.current) {
          readoutRef.current.textContent = fullText;
        }
        setIsSpeaking(false);
        return;
      }

      let index = 1;
      setIsSpeaking(true);
      if (readoutRef.current) {
        readoutRef.current.textContent = fullText.slice(0, 1);
      }

      const step = () => {
        if (cancelled) return;
        index += 1;
        if (readoutRef.current) {
          readoutRef.current.textContent = fullText.slice(0, index);
        }
        if (index < fullText.length) {
          typeTimer = window.setTimeout(step, charIntervalMs);
        } else {
          setIsSpeaking(false);
        }
      };

      if (fullText.length > 1) {
        typeTimer = window.setTimeout(step, charIntervalMs);
      } else {
        setIsSpeaking(false);
      }
    };

    if (isExploded) {
      if (!wasExplodedRef.current) {
        wasExplodedRef.current = true;
        setIsBorderFlashing(true);
        if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
        flashTimerRef.current = window.setTimeout(() => {
          setIsBorderFlashing(false);
        }, 460);
      }

      applyExpression(EXPLODED_LINE.expression);
      typeLine(EXPLODED_LINE.text, EXPLODED_TYPE_STEP_MS);

      return () => {
        cancelled = true;
        if (typeTimer) window.clearTimeout(typeTimer);
      };
    }

    const returningFromExploded = wasExplodedRef.current;
    wasExplodedRef.current = false;

    let idleIndex: 0 | 1 = 0;

    const runIdleFrame = () => {
      if (cancelled) return;
      const line = IDLE_LINES[idleIndex];
      applyExpression(line.expression);
      typeLine(line.text, IDLE_TYPE_STEP_MS);

      cycleTimer = window.setTimeout(() => {
        if (cancelled) return;
        idleIndex = idleIndex === 0 ? 1 : 0;
        runIdleFrame();
      }, IDLE_CYCLE_MS);
    };

    // Brief beat on initial Hero curtain open so visitors catch the live transmission start
    if (!returningFromExploded) {
      if (readoutRef.current) readoutRef.current.textContent = '';
      startDelayTimer = window.setTimeout(runIdleFrame, 240);
    } else {
      runIdleFrame();
    }

    return () => {
      cancelled = true;
      if (startDelayTimer) window.clearTimeout(startDelayTimer);
      if (typeTimer) window.clearTimeout(typeTimer);
      if (cycleTimer) window.clearTimeout(cycleTimer);
    };
  }, [isExploded, isReady]);

  const baseUrl = import.meta.env.BASE_URL;
  const isSmiling = expression === 'smile';

  return (
    <aside
      aria-label={`Pilot transmission: ${srAnnouncement}`}
      className={`pointer-events-none relative w-[min(94vw,364px)] select-none bg-[#0E0E0E]/92 backdrop-blur-[2px] md:w-[364px] ${
        isBorderFlashing
          ? 'hud-border-flash border border-signal-pulse'
          : 'border border-[#F4F4F2]/[0.18]'
      }`}
    >
      {/* Acid Volt (#B8F200) 1px Corner Crosshair Ticks */}
      <span aria-hidden="true" className="pointer-events-none absolute -left-[3px] -top-px z-30 h-px w-[8px] bg-acid-volt/90" />
      <span aria-hidden="true" className="pointer-events-none absolute -left-px -top-[3px] z-30 h-[8px] w-px bg-acid-volt/90" />

      <span aria-hidden="true" className="pointer-events-none absolute -right-[3px] -top-px z-30 h-px w-[8px] bg-acid-volt/90" />
      <span aria-hidden="true" className="pointer-events-none absolute -right-px -top-[3px] z-30 h-[8px] w-px bg-acid-volt/90" />

      <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -left-[3px] z-30 h-px w-[8px] bg-acid-volt/90" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-[3px] -left-px z-30 h-[8px] w-px bg-acid-volt/90" />

      <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -right-[3px] z-30 h-px w-[8px] bg-acid-volt/90" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-[3px] -right-px z-30 h-[8px] w-px bg-acid-volt/90" />

      {/* Desktop Top Telemetry Bar */}
      <div className="hidden items-center justify-between border-b border-[#F4F4F2]/[0.14] px-3 py-1.5 font-mono text-[10px] font-medium uppercase leading-none tracking-telemetry md:flex">
        <span className="font-bold text-canvas/90">CH.01 // DOCI</span>
        <span className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 border border-[#FF1675]/50 bg-[#FF1675]/[0.15] px-1.5 py-[2px]">
            <span
              aria-hidden="true"
              className="hud-live-dot h-[7px] w-[7px] shrink-0 rounded-full bg-[#FF1675] shadow-[0_0_9px_#FF1675,0_0_3px_#FF85B8]"
            />
            <span className="font-extrabold tracking-[0.12em] text-[#FF1675] [text-shadow:0_0_10px_rgba(255,22,117,0.55)]">
              LIVE
            </span>
          </span>
          <span aria-hidden="true" className="text-canvas/25">//</span>
          <span className="tabular-telemetry text-canvas/80">140.85 MHz</span>
        </span>
      </div>

      {/* Split Body: Portrait Feed (Left) + 24px Waveform & Typewriter Readout (Right) */}
      <div className="flex items-stretch">
        {/* Left: Sharp 4:5 Stacked Dual-Expression Cockpit Portrait */}
        <div className="relative h-[78px] w-[62px] shrink-0 overflow-hidden border-r border-[#F4F4F2]/[0.14] bg-[#141414] md:h-[136px] md:w-[108px]">
          <div className={`relative h-full w-full ${isSnapping ? 'hud-feed-snap' : ''}`}>
            <img
              src={`${baseUrl}assets/foto/gundam-cockpit.webp`}
              alt=""
              loading="eager"
              decoding="async"
              fetchPriority="high"
              className={`absolute inset-0 h-full w-full object-cover object-[50%_38%] ${
                isSmiling ? 'opacity-0' : 'opacity-100'
              }`}
            />
            <img
              src={`${baseUrl}assets/foto/gundam-cockpit-smile.webp`}
              alt=""
              loading="eager"
              decoding="async"
              className={`absolute inset-0 h-full w-full object-cover object-[50%_38%] ${
                isSmiling ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </div>

          {/* 1-Frame Tactical Scan Sweep on Expression Switch */}
          {snapSeed > 0 && (
            <span
              key={snapSeed}
              aria-hidden="true"
              className="hud-scan-sweep pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px] bg-acid-volt/85"
            />
          )}

          {/* Pure-CSS CRT Scanlines */}
          <span
            aria-hidden="true"
            className="hud-crt-scanlines pointer-events-none absolute inset-0 z-10"
          />

          {/* Bottom-left PILOT_01 Tactical Stamp */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1 left-1 z-20 hidden border border-[#F4F4F2]/15 bg-[#0E0E0E]/85 px-1 py-[2px] font-mono text-[8px] font-bold uppercase leading-none tracking-[0.08em] text-acid-volt md:inline-block"
          >
            PILOT_01
          </span>
        </div>

        {/* Right: 7-Bar 24px Voice Waveform + Readable Monospace Typewriter Dialogue */}
        <div className="flex min-w-0 flex-1 flex-col justify-between px-3 py-2 md:p-3">
          {/* Top Sub-Row: 24px Waveform + Mobile High-Contrast LIVE Badge / Desktop TX Status */}
          <div className="flex items-center justify-between gap-2 md:border-b md:border-[#F4F4F2]/[0.1] md:pb-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[9px] font-bold uppercase leading-none tracking-telemetry text-canvas/90 md:hidden">
                CH.01
              </span>

              {/* 7-Bar GPU-Composited 24px (h-6) Voice Waveform */}
              <div
                aria-hidden="true"
                data-speaking={isSpeaking ? '1' : '0'}
                className="hud-wave flex h-6 items-center gap-[3px]"
              >
                {WAVE_BARS.map((barIdx) => (
                  <span
                    key={barIdx}
                    className="hud-wave-bar h-full w-[2.5px] bg-acid-volt shadow-[0_0_6px_rgba(184,242,0,0.35)]"
                  />
                ))}
              </div>
            </div>

            {/* Mobile High-Contrast LIVE Pill + Frequency */}
            <span className="flex items-center gap-1.5 font-mono text-[9px] font-medium uppercase leading-none tracking-telemetry md:hidden">
              <span className="inline-flex items-center gap-1 border border-[#FF1675]/50 bg-[#FF1675]/[0.15] px-1.5 py-[2px]">
                <span
                  aria-hidden="true"
                  className="hud-live-dot h-[6px] w-[6px] shrink-0 rounded-full bg-[#FF1675] shadow-[0_0_8px_#FF1675]"
                />
                <span className="font-extrabold tracking-[0.12em] text-[#FF1675] [text-shadow:0_0_8px_rgba(255,22,117,0.55)]">
                  LIVE
                </span>
              </span>
              <span className="hidden tabular-telemetry text-canvas/75 min-[380px]:inline">140.85</span>
            </span>

            {/* Desktop Tactical Sub-Channel Tag */}
            <span
              className={`hidden font-mono text-[9.5px] font-semibold uppercase leading-none tracking-telemetry md:inline-block ${
                isExploded ? 'text-signal-pulse' : 'text-acid-volt/85'
              }`}
            >
              {isExploded ? 'SEP // LOCK-OFF' : isSpeaking ? 'VOICE // TX' : 'VOICE // STBY'}
            </span>
          </div>

          {/* Bottom Typewriter Dialogue Readout (12px-13px crisp leading-snug) */}
          <p className="mt-1.5 min-h-[2.75em] font-mono text-[12px] font-normal leading-snug text-[#F4F4F2] md:mt-2 md:min-h-[3.85em] md:text-[13px] md:leading-snug">
            <span ref={readoutRef} />
            <span
              aria-hidden="true"
              className="hud-cursor ml-[1px] inline-block font-bold text-signal-pulse"
            >
              _
            </span>
          </p>
        </div>
      </div>
    </aside>
  );
}
