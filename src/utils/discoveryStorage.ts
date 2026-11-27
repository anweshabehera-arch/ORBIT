import { ACHIEVEMENTS } from '../data/achievementsData';
import { SOLAR_SYSTEM_BODIES } from '../data/solarSystemData';
import type {
  AchievementDefinition,
  AchievementId,
  AchievementUnlockRecord,
  DiscoveryRecord,
  OrbitDiscoveryState,
} from '../types/discovery';
import type { CelestialBodyId } from '../types/solarSystem';

const STORAGE_KEY = 'orbit.discovery.v1';

const VALID_BODY_IDS = new Set<CelestialBodyId>(
  SOLAR_SYSTEM_BODIES.map((body) => body.id)
);

export function createEmptyDiscoveryState(): OrbitDiscoveryState {
  return {
    discoveries: {},
    achievements: {},
  };
}

function isValidIsoString(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim()) return false;
  return !Number.isNaN(Date.parse(value));
}

export function reconcileAchievements(
  discoveries: Partial<Record<CelestialBodyId, DiscoveryRecord>>,
  existingAchievements: Partial<Record<AchievementId, AchievementUnlockRecord>>,
  nowIso = new Date().toISOString()
): {
  achievements: Partial<Record<AchievementId, AchievementUnlockRecord>>;
  newlyUnlocked: AchievementDefinition[];
} {
  const discoveredIds = new Set<CelestialBodyId>(
    Object.keys(discoveries) as CelestialBodyId[]
  );
  const nextAchievements: Partial<Record<AchievementId, AchievementUnlockRecord>> =
    {};
  const newlyUnlocked: AchievementDefinition[] = [];

  for (const def of ACHIEVEMENTS) {
    if (def.isUnlocked(discoveredIds)) {
      const prior = existingAchievements[def.id];
      if (prior && isValidIsoString(prior.unlockedAt)) {
        nextAchievements[def.id] = prior;
      } else {
        nextAchievements[def.id] = {
          id: def.id,
          unlockedAt: nowIso,
        };
        newlyUnlocked.push(def);
      }
    }
  }

  return { achievements: nextAchievements, newlyUnlocked };
}

export function loadDiscoveryState(): OrbitDiscoveryState {
  if (typeof window === 'undefined') {
    return createEmptyDiscoveryState();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyDiscoveryState();

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return createEmptyDiscoveryState();
    }

    const record = parsed as Record<string, unknown>;
    const rawDiscoveries =
      record.discoveries && typeof record.discoveries === 'object'
        ? (record.discoveries as Record<string, unknown>)
        : {};
    const rawAchievements =
      record.achievements && typeof record.achievements === 'object'
        ? (record.achievements as Record<string, unknown>)
        : {};

    const cleanDiscoveries: Partial<Record<CelestialBodyId, DiscoveryRecord>> =
      {};

    for (const [key, value] of Object.entries(rawDiscoveries)) {
      const bodyId = key as CelestialBodyId;
      if (!VALID_BODY_IDS.has(bodyId)) continue;
      if (!value || typeof value !== 'object') continue;
      const item = value as Record<string, unknown>;
      if (!isValidIsoString(item.discoveredAt)) continue;

      cleanDiscoveries[bodyId] = {
        id: bodyId,
        discoveredAt: item.discoveredAt,
      };
    }

    const cleanExistingAchievements: Partial<
      Record<AchievementId, AchievementUnlockRecord>
    > = {};

    for (const def of ACHIEVEMENTS) {
      const rawAch = rawAchievements[def.id];
      if (rawAch && typeof rawAch === 'object') {
        const item = rawAch as Record<string, unknown>;
        if (isValidIsoString(item.unlockedAt)) {
          cleanExistingAchievements[def.id] = {
            id: def.id,
            unlockedAt: item.unlockedAt,
          };
        }
      }
    }

    const { achievements } = reconcileAchievements(
      cleanDiscoveries,
      cleanExistingAchievements
    );

    return {
      discoveries: cleanDiscoveries,
      achievements,
    };
  } catch {
    return createEmptyDiscoveryState();
  }
}

export function saveDiscoveryState(state: OrbitDiscoveryState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private mode failures cleanly
  }
}

export function clearDiscoveryStorage(): OrbitDiscoveryState {
  const empty = createEmptyDiscoveryState();
  saveDiscoveryState(empty);
  return empty;
}

export function calculateDiscoveryProgress(
  discoveries: Partial<Record<CelestialBodyId, DiscoveryRecord>>
): {
  discoveredCount: number;
  totalCount: number;
  percentage: number;
  formattedPercentage: string;
} {
  const totalCount = SOLAR_SYSTEM_BODIES.length;
  const discoveredCount = Object.keys(discoveries).filter((id) =>
    VALID_BODY_IDS.has(id as CelestialBodyId)
  ).length;
  const percentage =
    totalCount > 0 ? Number(((discoveredCount / totalCount) * 100).toFixed(1)) : 0;
  const formattedPercentage = Number.isInteger(percentage)
    ? `${percentage}%`
    : `${percentage.toFixed(1)}%`;

  return {
    discoveredCount,
    totalCount,
    percentage,
    formattedPercentage,
  };
}

export function formatDiscoveryTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Recorded';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
