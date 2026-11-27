import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ACHIEVEMENTS } from '../data/achievementsData';
import { SOLAR_SYSTEM_BODIES } from '../data/solarSystemData';
import type { AchievementDefinition, OrbitDiscoveryState } from '../types/discovery';
import type { CelestialBodyId } from '../types/solarSystem';
import {
  calculateDiscoveryProgress,
  clearDiscoveryStorage,
  loadDiscoveryState,
  reconcileAchievements,
  saveDiscoveryState,
} from '../utils/discoveryStorage';

export interface DiscoveryToastEvent {
  seq: number;
  title: string;
  subtitle: string;
  unlockedAchievements: AchievementDefinition[];
}

export function useDiscoverySystem() {
  const [state, setState] = useState<OrbitDiscoveryState>(() =>
    loadDiscoveryState()
  );
  const [toast, setToast] = useState<DiscoveryToastEvent | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback(
    (
      title: string,
      subtitle: string,
      unlockedAchievements: AchievementDefinition[] = []
    ) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast((prev) => ({
        seq: (prev?.seq ?? 0) + 1,
        title,
        subtitle,
        unlockedAchievements,
      }));
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const discoverBody = useCallback(
    (bodyId: CelestialBodyId) => {
      const body = SOLAR_SYSTEM_BODIES.find((b) => b.id === bodyId);
      if (!body) return false;

      let didDiscover = false;

      setState((prev) => {
        // Prevent duplicate discoveries
        if (prev.discoveries[bodyId]) {
          return prev;
        }

        didDiscover = true;
        const nowIso = new Date().toISOString();
        const nextDiscoveries = {
          ...prev.discoveries,
          [bodyId]: {
            id: bodyId,
            discoveredAt: nowIso,
          },
        };

        const { achievements: nextAchievements, newlyUnlocked } =
          reconcileAchievements(nextDiscoveries, prev.achievements, nowIso);

        const nextState: OrbitDiscoveryState = {
          discoveries: nextDiscoveries,
          achievements: nextAchievements,
        };
        saveDiscoveryState(nextState);

        const nextProgress = calculateDiscoveryProgress(nextDiscoveries);
        showToast(
          `${body.name} Discovered`,
          `${nextProgress.discoveredCount}/${nextProgress.totalCount} bodies logged (${nextProgress.formattedPercentage})`,
          newlyUnlocked
        );

        return nextState;
      });

      return didDiscover;
    },
    [showToast]
  );

  const resetProgress = useCallback(() => {
    const empty = clearDiscoveryStorage();
    setState(empty);
    showToast('Exploration Log Reset', 'All discoveries and badges cleared');
  }, [showToast]);

  const progress = useMemo(
    () => calculateDiscoveryProgress(state.discoveries),
    [state.discoveries]
  );

  const unlockedAchievementsCount = useMemo(
    () =>
      ACHIEVEMENTS.filter((ach) => Boolean(state.achievements[ach.id])).length,
    [state.achievements]
  );

  return {
    discoveries: state.discoveries,
    achievements: state.achievements,
    progress,
    unlockedAchievementsCount,
    totalAchievementsCount: ACHIEVEMENTS.length,
    toast,
    dismissToast,
    discoverBody,
    resetProgress,
  };
}
