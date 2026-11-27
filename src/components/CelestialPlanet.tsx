import type { CSSProperties } from 'react';
import type { ExplorationMode, ParallaxOffset } from '../types/orbit';

interface CelestialPlanetProps {
  explorationMode: ExplorationMode;
  parallax: ParallaxOffset;
  isOverlayOpen: boolean;
}

export function CelestialPlanet({
  explorationMode,
  parallax,
  isOverlayOpen,
}: CelestialPlanetProps) {
  const planetStyle: CSSProperties = {
    transform: `perspective(1100px) translate3d(${(parallax.x * -22).toFixed(2)}px, ${(parallax.y * -16).toFixed(2)}px, 0) rotateY(${(parallax.x * 3.6).toFixed(2)}deg) rotateX(${(parallax.y * -2.8).toFixed(2)}deg)`,
  };

  const haloStyle: CSSProperties = {
    transform: `translate3d(${(parallax.x * 10).toFixed(2)}px, ${(parallax.y * 8).toFixed(2)}px, 0)`,
  };

  return (
    <div
      className={`planet-stage planet-stage--${explorationMode} ${
        isOverlayOpen ? 'planet-stage--dimmed' : ''
      }`}
      aria-hidden="true"
    >
      <div className="planet-parallax" style={planetStyle}>
        <div className="planet-float">
          {/* Outer atmospheric scattering halo */}
          <div className="planet-halo" style={haloStyle} />

          {/* Orbital telemetry SVG arcs around the planet */}
          <svg
            className="planet-orbital-reticle"
            viewBox="0 0 600 600"
            fill="none"
          >
            <circle
              cx="300"
              cy="300"
              r="276"
              stroke="url(#reticleGrad)"
              strokeWidth="1"
              strokeDasharray="3 11"
              opacity="0.52"
            />
            <circle
              cx="300"
              cy="300"
              r="230"
              stroke="rgba(148, 197, 255, 0.18)"
              strokeWidth="1"
              strokeDasharray="96 220"
            />
            <circle
              cx="300"
              cy="300"
              r="192"
              stroke="rgba(94, 234, 212, 0.12)"
              strokeWidth="0.9"
              strokeDasharray="18 36"
            />
            {/* Cardinal calibration ticks */}
            <path
              d="M300 12 V30 M300 570 V588 M12 300 H30 M570 300 H588"
              stroke="rgba(94, 234, 212, 0.48)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <defs>
              <linearGradient
                id="reticleGrad"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.65" />
                <stop offset="50%" stopColor="#a78bfa" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#f5b971" stopOpacity="0.54" />
              </linearGradient>
            </defs>
          </svg>

          {/* Back half of the planetary ring system */}
          <div className="planet-ring-plane planet-ring-plane--back">
            <div className="planet-ring-band planet-ring-band--outer" />
            <div className="planet-ring-band planet-ring-band--inner" />
          </div>

          {/* Core Planet Sphere */}
          <div className="planet-sphere">
            <div className="planet-atmosphere-bands" />
            <div className="planet-terminator" />
            <div className="planet-rim-light" />
            <div className="planet-horizon-warmth" />
          </div>

          {/* Front half of the planetary ring system passing over the sphere */}
          <div className="planet-ring-plane planet-ring-plane--front">
            <div className="planet-ring-band planet-ring-band--outer" />
            <div className="planet-ring-band planet-ring-band--inner" />
          </div>

          {/* Orbiting shepherd moonlets */}
          <div className="planet-moon-orbit">
            <span className="planet-moonlet" />
          </div>
          <div className="planet-moon-orbit planet-moon-orbit--secondary">
            <span className="planet-moonlet planet-moonlet--warm" />
          </div>
        </div>
      </div>
    </div>
  );
}
