import {
  ArrowLeft,
  BookOpen,
  Check,
  Compass,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PLANET_LIST, SOLAR_SYSTEM_BODIES } from '../data/solarSystemData';
import type { DiscoveryRecord } from '../types/discovery';
import type { CelestialBodyId } from '../types/solarSystem';

interface SolarSystemControlsProps {
  selectedBodyId: CelestialBodyId | null;
  isPaused: boolean;
  discoveries: Partial<Record<CelestialBodyId, DiscoveryRecord>>;
  discoveredCount: number;
  totalCount: number;
  formattedPercentage: string;
  unlockedAchievementsCount: number;
  totalAchievementsCount: number;
  onSelectBody: (id: CelestialBodyId) => void;
  onTogglePause: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  onReturnToOverview: () => void;
  onExitToLanding: () => void;
  onOpenDiscoveryLog: () => void;
  onOpenAchievements: () => void;
}

export function SolarSystemControls({
  selectedBodyId,
  isPaused,
  discoveries,
  discoveredCount,
  totalCount,
  formattedPercentage,
  unlockedAchievementsCount,
  totalAchievementsCount,
  onSelectBody,
  onTogglePause,
  onZoomIn,
  onZoomOut,
  onResetView,
  onReturnToOverview,
  onExitToLanding,
  onOpenDiscoveryLog,
  onOpenAchievements,
}: SolarSystemControlsProps) {
  const sunBody = SOLAR_SYSTEM_BODIES[0];
  const isSunDiscovered = Boolean(discoveries[sunBody.id]);

  return (
    <>
      {/* Top-left exit & top-right quick Discovery Log / Achievements */}
      <div className="solar-top-bar">
        <button
          type="button"
          className="solar-exit-btn"
          onClick={onExitToLanding}
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>RETURN TO LANDING</span>
        </button>

        <div className="solar-top-right">
          <button
            type="button"
            className="solar-hud-btn"
            onClick={onOpenDiscoveryLog}
            aria-label={`Open Discovery Log (${discoveredCount} of ${totalCount} discovered)`}
          >
            <BookOpen size={14} aria-hidden="true" />
            <span>
              LOG {discoveredCount}/{totalCount}
            </span>
            <span className="solar-hud-pct">{formattedPercentage}</span>
          </button>

          <button
            type="button"
            className="solar-hud-btn"
            onClick={onOpenAchievements}
            aria-label={`Open Achievements (${unlockedAchievementsCount} of ${totalAchievementsCount} unlocked)`}
          >
            <Trophy size={14} aria-hidden="true" />
            <span>
              {unlockedAchievementsCount}/{totalAchievementsCount}
            </span>
          </button>

          <div className="solar-sector-pill" aria-label="Solar System Telemetry">
            <span className="status-dot status-dot--engaged" aria-hidden="true" />
            <span>SOL SYSTEM · DRAG TO ORBIT</span>
          </div>
        </div>
      </div>

      {/* Bottom Dock: Planet Quick-Selector + Camera Controls */}
      <div className="solar-bottom-dock">
        {/* Quick Planet Selector Strip */}
        <nav
          className="planet-selector-bar"
          aria-label="Celestial Body Quick Selector"
        >
          <button
            type="button"
            className={`planet-chip ${selectedBodyId === null ? 'is-active' : ''}`}
            onClick={onReturnToOverview}
          >
            <Compass size={13} aria-hidden="true" />
            <span>Overview</span>
          </button>

          <button
            type="button"
            className={`planet-chip planet-chip--star ${
              selectedBodyId === sunBody.id ? 'is-active' : ''
            } ${isSunDiscovered ? 'is-discovered' : ''}`}
            onClick={() => onSelectBody(sunBody.id)}
            aria-pressed={selectedBodyId === sunBody.id}
          >
            <span
              className="planet-chip-dot"
              style={{ backgroundColor: sunBody.accentColor }}
              aria-hidden="true"
            />
            <span>Sun</span>
            {isSunDiscovered && (
              <Check
                size={12}
                className="planet-chip-check"
                aria-label="Discovered"
              />
            )}
          </button>

          <span className="planet-selector-divider" aria-hidden="true" />

          {PLANET_LIST.map((planet) => {
            const isSelected = selectedBodyId === planet.id;
            const isDiscovered = Boolean(discoveries[planet.id]);
            return (
              <button
                key={planet.id}
                type="button"
                className={`planet-chip ${isSelected ? 'is-active' : ''} ${
                  isDiscovered ? 'is-discovered' : ''
                }`}
                onClick={() => onSelectBody(planet.id)}
                aria-pressed={isSelected}
              >
                <span
                  className="planet-chip-dot"
                  style={{ backgroundColor: planet.accentColor }}
                  aria-hidden="true"
                />
                <span>{planet.name}</span>
                {isDiscovered && (
                  <Check
                    size={12}
                    className="planet-chip-check"
                    aria-label="Discovered"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Camera & Simulation Controls */}
        <div
          className="solar-control-cluster"
          role="toolbar"
          aria-label="Solar System Camera and Orbit Controls"
        >
          <button
            type="button"
            className="solar-icon-btn"
            onClick={onZoomIn}
            aria-label="Zoom in"
            title="Zoom in"
          >
            <ZoomIn size={16} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="solar-icon-btn"
            onClick={onZoomOut}
            aria-label="Zoom out"
            title="Zoom out"
          >
            <ZoomOut size={16} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`solar-icon-btn ${isPaused ? 'is-active' : ''}`}
            onClick={onTogglePause}
            aria-label={isPaused ? 'Resume orbital animation' : 'Pause orbital animation'}
            title={isPaused ? 'Resume orbits' : 'Pause orbits'}
          >
            {isPaused ? (
              <Play size={16} aria-hidden="true" />
            ) : (
              <Pause size={16} aria-hidden="true" />
            )}
            <span className="solar-btn-label">
              {isPaused ? 'Resume' : 'Pause'}
            </span>
          </button>

          <button
            type="button"
            className="solar-icon-btn"
            onClick={onResetView}
            aria-label="Reset camera to full solar system overview"
            title="Reset view"
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span className="solar-btn-label">Reset</span>
          </button>
        </div>
      </div>
    </>
  );
}
