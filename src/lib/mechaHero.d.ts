export type MechaPose = 'ready' | 'combat' | 'hover';

export interface MechaHeroOptions {
  initialPose?: MechaPose;
  autoRotate?: boolean;
  autoRotateSpeed?: number;
  enableZoom?: boolean;
  rimLightColor?: number;
  onRenderStateChange?: (isActive: boolean) => void;
}

export interface MechaHeroController {
  setPose: (pose: MechaPose) => void;
  setExplode: (amount: number) => void;
  setAutoRotate: (enabled: boolean) => void;
  destroy: () => void;
}

export function mountMechaHero(
  containerOrSelector: string | HTMLElement,
  options?: MechaHeroOptions
): MechaHeroController;
