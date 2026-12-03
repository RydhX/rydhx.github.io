import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../lib/lenis';

gsap.registerPlugin(ScrollTrigger);

interface FooterProps {
  onNavigate: (targetId: string) => void;
  onOpenCommission: () => void;
}

interface SocialLinkItem {
  label: string;
  href: string;
  external?: boolean;
}

const SOCIAL_LINKS: SocialLinkItem[] = [
  { label: 'EMAIL', href: 'mailto:info@rydhx.art' },
  { label: 'GITHUB', href: 'https://github.com/RydhX', external: true },
  { label: 'LINKEDIN', href: 'https://www.linkedin.com/in/ridhoalifutama', external: true },
  { label: 'INSTAGRAM', href: 'https://www.instagram.com/rydhx', external: true },
];

const DOCI_PATH_A =
  'M110.19 888.89l0 -59.46c34.39,19.89 71.69,35.31 111.11,45.46l0 14 -111.11 0zm-71.76 -111.11l-39.36 0 0 -39.35c12.29,13.92 25.44,27.06 39.36,39.35zm0 0c-13.92,-12.29 -27.07,-25.43 -39.36,-39.35l0 -71.76 111.12 0 0 111.11 -71.76 0zm71.76 51.65l0 -51.65 111.11 0 0 97.11c-39.42,-10.15 -76.72,-25.57 -111.11,-45.46zm111.11 45.46l0 -97.11 111.11 0 0 111.11c-38.37,0 -75.6,-4.86 -111.11,-14zm0 0c35.51,9.14 72.74,14 111.11,14l-111.11 0 0 -14zm111.11 14l0 -111.11 111.11 0 0 97.11c-35.51,9.14 -72.75,14 -111.11,14zm-222.22 -222.22l0 -111.11 29.72 0c19.52,33.73 47.65,61.86 81.39,81.38l0 29.73 -111.11 0zm0 0l111.11 0 0 111.11 -111.11 0 0 -111.11zm111.11 111.11l0 -111.11 111.11 0 0 111.11 -111.11 0zm111.11 0l0 -111.11 111.11 0 0 111.11 -111.11 0zm-111.11 -222.22l0 81.38c-33.74,-19.52 -61.87,-47.65 -81.39,-81.38l81.39 0zm-111.11 -222.23l0 -111.11 111.11 0 0 29.73c-33.74,19.52 -61.87,47.65 -81.39,81.38l-29.72 0zm29.72 0c19.52,-33.73 47.65,-61.86 81.39,-81.38l0 81.38 -81.39 0zm-29.72 -222.22l0 111.11 -111.12 0 0 -71.76c12.29,-13.92 25.44,-27.06 39.36,-39.35l71.76 0zm-111.12 0l39.36 0c-13.92,12.29 -27.07,25.43 -39.36,39.35l0 -39.35zm111.12 -51.65l0 -59.46 111.11 0 0 14c-39.42,10.15 -76.72,25.56 -111.11,45.46zm0 0c34.39,-19.9 71.69,-35.31 111.11,-45.46l0 97.11 -111.11 0 0 -51.65zm0 51.65l111.11 0 0 111.11 -111.11 0 0 -111.11zm222.22 -111.11c-38.37,0 -75.6,4.86 -111.11,14l0 -14 111.11 0zm0 111.11l0 -111.11c38.36,0 75.6,4.86 111.11,14l0 97.11 -111.11 0zm0 -111.11l0 111.11 -111.11 0 0 -97.11c35.51,-9.14 72.74,-14 111.11,-14zm-111.11 111.11l111.11 0 0 111.11 -111.11 0 0 -111.11zm111.11 111.11l0 -111.11 111.11 0 0 111.11 -111.11 0zm0 0l111.11 0 0 29.73c-32.69,-18.91 -70.64,-29.73 -111.11,-29.73zm111.11 29.73l0 -29.73 111.11 0 0 111.11 -29.73 0c-19.51,-33.73 -47.64,-61.86 -81.38,-81.38zm81.38 81.38l29.73 0 0 111.11c0,-40.47 -10.82,-78.42 -29.73,-111.11zm29.73 111.11l0 -111.11 14 0c-9.14,35.52 -14,72.75 -14,111.11zm0 -333.33l-111.11 0 0 -97.11c39.42,10.15 76.72,25.56 111.11,45.46l0 51.65zm-111.11 0l111.11 0 0 111.11 -111.11 0 0 -111.11zm111.11 111.11l0 -111.11 71.76 0c13.92,12.29 27.06,25.43 39.35,39.35 -19.49,22.08 -36.81,46.11 -51.65,71.76l-59.46 0zm71.76 -111.11l-71.76 0 0 -51.65c25.65,14.84 49.68,32.16 71.76,51.65zm-71.76 111.11l59.46 0c-19.89,34.39 -35.31,71.69 -45.46,111.11l-14 0 0 -111.11zm-29.73 333.34l29.73 0 0 111.11 -111.11 0 0 -29.73c33.74,-19.52 61.87,-47.65 81.38,-81.38zm-81.38 81.38l0 29.73 -111.11 0c40.47,0 78.42,-10.82 111.11,-29.73zm0 29.73l111.11 0 0 111.11 -111.11 0 0 -111.11zm111.11 -111.11l-29.73 0c18.91,-32.69 29.73,-70.64 29.73,-111.12l0 111.12zm0 111.11l0 -111.11 14 0c10.15,39.41 25.57,76.72 45.46,111.11l-59.46 0zm14 -111.11l-14 0 0 -111.12c0,38.37 4.86,75.6 14,111.12zm-14 111.11l59.46 0c14.84,25.65 32.16,49.68 51.65,71.76 -12.29,13.92 -25.43,27.06 -39.35,39.35l-71.76 0 0 -111.11zm-111.11 111.11l111.11 0 0 51.65c-34.39,19.89 -71.69,35.31 -111.11,45.46l0 -97.11zm111.11 51.65l0 -51.65 71.76 0c-22.08,19.48 -46.11,36.81 -71.76,51.65zm150.46 -51.65c-13.92,-12.29 -27.06,-25.43 -39.35,-39.35 19.49,-22.08 36.82,-46.11 51.65,-71.76l59.46 0 0 111.11 -71.76 0zm0 0l71.76 0 0 51.65c-25.65,-14.84 -49.68,-32.17 -71.76,-51.65zm71.76 51.65l0 -51.65 111.11 0 0 97.11c-39.42,-10.15 -76.72,-25.57 -111.11,-45.46zm111.11 -51.65l-111.11 0 0 -111.11 111.11 0 0 111.11zm-111.11 -111.11l-59.46 0c19.9,-34.39 35.32,-71.7 45.46,-111.11l14 0 0 111.11zm0 0l0 -111.11 29.73 0c19.52,33.73 47.65,61.86 81.38,81.38l0 29.73 -111.11 0zm0 -111.11l-14 0c9.14,-35.52 14,-72.75 14,-111.12l0 111.12zm0 0l0 -111.12c0,40.48 10.82,78.43 29.73,111.12l-29.73 0zm29.73 -222.23l-29.73 0 0 -111.11 111.11 0 0 29.73c-33.73,19.52 -61.86,47.65 -81.38,81.38zm-29.73 0l29.73 0c-18.91,32.69 -29.73,70.64 -29.73,111.11l0 -111.11zm0 0l0 111.11c0,-38.36 -4.86,-75.59 -14,-111.11l14 0zm0 -111.11l-59.46 0c-14.83,-25.65 -32.16,-49.68 -51.65,-71.76 12.29,-13.92 25.43,-27.06 39.35,-39.35l71.76 0 0 111.11zm-59.46 0l59.46 0 0 111.11 -14 0c-10.14,-39.42 -25.56,-76.72 -45.46,-111.11zm59.46 0l0 -111.11 111.11 0 0 111.11 -111.11 0zm0 -111.11l-71.76 0c22.08,-19.49 46.11,-36.81 71.76,-51.65l0 51.65zm0 0l0 -51.65c34.39,-19.9 71.69,-35.31 111.11,-45.46l0 97.11 -111.11 0zm111.11 0l0 -97.11c35.52,-9.14 72.75,-14 111.12,-14l0 111.11 -111.12 0zm111.12 0l0 -111.11c38.36,0 75.59,4.86 111.11,14l0 97.11 -111.11 0zm0 0l111.11 0 0 111.11 -111.11 0 0 -111.11zm0 0l0 111.11 -111.12 0 0 -111.11 111.12 0zm-111.12 111.11l111.12 0c-40.48,0 -78.43,10.82 -111.12,29.73l0 -29.73zm222.23 29.73c-32.69,-18.91 -70.64,-29.73 -111.11,-29.73l111.11 0 0 29.73zm0 0l0 -29.73 111.11 0 0 111.11 -29.73 0c-19.52,-33.73 -47.65,-61.86 -81.38,-81.38zm111.11 -29.73l-111.11 0 0 -111.11 111.11 0 0 111.11zm0 -111.11l-111.11 0 0 -97.11c39.42,10.15 76.72,25.56 111.11,45.46l0 51.65zm0 111.11l0 -111.11 71.76 0c13.92,12.29 27.06,25.43 39.35,39.35 -19.49,22.08 -36.82,46.11 -51.65,71.76l-59.46 0zm0 0l59.46 0c-19.9,34.39 -35.31,71.69 -45.46,111.11l-14 0 0 -111.11zm71.76 -111.11l-71.76 0 0 -51.65c25.65,14.84 49.68,32.16 71.76,51.65zm-405.1 555.56l111.12 0 0 111.11 -111.12 0 0 -111.11zm0 111.11l111.12 0 0 111.11c-38.37,0 -75.6,-4.86 -111.12,-14l0 -97.11zm111.12 111.11l0 -111.11 111.11 0 0 97.11c-35.52,9.14 -72.75,14 -111.11,14zm111.11 -111.11l-111.11 0 0 -111.11 111.11 0 0 111.11zm0 0l0 -111.11 111.11 0 0 111.11 -111.11 0zm0 0l111.11 0 0 51.65c-34.39,19.89 -71.69,35.31 -111.11,45.46l0 -97.11zm111.11 0l0 -111.11 59.46 0c14.83,25.65 32.16,49.68 51.65,71.76 -12.29,13.92 -25.43,27.06 -39.35,39.35l-71.76 0zm-222.22 -111.11l-111.12 0 0 -29.73c32.69,18.91 70.64,29.73 111.12,29.73zm0 0c40.47,0 78.42,-10.82 111.11,-29.73l0 29.73 -111.11 0zm111.11 0l0 -29.73c33.73,-19.52 61.86,-47.65 81.38,-81.38l29.73 0 0 111.11 -111.11 0zm111.11 0l0 -111.11 14 0c10.15,39.41 25.56,76.72 45.46,111.11l-59.46 0zm0 111.11l71.76 0c-22.08,19.48 -46.11,36.81 -71.76,51.65l0 -51.65zm0 -222.22l-29.73 0c18.91,-32.69 29.73,-70.64 29.73,-111.12l0 111.12zm0 0l0 -111.12c0,38.37 4.86,75.6 14,111.12l-14 0zm0 -111.12c0,-40.47 -10.82,-78.42 -29.73,-111.11l29.73 0 0 111.11zm0 0l0 -111.11 14 0c-9.14,35.52 -14,72.75 -14,111.11zm-1180.8 335.15c-23.84,6.25 -41.43,27.95 -41.43,53.74l0 -55.55 39.36 0c0.68,0.6 1.37,1.21 2.07,1.81zm14.13 -1.81c-4.88,0 -9.62,0.63 -14.13,1.81 -0.7,-0.6 -1.39,-1.21 -2.07,-1.81l16.2 0zm55.41 51.57c-2.04,-28.82 -26.07,-51.57 -55.41,-51.57l55.56 0 0 51.65c-0.05,-0.03 -0.1,-0.05 -0.15,-0.08zm-55.41 59.54c30.68,0 55.56,-24.87 55.56,-55.56l0 55.56 -55.56 0zm55.56 -833.34c0,-30.68 -24.88,-55.55 -55.56,-55.55l55.56 0 0 55.55zm-111.12 0c0,25.8 17.59,47.49 41.43,53.75 -0.7,0.6 -1.39,1.2 -2.07,1.81l-39.36 0 0 -55.56zm55.56 55.56c29.34,0 53.37,-22.75 55.41,-51.57 0.05,-0.03 0.1,-0.05 0.15,-0.08l0 51.65 -55.56 0zm-14.13 -1.81c4.51,1.18 9.25,1.81 14.13,1.81l-16.2 0c0.68,-0.61 1.37,-1.21 2.07,-1.81zm14.13 557.37c30.68,0 55.56,-24.88 55.56,-55.56 0,-30.68 -24.88,-55.55 -55.56,-55.55 -30.68,0 -55.56,24.87 -55.56,55.55 0,30.68 24.88,55.56 55.56,55.56zm0 -333.34c30.68,0 55.56,-24.87 55.56,-55.55 0,-30.68 -24.88,-55.56 -55.56,-55.56 -30.68,0 -55.56,24.88 -55.56,55.56 0,30.68 24.88,55.55 55.56,55.55zm-55.56 277.78c0,30.68 24.88,55.56 55.56,55.56l-55.56 0 0 -55.56zm55.56 55.56c30.68,0 55.56,-24.88 55.56,-55.56l0 55.56 -55.56 0zm55.56 -55.56c0,-30.68 -24.88,-55.55 -55.56,-55.55l55.56 0 0 55.55zm-55.56 -277.78c30.68,0 55.56,-24.87 55.56,-55.55l0 55.55 -55.56 0zm0 -111.11c-30.68,0 -55.56,24.88 -55.56,55.56l0 -55.56 55.56 0zm55.56 55.56c0,-30.68 -24.88,-55.56 -55.56,-55.56l55.56 0 0 55.56zm-55.56 611.11c30.68,0 55.56,-24.87 55.56,-55.56 0,-30.68 -24.88,-55.55 -55.56,-55.55 -30.68,0 -55.56,24.87 -55.56,55.55 0,30.69 24.88,55.56 55.56,55.56zm0 -888.89c30.68,0 55.56,24.87 55.56,55.55 0,30.69 -24.88,55.56 -55.56,55.56 -30.68,0 -55.56,-24.87 -55.56,-55.56 0,-30.68 24.88,-55.55 55.56,-55.55zm1722.22 874.89l0 14 -111.11 0c38.37,0 75.6,-4.86 111.11,-14zm0 14l0 -14c39.42,-10.15 76.73,-25.57 111.12,-45.46l0 59.46 -111.12 0zm222.23 -111.11l-39.36 0c6.96,-6.15 13.73,-12.5 20.29,-19.07l19.07 19.07zm0 0l-19.07 -19.07c6.56,-6.56 12.92,-13.32 19.07,-20.28l0 39.35zm-222.23 -763.78c-35.51,-9.14 -72.74,-14 -111.11,-14l111.11 0 0 14zm0 0l0 -14 111.12 0 0 59.46c-34.39,-19.9 -71.7,-35.31 -111.12,-45.46zm182.87 97.11l39.36 0 -19.07 19.06c-6.56,-6.56 -13.33,-12.92 -20.29,-19.06zm20.29 19.06l19.07 -19.06 0 39.35c-6.15,-6.96 -12.51,-13.72 -19.07,-20.29zm-157.13 471.41c13.69,-13.69 25.6,-29.16 35.36,-46.02l29.73 0 0 111.11 -65.09 -65.09zm65.09 -46.02l-29.73 0c18.9,-32.69 29.73,-70.64 29.73,-111.12l0 111.12zm0 111.11l0 -111.11 111.11 0 0 111.11 -111.11 0zm0 0l111.11 0 0 71.76c-6.15,6.96 -12.51,13.72 -19.07,20.28l-92.04 -92.04zm111.11 -111.11l-111.11 0 0 -111.12 111.11 0 0 111.12zm0 -111.12l-111.11 0 0 -111.11 111.11 0 0 111.11zm-111.11 -111.11l0 111.11c0,-40.47 -10.83,-78.42 -29.73,-111.11l29.73 0zm111.11 0l-111.11 0 0 -111.11 111.11 0 0 111.11zm-111.11 -111.11l0 111.11 -29.73 0c-9.76,-16.87 -21.67,-32.33 -35.36,-46.02l65.09 -65.09zm111.11 0l-111.11 0 92.04 -92.05c6.56,6.57 12.92,13.33 19.07,20.29l0 71.76zm-111.11 611.11c0,30.69 24.87,55.56 55.55,55.56l-55.55 0 0 -55.56zm55.55 55.56c-30.68,0 -55.55,-24.87 -55.55,-55.56 0,-1.34 0.04,-2.66 0.14,-3.98 24.79,-14.36 48.08,-31.04 69.55,-49.76 23.83,6.25 41.42,27.95 41.42,53.74 0,30.69 -24.88,55.56 -55.56,55.56zm55.56 -55.56c0,-25.79 -17.59,-47.49 -41.42,-53.74 0.69,-0.6 1.38,-1.21 2.06,-1.81l39.36 0 0 55.55zm-55.56 -833.33c-30.68,0 -55.55,24.87 -55.55,55.55l0 -55.55 55.55 0zm-55.55 55.55c0,-30.68 24.87,-55.55 55.55,-55.55 30.68,0 55.56,24.87 55.56,55.55 0,25.8 -17.59,47.49 -41.42,53.75 -21.47,-18.72 -44.76,-35.4 -69.55,-49.76 -0.1,-1.32 -0.14,-2.65 -0.14,-3.99zm69.69 53.75c23.83,-6.26 41.42,-27.95 41.42,-53.75l0 55.56 -39.36 0c-0.68,-0.61 -1.37,-1.21 -2.06,-1.81z';

const DOCI_PATH_B =
  'M1665.74 444.44l111.11 111.12 -111.11 0 0 -111.12zm111.11 192.5l0 -81.38 46.03 46.02c-13.69,13.69 -29.16,25.6 -46.03,35.36zm0 -81.38l0 81.38c-32.68,18.91 -70.63,29.73 -111.11,29.73l0 -111.11 111.11 0zm-111.11 0l0 111.11c-40.47,0 -78.42,-10.82 -111.11,-29.73l0 -81.38 111.11 0zm-111.11 0l0 81.38c-33.74,-19.52 -61.87,-47.65 -81.38,-81.38l81.38 0zm0 0l-81.38 0c-18.91,-32.69 -29.73,-70.64 -29.73,-111.12l111.11 0 0 111.12zm0 -111.12l-111.11 0c0,-40.47 10.82,-78.42 29.73,-111.11l81.38 0 0 111.11zm0 -111.11l-81.38 0c19.51,-33.73 47.64,-61.86 81.38,-81.38l0 81.38zm0 0l0 -81.38c32.69,-18.91 70.64,-29.73 111.11,-29.73l0 111.11 -111.11 0zm111.11 0l0 -111.11c40.48,0 78.43,10.82 111.11,29.73l0 81.38 -111.11 0zm0 0l111.11 0 -111.11 111.11 0 -111.11zm0 0l0 111.11 -111.11 0 0 -111.11 111.11 0zm-111.11 111.11l111.11 0 0 111.12 -111.11 0 0 -111.12zm222.22 -111.11l0 -81.38c16.87,9.76 32.34,21.67 46.03,35.36l-46.03 46.02z';

function DociFullLogo({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="-6 -6 2012 901"
      preserveAspectRatio="xMidYMid meet"
      fill="currentColor"
      fillRule="evenodd"
      clipRule="evenodd"
      role="img"
      aria-label="DOCI"
      className={`block h-auto w-full select-none ${className}`}
    >
      <path d={DOCI_PATH_A} />
      <path d={DOCI_PATH_B} />
    </svg>
  );
}

export default function Footer({ onNavigate, onOpenCommission }: FooterProps) {
  const footerRef = useRef<HTMLElement>(null);
  const voltSurfaceRef = useRef<HTMLDivElement>(null);
  const wordmarkWrapRef = useRef<HTMLDivElement>(null);

  // Hard Lando-style angled color-flip / wipe transition into full #C8FF00 Acid Volt
  useEffect(() => {
    const footer = footerRef.current;
    const voltSurface = voltSurfaceRef.current;
    if (!footer || !voltSurface || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const computeEnd = (self: ScrollTrigger) => {
        const triggerH = (self.trigger as HTMLElement).offsetHeight;
        const vh = window.innerHeight;
        // Always complete well before reaching bottom of document on any monitor height
        const travel = Math.min(vh * 0.4, Math.max(140, triggerH * 0.72));
        return `+=${Math.round(travel)}`;
      };

      gsap.fromTo(
        voltSurface,
        { clipPath: 'polygon(0% 0%, 0% 0%, -8% 100%, 0% 100%)' },
        {
          clipPath: 'polygon(0% 0%, 108% 0%, 100% 100%, 0% 100%)',
          ease: 'none',
          scrollTrigger: {
            trigger: footer,
            start: 'top 95%',
            end: computeEnd,
            scrub: 0.25,
            invalidateOnRefresh: true,
          },
        }
      );

      if (wordmarkWrapRef.current) {
        gsap.fromTo(
          wordmarkWrapRef.current,
          { y: 28, scale: 0.985 },
          {
            y: 0,
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: footer,
              start: 'top 95%',
              end: computeEnd,
              scrub: 0.35,
              invalidateOnRefresh: true,
            },
          }
        );
      }
    }, footerRef);

    return () => ctx.revert();
  }, []);

  return (
    <footer
      id="contact"
      ref={footerRef}
      data-cursor-surface="volt"
      className="relative z-20 w-full overflow-hidden border-t-2 border-[#C8FF00] bg-[#0E0E0E]"
    >
      {/* Pre-Wipe Dark Monolith Twin (Uncovered Before Razor Color-Flip Sweeps Past) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 flex flex-col justify-between bg-[#0E0E0E] text-[#F4F4F2]"
      >
        <div className="flex flex-col justify-between gap-6 px-[3vw] py-8 sm:py-10 lg:flex-row lg:items-end lg:py-12">
          <div className="font-sans text-[clamp(2.5rem,5.8vw,5.4rem)] font-extrabold uppercase leading-[0.86] tracking-[-0.055em] text-[#F4F4F2]/85">
            GOT A WILD IDEA?
          </div>
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
            <span className="px-3 py-2 font-mono text-sm font-bold uppercase tracking-telemetry text-[#C8FF00] sm:text-base">
              info@rydhx.art
            </span>
            <span className="inline-flex h-12 items-center border-2 border-[#C8FF00] px-6 font-mono text-xs font-bold uppercase tracking-telemetry text-[#C8FF00]">
              COMMISSION BRIEF ↗
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 border-y border-[#F4F4F2]/15 md:grid-cols-4">
          {SOCIAL_LINKS.map((link, idx) => (
            <div
              key={link.label}
              className={`flex h-12 items-center justify-between px-[3vw] font-mono text-xs font-bold uppercase tracking-telemetry text-[#F4F4F2]/55 md:h-14 md:px-[2.2vw] ${
                idx % 2 === 1 ? 'border-l border-[#F4F4F2]/15' : ''
              } ${idx >= 2 ? 'border-t border-[#F4F4F2]/15 md:border-t-0' : ''} ${
                idx >= 1 ? 'md:border-l md:border-[#F4F4F2]/15' : ''
              }`}
            >
              <span>{link.label}</span>
              <span>↗</span>
            </div>
          ))}
        </div>

        <div className="px-[3.5vw] py-8 sm:py-10 md:py-14">
          <DociFullLogo className="text-[#C8FF00]/[0.14]" />
        </div>

        <div className="flex h-12 items-center justify-between border-t border-[#F4F4F2]/15 px-[3vw] font-mono text-[11px] font-bold uppercase tracking-telemetry text-[#F4F4F2]/45 md:h-14">
          <span>© 2026 RIDHO ALIF UTAMA</span>
          <span>TOP ↑</span>
        </div>
      </div>

      {/* Main Full Acid Volt (#C8FF00) Surface with #0E0E0E Ink & Subtle #0E0E0E/25 1px Dividers */}
      <div
        ref={voltSurfaceRef}
        className="relative z-10 w-full bg-[#C8FF00] text-[#0E0E0E] selection:bg-[#0E0E0E] selection:text-[#C8FF00] will-change-[clip-path]"
      >
        {/* Top Row: Bold Hook + Direct Email & COMMISSION BRIEF ↗ CTA */}
        <div className="flex flex-col justify-between gap-6 px-[3vw] py-8 sm:py-10 lg:flex-row lg:items-end lg:py-12">
          <h2 className="font-sans text-[clamp(2.5rem,5.8vw,5.4rem)] font-extrabold uppercase leading-[0.86] tracking-[-0.055em] text-[#0E0E0E]">
            GOT A WILD IDEA?
          </h2>

          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
            <a
              href="mailto:info@rydhx.art"
              className="-mx-2.5 inline-flex items-center gap-2 px-2.5 py-2 font-mono text-sm font-bold uppercase tracking-telemetry text-[#0E0E0E] outline-none transition-none hover:bg-[#0E0E0E] hover:text-[#C8FF00] focus-visible:bg-[#0E0E0E] focus-visible:text-[#C8FF00] sm:mx-0 sm:text-base"
            >
              <span>info@rydhx.art</span>
              <span aria-hidden="true" className="text-xs">
                ↗
              </span>
            </a>

            <button
              type="button"
              onClick={onOpenCommission}
              className="inline-flex h-12 w-full items-center justify-center gap-2 border-2 border-[#0E0E0E] bg-transparent px-6 font-mono text-xs font-bold uppercase tracking-telemetry text-[#0E0E0E] outline-none transition-none hover:bg-[#0E0E0E] hover:text-[#C8FF00] focus-visible:bg-[#0E0E0E] focus-visible:text-[#C8FF00] sm:w-auto"
            >
              <span>COMMISSION BRIEF ↗</span>
            </button>
          </div>
        </div>

        {/* Link Row: Clean EMAIL, GITHUB, LINKEDIN, INSTAGRAM Actions with Crisp Hover Inversion */}
        <div className="grid grid-cols-2 border-y border-[#0E0E0E]/25 md:grid-cols-4">
          {SOCIAL_LINKS.map((link, idx) => (
            <a
              key={link.label}
              href={link.href}
              target={link.external ? '_blank' : undefined}
              rel={link.external ? 'noopener noreferrer' : undefined}
              className={`group flex h-12 items-center justify-between px-[3vw] font-mono text-xs font-bold uppercase tracking-telemetry text-[#0E0E0E] outline-none transition-none hover:bg-[#0E0E0E] hover:text-[#C8FF00] focus-visible:bg-[#0E0E0E] focus-visible:text-[#C8FF00] md:h-14 md:px-[2.2vw] ${
                idx % 2 === 1 ? 'border-l border-[#0E0E0E]/25' : ''
              } ${idx >= 2 ? 'border-t border-[#0E0E0E]/25 md:border-t-0' : ''} ${
                idx >= 1 ? 'md:border-l md:border-[#0E0E0E]/25' : ''
              }`}
            >
              <span>{link.label}</span>
              <span
                aria-hidden="true"
                className="transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              >
                ↗
              </span>
            </a>
          ))}
        </div>

        {/* Main Centerpiece: Single Full-Width #0E0E0E DOCI Logo Fitted 100% Intact */}
        <div className="px-[3.5vw] py-8 sm:py-10 md:py-14">
          <div ref={wordmarkWrapRef} className="w-full will-change-transform">
            <DociFullLogo className="text-[#0E0E0E]" />
          </div>
        </div>

        {/* Bottom Strip: Thin Hairline Bar with Copyright & Working TOP ↑ Button */}
        <div className="flex h-12 items-stretch justify-between border-t border-[#0E0E0E]/25 md:h-14">
          <div className="flex items-center px-[3vw] font-mono text-[10px] font-bold uppercase tracking-telemetry text-[#0E0E0E] sm:text-[11px]">
            © 2026 RIDHO ALIF UTAMA
          </div>

          <button
            type="button"
            onClick={() => onNavigate('#top')}
            className="flex shrink-0 items-center gap-2 border-l border-[#0E0E0E]/25 px-5 font-mono text-[11px] font-bold uppercase tracking-telemetry text-[#0E0E0E] outline-none transition-none hover:bg-[#0E0E0E] hover:text-[#C8FF00] focus-visible:bg-[#0E0E0E] focus-visible:text-[#C8FF00] sm:px-7"
          >
            <span>TOP</span>
            <span aria-hidden="true">↑</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
