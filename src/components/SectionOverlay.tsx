import { useEffect, useRef } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Compass,
  Orbit,
  Radio,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import type { ExplorationMode, NavSection } from '../types/orbit';
import type {
  AchievementId,
  AchievementUnlockRecord,
  DiscoveryRecord,
} from '../types/discovery';
import type { CelestialBodyId } from '../types/solarSystem';
import {
  COSMIC_DOMAINS,
  MISSION_META,
  MISSION_PARAMETERS,
} from '../data/orbitContent';
import { DiscoveryLogPanel } from './DiscoveryLogPanel';
import { AchievementsPanel } from './AchievementsPanel';

interface SectionOverlayProps {
  activeSection: NavSection;
  explorationMode: ExplorationMode;
  discoveries: Partial<Record<CelestialBodyId, DiscoveryRecord>>;
  achievements: Partial<Record<AchievementId, AchievementUnlockRecord>>;
  discoveredCount: number;
  totalCount: number;
  percentage: number;
  formattedPercentage: string;
  unlockedAchievementsCount: number;
  totalAchievementsCount: number;
  onClose: () => void;
  onBeginExploration: () => void;
  onFocusDiscoveredBody: (id: CelestialBodyId) => void;
  onResetProgress: () => void;
  onHoverDomainAccent: (accent: string | null) => void;
}

export function SectionOverlay({
  activeSection,
  explorationMode,
  discoveries,
  achievements,
  discoveredCount,
  totalCount,
  percentage,
  formattedPercentage,
  unlockedAchievementsCount,
  totalAchievementsCount,
  onClose,
  onBeginExploration,
  onFocusDiscoveredBody,
  onResetProgress,
  onHoverDomainAccent,
}: SectionOverlayProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (activeSection === 'explore') return;

    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      onHoverDomainAccent(null);
    };
  }, [activeSection, onClose, onHoverDomainAccent]);

  if (activeSection === 'explore') return null;

  return (
    <div
      className="section-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="overlay-heading"
    >
      <div className="section-panel">
        <div className="section-panel-header">
          <div className="section-panel-eyebrow">
            {activeSection === 'discover' && (
              <>
                <Compass size={14} aria-hidden="true" />
                <span>COSMIC HORIZONS // SURVEY INDEX</span>
              </>
            )}
            {activeSection === 'missions' && (
              <>
                <Radio size={14} aria-hidden="true" />
                <span>FLIGHT BRIEF // {MISSION_META.missionId}</span>
              </>
            )}
            {activeSection === 'about' && (
              <>
                <Orbit size={14} aria-hidden="true" />
                <span>SYSTEM ARCHITECTURE // ORBIT</span>
              </>
            )}
            {activeSection === 'log' && (
              <>
                <BookOpen size={14} aria-hidden="true" />
                <span>EXPLORATION ARCHIVE // {discoveredCount}/{totalCount} LOGGED</span>
              </>
            )}
            {activeSection === 'achievements' && (
              <>
                <Trophy size={14} aria-hidden="true" />
                <span>
                  COMMENDATIONS // {unlockedAchievementsCount}/
                  {totalAchievementsCount} UNLOCKED
                </span>
              </>
            )}
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            className="section-close-btn"
            onClick={onClose}
            aria-label="Close panel and return to exploration view"
          >
            <span>ESC</span>
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* DISCOVER VIEW */}
        {activeSection === 'discover' && (
          <div className="section-body">
            <div className="section-intro">
              <h2 id="overlay-heading" className="section-title">
                Discover the Universe
              </h2>
              <p className="section-lead">
                Four primary cosmic frontiers charted across the ORBIT deep-space
                observatory. Hover any horizon to attune background atmospheric
                sensors.
              </p>
            </div>

            <div className="discover-grid">
              {COSMIC_DOMAINS.map((domain) => (
                <article
                  key={domain.id}
                  className={`discover-card discover-card--${domain.accent}`}
                  onMouseEnter={() => onHoverDomainAccent(domain.accent)}
                  onMouseLeave={() => onHoverDomainAccent(null)}
                >
                  <div className="discover-card-top">
                    <span className="discover-classification">
                      {domain.classification}
                    </span>
                    <span className="discover-distance">
                      {domain.distanceLabel}
                    </span>
                  </div>
                  <h3 className="discover-card-title">{domain.title}</h3>
                  <p className="discover-card-subtitle">{domain.subtitle}</p>
                  <p className="discover-card-desc">{domain.description}</p>
                </article>
              ))}
            </div>

            <div className="section-footer-bar">
              <span className="section-footer-note">
                Solar System 3D reconnaissance active — {discoveredCount} of{' '}
                {totalCount} bodies discovered.
              </span>
              <button
                type="button"
                className="btn-primary btn-primary--compact"
                onClick={() => {
                  onClose();
                  onBeginExploration();
                }}
              >
                <Sparkles size={15} aria-hidden="true" />
                <span>
                  {explorationMode === 'engaged'
                    ? 'RESUME DEEP SCAN'
                    : 'ENGAGE DEEP SCAN'}
                </span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* DISCOVERY LOG VIEW */}
        {activeSection === 'log' && (
          <DiscoveryLogPanel
            discoveries={discoveries}
            discoveredCount={discoveredCount}
            totalCount={totalCount}
            percentage={percentage}
            formattedPercentage={formattedPercentage}
            onSelectDiscoveredBody={onFocusDiscoveredBody}
            onResetProgress={onResetProgress}
          />
        )}

        {/* ACHIEVEMENTS VIEW */}
        {activeSection === 'achievements' && (
          <AchievementsPanel
            achievements={achievements}
            unlockedCount={unlockedAchievementsCount}
            totalCount={totalAchievementsCount}
            onGoToSolarSystem={() => {
              onClose();
              onBeginExploration();
            }}
          />
        )}

        {/* MISSIONS VIEW */}
        {activeSection === 'missions' && (
          <div className="section-body">
            <div className="section-intro">
              <h2 id="overlay-heading" className="section-title">
                Active Orbital Telemetry
              </h2>
              <p className="section-lead">
                Live flight status for Pathfinder Reconnaissance Unit{' '}
                <strong>{MISSION_META.missionId}</strong> stationed in{' '}
                <strong>{MISSION_META.sector}</strong>.
              </p>
            </div>

            <div className="mission-param-grid">
              {MISSION_PARAMETERS.map((param) => (
                <div key={param.label} className="mission-param-card">
                  <div className="mission-param-head">
                    <span className="mission-param-label">{param.label}</span>
                    <span className={`mission-pill mission-pill--${param.status}`}>
                      {param.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="mission-param-value">{param.value}</div>
                  <div className="mission-param-detail">{param.detail}</div>
                </div>
              ))}
            </div>

            <div className="section-footer-bar">
              <span className="section-footer-note">
                <ShieldCheck
                  size={15}
                  style={{ verticalAlign: 'text-bottom', marginRight: 6 }}
                  aria-hidden="true"
                />
                {discoveredCount}/{totalCount} Solar System bodies logged ·{' '}
                {unlockedAchievementsCount}/{totalAchievementsCount} achievements
                earned.
              </span>
              <button
                type="button"
                className="btn-secondary btn-secondary--compact"
                onClick={onClose}
              >
                RETURN TO FLIGHT DECK
              </button>
            </div>
          </div>
        )}

        {/* ABOUT VIEW */}
        {activeSection === 'about' && (
          <div className="section-body">
            <div className="section-intro">
              <h2 id="overlay-heading" className="section-title">
                About ORBIT
              </h2>
              <p className="section-lead">
                <strong>ORBIT — Beyond the Known</strong> is an immersive cosmic
                exploration interface crafted to make navigating worlds, stars,
                galaxies, and relativistic horizons feel like stepping onto an
                orbital observatory bridge.
              </p>
            </div>

            <div className="about-pillars">
              <div className="about-pillar">
                <h3>Interactive 3D Solar System</h3>
                <p>
                  Explore the Sun and all eight planets in real-time 3D with
                  procedural textures, smooth focus transitions, and orbit tracking.
                </p>
              </div>
              <div className="about-pillar">
                <h3>Discovery Archive</h3>
                <p>
                  Record discoveries across the solar system, track completion
                  progress, and revisit charted worlds directly in 3D.
                </p>
              </div>
              <div className="about-pillar">
                <h3>Earned Achievements</h3>
                <p>
                  Unlock exploration milestones automatically as you survey rocky
                  worlds, gas giants, ice giants, and the central star.
                </p>
              </div>
            </div>

            <div className="section-footer-bar section-footer-bar--about">
              <span className="section-footer-note section-footer-note--meta">
                <span>PROJECT ORBIT</span>
                <span className="section-footer-dot" aria-hidden="true">
                  ·
                </span>
                <span>MILESTONE 03 DISCOVERY ARCHIVE</span>
              </span>
              <button
                type="button"
                className="btn-secondary btn-secondary--compact"
                onClick={onClose}
              >
                RETURN TO EXPLORATION
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
