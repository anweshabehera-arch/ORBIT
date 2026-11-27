export type NavSection =
  | 'explore'
  | 'discover'
  | 'missions'
  | 'about'
  | 'log'
  | 'achievements';

export type ExplorationMode = 'standby' | 'warping' | 'engaged';

export interface ParallaxOffset {
  x: number;
  y: number;
}

export interface CosmicDomain {
  id: string;
  title: string;
  subtitle: string;
  classification: string;
  distanceLabel: string;
  description: string;
  accent: 'cyan' | 'violet' | 'blue' | 'amber';
}

export interface MissionParameter {
  label: string;
  value: string;
  detail: string;
  status: 'nominal' | 'active' | 'locked';
}
