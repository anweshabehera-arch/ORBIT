import type { CelestialBodyId } from './solarSystem';

export type AchievementId =
  | 'first-contact'
  | 'solar-explorer'
  | 'inner-worlds'
  | 'gas-giants'
  | 'ice-giants'
  | 'cosmic-cartographer';

export interface DiscoveryRecord {
  id: CelestialBodyId;
  discoveredAt: string;
}

export interface AchievementUnlockRecord {
  id: AchievementId;
  unlockedAt: string;
}

export interface OrbitDiscoveryState {
  discoveries: Partial<Record<CelestialBodyId, DiscoveryRecord>>;
  achievements: Partial<Record<AchievementId, AchievementUnlockRecord>>;
}

export interface AchievementDefinition {
  id: AchievementId;
  name: string;
  description: string;
  conditionLabel: string;
  icon: 'compass' | 'sun' | 'orbit' | 'layers' | 'snowflake' | 'trophy';
  isUnlocked: (discoveredIds: Set<CelestialBodyId>) => boolean;
}
