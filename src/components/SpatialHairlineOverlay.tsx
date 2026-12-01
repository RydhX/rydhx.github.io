export type DropVariant = 'flood' | 'webgis' | 'mcda' | 'urban';

/** 1px spatial hairline schematics laid over each drop plate. */
export default function SpatialHairlineOverlay({ variant }: { variant: DropVariant }) {
  if (variant === 'flood') {
    return (
      <svg
        viewBox="0 0 600 375"
        fill="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
        preserveAspectRatio="none"
      >
        <path
          d="M0 290 C 120 250, 220 320, 340 265 C 450 215, 520 260, 600 220"
          stroke="rgba(244,244,242,0.22)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M0 245 C 140 195, 240 275, 360 215 C 460 165, 530 210, 600 170"
          stroke="rgba(244,244,242,0.3)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M0 198 C 155 140, 255 225, 385 158 C 475 112, 540 155, 600 118"
          stroke="#B8F200"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
          className=" opacity-85 transition-opacity duration-300 group-hover:opacity-100"
        />
        <path
          d="M0 148 C 165 95, 275 170, 405 108 C 490 68, 548 102, 600 72"
          stroke="rgba(244,244,242,0.18)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <line
          x1="0"
          y1="198"
          x2="600"
          y2="198"
          stroke="rgba(184,242,0,0.28)"
          strokeDasharray="4 4"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    );
  }

  if (variant === 'webgis') {
    return (
      <svg
        viewBox="0 0 600 375"
        fill="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
        preserveAspectRatio="none"
      >
        <line x1="150" y1="0" x2="150" y2="375" stroke="rgba(244,244,242,0.16)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <line x1="300" y1="0" x2="300" y2="375" stroke="rgba(244,244,242,0.16)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <line x1="450" y1="0" x2="450" y2="375" stroke="rgba(244,244,242,0.16)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <line x1="0" y1="125" x2="600" y2="125" stroke="rgba(244,244,242,0.16)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <line x1="0" y1="250" x2="600" y2="250" stroke="rgba(244,244,242,0.16)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <polygon
          points="185,92 395,74 428,228 214,264"
          stroke="#B8F200"
          fill="rgba(184,242,0,0.06)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <line x1="300" y1="74" x2="300" y2="250" stroke="rgba(184,242,0,0.45)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <line x1="185" y1="178" x2="428" y2="178" stroke="rgba(184,242,0,0.45)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </svg>
    );
  }

  if (variant === 'mcda') {
    return (
      <svg
        viewBox="0 0 600 375"
        fill="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <circle cx="300" cy="188" r="52" stroke="#B8F200" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <circle cx="300" cy="188" r="108" stroke="rgba(244,244,242,0.26)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <circle cx="300" cy="188" r="164" stroke="rgba(244,244,242,0.14)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <line x1="80" y1="188" x2="520" y2="188" stroke="rgba(244,244,242,0.18)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <line x1="300" y1="20" x2="300" y2="355" stroke="rgba(244,244,242,0.18)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <line x1="300" y1="188" x2="424" y2="108" stroke="#B8F200" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <circle cx="300" cy="188" r="3.5" fill="#FF1675" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 600 375"
      fill="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
      preserveAspectRatio="none"
    >
      <line x1="0" y1="0" x2="600" y2="375" stroke="rgba(244,244,242,0.15)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      <line x1="600" y1="0" x2="0" y2="375" stroke="rgba(244,244,242,0.15)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      <rect x="96" y="60" width="408" height="255" stroke="rgba(244,244,242,0.24)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      <rect x="210" y="132" width="180" height="111" stroke="#B8F200" strokeWidth="1" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
