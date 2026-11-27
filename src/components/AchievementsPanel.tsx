import {
  CheckCircle2,
  Compass,
  Layers,
  Lock,
  Orbit,
  Snowflake,
  Sun,
  Trophy,
} from 'lucide-react';
import { ACHIEVEMENTS } from '../data/achievementsData';
import type {
  AchievementDefinition,
  AchievementId,
  AchievementUnlockRecord,
} from '../types/discovery';
import { formatDiscoveryTimestamp } from '../utils/discoveryStorage';

interface AchievementsPanelProps {
  achievements: Partial<Record<AchievementId, AchievementUnlockRecord>>;
  unlockedCount: number;
  totalCount: number;
  onGoToSolarSystem: () => void;
}

function renderAchievementIcon(icon: AchievementDefinition['icon']) {
  switch (icon) {
    case 'compass':
      return <Compass size={20} aria-hidden="true" />;
    case 'sun':
      return <Sun size={20} aria-hidden="true" />;
    case 'orbit':
      return <Orbit size={20} aria-hidden="true" />;
    case 'layers':
      return <Layers size={20} aria-hidden="true" />;
    case 'snowflake':
      return <Snowflake size={20} aria-hidden="true" />;
    case 'trophy':
      return <Trophy size={20} aria-hidden="true" />;
  }
}

export function AchievementsPanel({
  achievements,
  unlockedCount,
  totalCount,
  onGoToSolarSystem,
}: AchievementsPanelProps) {
  return (
    <div className="section-body">
      <div className="discovery-summary-header">
        <div>
          <h2 id="overlay-heading" className="section-title">
            Achievements
          </h2>
          <p className="section-lead">
            Milestones earned automatically by discovering celestial bodies
            across the solar system.
          </p>
        </div>

        <div className="discovery-stat-box">
          <div className="discovery-stat-numbers">
            <span className="discovery-stat-count">
              {unlockedCount} / {totalCount}
            </span>
            <span className="discovery-stat-pct">UNLOCKED</span>
          </div>
          <div className="discovery-progress-track">
            <div
              className="discovery-progress-fill"
              style={{
                width: `${totalCount > 0 ? (unlockedCount / totalCount) * 100 : 0}%`,
              }}
            />
          </div>
        </div>
      </div>

      <div className="achievements-grid">
        {ACHIEVEMENTS.map((ach) => {
          const record = achievements[ach.id];
          const isUnlocked = Boolean(record);

          return (
            <article
              key={ach.id}
              className={`achievement-card ${
                isUnlocked ? 'is-unlocked' : 'is-locked'
              }`}
            >
              <div className="achievement-card-head">
                <div
                  className={`achievement-badge ${
                    isUnlocked ? 'is-unlocked' : 'is-locked'
                  }`}
                >
                  {renderAchievementIcon(ach.icon)}
                </div>

                <span
                  className={`achievement-status ${
                    isUnlocked ? 'is-unlocked' : 'is-locked'
                  }`}
                >
                  {isUnlocked ? (
                    <>
                      <CheckCircle2 size={12} aria-hidden="true" />
                      <span>UNLOCKED</span>
                    </>
                  ) : (
                    <>
                      <Lock size={11} aria-hidden="true" />
                      <span>LOCKED</span>
                    </>
                  )}
                </span>
              </div>

              <h3 className="achievement-name">{ach.name}</h3>
              <p className="achievement-desc">{ach.description}</p>

              <div className="achievement-condition">
                <span>Condition: {ach.conditionLabel}</span>
                {isUnlocked && record && (
                  <span className="achievement-unlocked-time">
                    {formatDiscoveryTimestamp(record.unlockedAt)}
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className="section-footer-bar">
        <span className="section-footer-note">
          Explore planets in the 3D Solar System and mark them discovered to
          unlock badges.
        </span>
        <button
          type="button"
          className="btn-primary btn-primary--compact"
          onClick={onGoToSolarSystem}
        >
          <span>EXPLORE SOLAR SYSTEM</span>
        </button>
      </div>
    </div>
  );
}
