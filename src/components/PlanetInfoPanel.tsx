import { useEffect, useRef } from 'react';
import { CheckCircle2, Compass, Globe, Radar, Sparkles, X } from 'lucide-react';
import type { DiscoveryRecord } from '../types/discovery';
import type { CelestialBodyData, CelestialBodyId } from '../types/solarSystem';
import { formatDiscoveryTimestamp } from '../utils/discoveryStorage';

interface PlanetInfoPanelProps {
  body: CelestialBodyData | null;
  discoveryRecord: DiscoveryRecord | undefined;
  onDiscoverBody: (id: CelestialBodyId) => void;
  onClose: () => void;
  onReturnToOverview: () => void;
}

export function PlanetInfoPanel({
  body,
  discoveryRecord,
  onDiscoverBody,
  onClose,
  onReturnToOverview,
}: PlanetInfoPanelProps) {
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  }, [body?.id]);

  if (!body) return null;

  const isDiscovered = Boolean(discoveryRecord);

  return (
    <aside
      className="planet-info-panel"
      aria-label={
        body.isStar
          ? `${body.name} Stellar Dossier`
          : body.isSatellite
            ? `${body.name} Natural Satellite Dossier`
            : `${body.name} Planetary Dossier`
      }
    >
      <div className="planet-info-header">
        <div className="planet-info-title-group">
          <div className="planet-info-eyebrow">
            <span
              className="planet-swatch"
              style={{ backgroundColor: body.accentColor }}
              aria-hidden="true"
            />
            <span>{body.type.toUpperCase()}</span>
          </div>
          <h2 className="planet-info-name">{body.name}</h2>
        </div>

        <button
          type="button"
          className="planet-info-close"
          onClick={onClose}
          aria-label={`Close ${body.name} information panel`}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      <div ref={scrollBodyRef} className="planet-info-body">
        <p className="planet-info-desc">{body.description}</p>

        {/* Discovery Action / Confirmation (Sun & 8 planets only; Moon is not tracked as a planet) */}
        {!body.isSatellite &&
          (isDiscovered && discoveryRecord ? (
            <div className="planet-discovered-banner" role="status">
              <CheckCircle2
                size={16}
                className="planet-discovered-icon"
                aria-hidden="true"
              />
              <div className="planet-discovered-copy">
                <span className="planet-discovered-label">DISCOVERED</span>
                <span className="planet-discovered-time">
                  Logged {formatDiscoveryTimestamp(discoveryRecord.discoveredAt)}
                </span>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="planet-discover-btn"
              onClick={() => onDiscoverBody(body.id)}
            >
              <Radar size={15} aria-hidden="true" />
              <span>MARK AS DISCOVERED</span>
            </button>
          ))}

        {body.isSatellite ? (
          <dl className="planet-metrics-grid">
            <div className="planet-metric">
              <dt>Parent</dt>
              <dd>{body.parentName ?? 'Earth'}</dd>
            </div>
            <div className="planet-metric">
              <dt>Avg. Distance from Earth</dt>
              <dd>{body.distanceFromSun}</dd>
            </div>
            <div className="planet-metric">
              <dt>Diameter</dt>
              <dd>{body.diameter}</dd>
            </div>
            <div className="planet-metric">
              <dt>Orbital Period</dt>
              <dd>{body.orbitalPeriod}</dd>
            </div>
          </dl>
        ) : (
          <dl className="planet-metrics-grid">
            <div className="planet-metric">
              <dt>Distance from Sun</dt>
              <dd>{body.distanceFromSun}</dd>
            </div>
            <div className="planet-metric">
              <dt>Diameter</dt>
              <dd>{body.diameter}</dd>
            </div>
            <div className="planet-metric">
              <dt>Length of Day</dt>
              <dd>{body.lengthOfDay}</dd>
            </div>
            <div className="planet-metric">
              <dt>Orbital Period</dt>
              <dd>{body.orbitalPeriod}</dd>
            </div>
            <div className="planet-metric planet-metric--wide">
              <dt>{body.isStar ? 'Planetary System' : 'Known Moons'}</dt>
              <dd>{body.moons}</dd>
            </div>
          </dl>
        )}

        <div className="planet-fact-box">
          <div className="planet-fact-label">
            <Sparkles size={13} aria-hidden="true" />
            <span>SCIENTIFIC NOTE</span>
          </div>
          <p className="planet-fact-text">{body.fact}</p>
        </div>

        <div className="planet-info-actions">
          <button
            type="button"
            className="solar-action-btn solar-action-btn--primary"
            onClick={onReturnToOverview}
          >
            <Compass size={14} aria-hidden="true" />
            <span>FULL SOLAR OVERVIEW</span>
          </button>
        </div>

        <div className="planet-info-footnote">
          <Globe size={12} className="planet-footnote-icon" aria-hidden="true" />
          <span>
            3D scale & distances are compressed for visual clarity; metrics reflect
            approximate NASA/IAU figures.
          </span>
        </div>
      </div>
    </aside>
  );
}
