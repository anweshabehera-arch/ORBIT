import type { ExplorationMode, ParallaxOffset } from '../types/orbit';
import { MISSION_META } from '../data/orbitContent';

interface ExplorationHudProps {
  explorationMode: ExplorationMode;
  parallax: ParallaxOffset;
  explorationProgress: number;
  discoveredCount: number;
  totalBodies: number;
}

export function ExplorationHud({
  explorationMode,
  parallax,
  explorationProgress,
  discoveredCount,
  totalBodies,
}: ExplorationHudProps) {
  // Subtle micro-drift on coordinates based on cursor parallax
  const raSeconds = Math.max(0, Math.min(59, Math.round(28 + parallax.x * 12)));
  const decSeconds = Math.max(0, Math.min(59, Math.round(2 + (parallax.y + 1) * 9)));
  const formattedRa = `19h 59m ${String(raSeconds).padStart(2, '0')}s`;
  const formattedDec = `+40° 44′ ${String(decSeconds).padStart(2, '0')}″`;

  const circumference = 2 * Math.PI * 18;
  const strokeDashoffset =
    circumference - (explorationProgress / 100) * circumference;

  const velocity =
    explorationMode === 'warping'
      ? '1.84 c'
      : explorationMode === 'engaged'
        ? '0.42 c'
        : '11.2 km/s';

  const systemLabel =
    explorationMode === 'warping'
      ? 'PROPULSION SURGE'
      : explorationMode === 'engaged'
        ? 'DEEP SCAN ACTIVE'
        : 'ORBITAL NOMINAL';

  return (
    <aside className="hud-layer" aria-label="Spacecraft Telemetry HUD">
      {/* Subtle Corner Reticle Framing */}
      <div className="hud-corner hud-corner--tl" aria-hidden="true" />
      <div className="hud-corner hud-corner--tr" aria-hidden="true" />
      <div className="hud-corner hud-corner--bl" aria-hidden="true" />
      <div className="hud-corner hud-corner--br" aria-hidden="true" />

      {/* Top-Left Sector & Coordinates */}
      <div className="hud-cluster hud-cluster--tl">
        <div className="hud-eyebrow">
          <span className="hud-tick" aria-hidden="true" />
          <span>CURRENT SECTOR</span>
        </div>
        <div className="hud-value">{MISSION_META.sector}</div>
        <div className="hud-subrow">
          <span>RA {formattedRa}</span>
          <span className="hud-sep" aria-hidden="true">
            ·
          </span>
          <span>DEC {formattedDec}</span>
        </div>
      </div>

      {/* Top-Right System Status */}
      <div className="hud-cluster hud-cluster--tr">
        <div className="hud-eyebrow">
          <span>SYSTEM STATUS</span>
          <span className="hud-tick" aria-hidden="true" />
        </div>
        <div className="hud-value hud-value--status">
          <span
            className={`status-dot status-dot--${explorationMode}`}
            aria-hidden="true"
          />
          <span>{systemLabel}</span>
        </div>
        <div className="hud-subrow">
          <span>ALT {MISSION_META.orbitalAltitude}</span>
          <span className="hud-sep" aria-hidden="true">
            ·
          </span>
          <span>VEL {velocity}</span>
        </div>
      </div>

      {/* Bottom-Left Exploration Progress */}
      <div className="hud-cluster hud-cluster--bl">
        <div className="hud-progress-widget">
          <svg
            className="hud-progress-ring"
            viewBox="0 0 44 44"
            aria-hidden="true"
          >
            <circle
              cx="22"
              cy="22"
              r="18"
              fill="none"
              stroke="rgba(148, 188, 255, 0.14)"
              strokeWidth="2.2"
            />
            <circle
              cx="22"
              cy="22"
              r="18"
              fill="none"
              stroke="url(#hudProgressGrad)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 22 22)"
              style={{ transition: 'stroke-dashoffset 0.7s cubic-bezier(0.22, 1, 0.36, 1)' }}
            />
            <defs>
              <linearGradient id="hudProgressGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#5eead4" />
                <stop offset="100%" stopColor="#38bdf8" />
              </linearGradient>
            </defs>
          </svg>
          <div>
            <div className="hud-eyebrow">EXPLORATION PROGRESS</div>
            <div className="hud-value">
              {Number.isInteger(explorationProgress)
                ? `${explorationProgress}%`
                : `${explorationProgress.toFixed(1)}%`}{' '}
              <span className="hud-unit">
                {discoveredCount}/{totalBodies} CHARTED
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom-Right Decorative Orbital Indicators */}
      <div className="hud-cluster hud-cluster--br">
        <div className="hud-orbital-indicator">
          <div className="hud-azimuth-scale" aria-hidden="true">
            <span />
            <span />
            <span className="is-tall" />
            <span />
            <span />
            <span className="is-accent" />
            <span />
            <span />
            <span className="is-tall" />
            <span />
            <span />
          </div>
          <div className="hud-orbital-meta">
            <span>INC {MISSION_META.inclination}</span>
            <span className="hud-sep" aria-hidden="true">
              //
            </span>
            <span>ORBITAL SYNC</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
