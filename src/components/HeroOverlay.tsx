import { ArrowRight, Compass, RotateCcw, Sparkles } from 'lucide-react';
import type { ExplorationMode, ParallaxOffset } from '../types/orbit';
import { MISSION_META } from '../data/orbitContent';

interface HeroOverlayProps {
  explorationMode: ExplorationMode;
  parallax: ParallaxOffset;
  onBeginExploration: () => void;
  onReturnToOrbit: () => void;
  onDiscoverUniverse: () => void;
}

export function HeroOverlay({
  explorationMode,
  parallax,
  onBeginExploration,
  onReturnToOrbit,
  onDiscoverUniverse,
}: HeroOverlayProps) {
  const isEngaged = explorationMode === 'engaged';
  const isWarping = explorationMode === 'warping';

  const statusText = isWarping
    ? MISSION_META.warpingStatus
    : isEngaged
      ? MISSION_META.engagedStatus
      : MISSION_META.standbyStatus;

  const raSeconds = Math.max(0, Math.min(59, Math.round(28 + parallax.x * 12)));
  const coordinatesText = `RA 19h 59m ${String(raSeconds).padStart(2, '0')}s · +40° 44′`;

  return (
    <section
      className={`hero-container hero-container--${explorationMode}`}
      aria-label="ORBIT Exploration Launchpad"
    >
      <div className="hero-content">
        {/* Subtle Mission Eyebrow Badge */}
        <div className="hero-badge">
          <span
            className={`status-dot status-dot--${explorationMode}`}
            aria-hidden="true"
          />
          <span>{MISSION_META.missionId}</span>
          <span className="hero-badge-divider" aria-hidden="true">
            /
          </span>
          <span>CYGNUS ARM</span>
        </div>

        {/* Cinematic Title */}
        <h1 className="hero-title">
          <span className="hero-title-main">ORBIT</span>
          <span className="hero-title-sub">
            <span className="hero-title-rule" aria-hidden="true" />
            <span>Beyond the Known</span>
            <span className="hero-title-rule" aria-hidden="true" />
          </span>
        </h1>

        {/* Short Description */}
        <p className="hero-description">
          {isEngaged
            ? 'Deep-space optical array locked onto Cygnus-X. Trajectory telemetry streaming live across the outer ring horizon.'
            : 'The universe is vast. Your exploration begins here.'}
        </p>

        {/* Primary & Secondary Actions */}
        <div className="hero-actions">
          {!isEngaged ? (
            <button
              type="button"
              className="btn-primary"
              onClick={onBeginExploration}
              disabled={isWarping}
            >
              <span className="btn-primary-glow" aria-hidden="true" />
              <Sparkles size={16} className="btn-icon-lead" aria-hidden="true" />
              <span>
                {isWarping ? 'ENGAGING THRUSTERS...' : 'BEGIN EXPLORATION'}
              </span>
              <ArrowRight
                size={16}
                className="btn-icon-trail"
                aria-hidden="true"
              />
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary btn-primary--engaged"
              onClick={onReturnToOrbit}
            >
              <span className="btn-primary-glow" aria-hidden="true" />
              <RotateCcw size={15} className="btn-icon-lead" aria-hidden="true" />
              <span>RETURN TO ORBITAL HOLD</span>
            </button>
          )}

          <button
            type="button"
            className="btn-secondary"
            onClick={onDiscoverUniverse}
          >
            <Compass size={16} className="btn-icon-lead" aria-hidden="true" />
            <span>DISCOVER THE UNIVERSE</span>
          </button>
        </div>

        {/* Compact Mission Telemetry Strip */}
        <div
          className="hero-telemetry-strip"
          role="region"
          aria-label="Mission Status Details"
        >
          <div className="telemetry-item">
            <span className="telemetry-label">Exploration Status</span>
            <span className="telemetry-value">{statusText}</span>
          </div>
          <div className="telemetry-divider" aria-hidden="true" />
          <div className="telemetry-item">
            <span className="telemetry-label">Coordinates</span>
            <span className="telemetry-value">{coordinatesText}</span>
          </div>
          <div className="telemetry-divider" aria-hidden="true" />
          <div className="telemetry-item">
            <span className="telemetry-label">Universe Sector</span>
            <span className="telemetry-value">{MISSION_META.sector}</span>
          </div>
          <div className="telemetry-divider" aria-hidden="true" />
          <div className="telemetry-item">
            <span className="telemetry-label">Mission ID</span>
            <span className="telemetry-value">{MISSION_META.missionId}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
