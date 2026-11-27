export type CelestialBodyId =
  | 'sun'
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'moon'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune';

export interface CelestialBodyData {
  id: CelestialBodyId;
  name: string;
  isStar?: boolean;
  isSatellite?: boolean;
  parentId?: CelestialBodyId;
  parentName?: string;
  tooltipSubtitle?: string;
  type: string;
  description: string;
  distanceFromSun: string;
  diameter: string;
  lengthOfDay: string;
  orbitalPeriod: string;
  moons: string;
  fact: string;
  accentColor: string;
  /* Compressed 3D scene scale parameters (visually balanced, order-preserving) */
  sceneRadius: number;
  orbitRadius: number;
  orbitSpeed: number;
  rotationSpeed: number;
  axialTiltDeg: number;
  orbitTiltDeg?: number;
  initialAngle: number;
  hasRings?: boolean;
  ringInnerRatio?: number;
  ringOuterRatio?: number;
  atmosphereColor?: string;
}

export interface HoveredBodyInfo {
  id: CelestialBodyId;
  name: string;
  type: string;
  isStar: boolean;
}
