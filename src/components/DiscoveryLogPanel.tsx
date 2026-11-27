import { useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Lock,
  RotateCcw,
} from 'lucide-react';
import { SOLAR_SYSTEM_BODIES } from '../data/solarSystemData';
import type { DiscoveryRecord } from '../types/discovery';
import type { CelestialBodyId } from '../types/solarSystem';
import { formatDiscoveryTimestamp } from '../utils/discoveryStorage';

interface DiscoveryLogPanelProps {
  discoveries: Partial<Record<CelestialBodyId, DiscoveryRecord>>;
  discoveredCount: number;
  totalCount: number;
  percentage: number;
  formattedPercentage: string;
  onSelectDiscoveredBody: (id: CelestialBodyId) => void;
  onResetProgress: () => void;
}

export function DiscoveryLogPanel({
  discoveries,
  discoveredCount,
  totalCount,
  percentage,
  formattedPercentage,
  onSelectDiscoveredBody,
  onResetProgress,
}: DiscoveryLogPanelProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);

  const recentHistory = Object.values(discoveries)
    .filter((rec): rec is DiscoveryRecord => Boolean(rec))
    .sort(
      (a, b) =>
        new Date(b.discoveredAt).getTime() - new Date(a.discoveredAt).getTime()
    );

  return (
    <div className="section-body">
      <div className="discovery-summary-header">
        <div>
          <h2 id="overlay-heading" className="section-title">
            Discovery Log
          </h2>
          <p className="section-lead">
            Survey status across the Sun and all eight planets. Select any
            discovered body to focus on it inside the 3D Solar System.
          </p>
        </div>

        <div className="discovery-stat-box">
          <div className="discovery-stat-numbers">
            <span className="discovery-stat-count">
              {discoveredCount} / {totalCount}
            </span>
            <span className="discovery-stat-pct">{formattedPercentage}</span>
          </div>
          <div
            className="discovery-progress-track"
            role="progressbar"
            aria-valuenow={percentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Solar system discovery progress"
          >
            <div
              className="discovery-progress-fill"
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* All 9 Celestial Bodies Grid */}
      <div className="discovery-log-grid">
        {SOLAR_SYSTEM_BODIES.map((body) => {
          const record = discoveries[body.id];
          const isDiscovered = Boolean(record);

          if (isDiscovered && record) {
            return (
              <button
                key={body.id}
                type="button"
                className="discovery-entry is-discovered"
                onClick={() => onSelectDiscoveredBody(body.id)}
              >
                <div className="discovery-entry-top">
                  <span className="discovery-entry-type">
                    <span
                      className="planet-swatch"
                      style={{ backgroundColor: body.accentColor }}
                      aria-hidden="true"
                    />
                    <span>{body.type}</span>
                  </span>
                  <span className="discovery-status-pill is-discovered">
                    <CheckCircle2 size={12} aria-hidden="true" />
                    <span>DISCOVERED</span>
                  </span>
                </div>

                <div className="discovery-entry-title-row">
                  <h3 className="discovery-entry-name">{body.name}</h3>
                  <span className="discovery-focus-hint">
                    <span>Focus 3D</span>
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </span>
                </div>

                <p className="discovery-entry-desc">{body.description}</p>

                <div className="discovery-entry-time">
                  <Clock size={12} aria-hidden="true" />
                  <span>{formatDiscoveryTimestamp(record.discoveredAt)}</span>
                </div>
              </button>
            );
          }

          return (
            <div
              key={body.id}
              className="discovery-entry is-undiscovered"
              aria-label={`${body.name} — Undiscovered`}
            >
              <div className="discovery-entry-top">
                <span className="discovery-entry-type">
                  <span
                    className="planet-swatch planet-swatch--muted"
                    aria-hidden="true"
                  />
                  <span>{body.type}</span>
                </span>
                <span className="discovery-status-pill is-undiscovered">
                  <Lock size={11} aria-hidden="true" />
                  <span>UNDISCOVERED</span>
                </span>
              </div>

              <div className="discovery-entry-title-row">
                <h3 className="discovery-entry-name">{body.name}</h3>
              </div>

              <p className="discovery-entry-desc">
                Uncharted celestial body. Select {body.name} in the 3D Solar
                System and mark it discovered to record its dossier.
              </p>
            </div>
          );
        })}
      </div>

      {/* Exploration History Strip */}
      {recentHistory.length > 0 && (
        <div className="discovery-history-section">
          <h3 className="discovery-history-heading">EXPLORATION HISTORY</h3>
          <ul className="discovery-history-list" role="list">
            {recentHistory.map((item) => {
              const body = SOLAR_SYSTEM_BODIES.find((b) => b.id === item.id);
              if (!body) return null;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className="discovery-history-item"
                    onClick={() => onSelectDiscoveredBody(body.id)}
                  >
                    <span className="discovery-history-left">
                      <span
                        className="planet-swatch"
                        style={{ backgroundColor: body.accentColor }}
                        aria-hidden="true"
                      />
                      <span className="discovery-history-name">{body.name}</span>
                      <span className="discovery-history-type">{body.type}</span>
                    </span>
                    <span className="discovery-history-time">
                      {formatDiscoveryTimestamp(item.discoveredAt)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Footer with Two-Step Reset Confirmation */}
      <div className="section-footer-bar">
        {!confirmingReset ? (
          <>
            <span className="section-footer-note">
              Progress is saved locally in this browser.
            </span>
            <button
              type="button"
              className="btn-danger-ghost"
              onClick={() => setConfirmingReset(true)}
              disabled={discoveredCount === 0}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>RESET PROGRESS</span>
            </button>
          </>
        ) : (
          <div className="reset-confirm-bar">
            <span className="reset-confirm-text">
              Reset all {discoveredCount} discoveries and unlocked achievements?
            </span>
            <div className="reset-confirm-actions">
              <button
                type="button"
                className="btn-secondary btn-secondary--compact"
                onClick={() => setConfirmingReset(false)}
              >
                CANCEL
              </button>
              <button
                type="button"
                className="btn-danger-solid"
                onClick={() => {
                  onResetProgress();
                  setConfirmingReset(false);
                }}
              >
                CONFIRM RESET
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
