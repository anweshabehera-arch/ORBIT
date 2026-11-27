import { useEffect, useRef, useState } from 'react';
import { BookOpen, Menu, Trophy, X } from 'lucide-react';
import type { ExplorationMode, NavSection } from '../types/orbit';

interface NavbarProps {
  activeSection: NavSection;
  explorationMode: ExplorationMode;
  discoveredCount: number;
  totalCount: number;
  unlockedAchievementsCount: number;
  totalAchievementsCount: number;
  onSelectSection: (section: NavSection) => void;
}

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: 'explore', label: 'Explore' },
  { id: 'discover', label: 'Discover' },
  { id: 'missions', label: 'Missions' },
  { id: 'about', label: 'About' },
];

export function Navbar({
  activeSection,
  explorationMode,
  discoveredCount,
  totalCount,
  unlockedAchievementsCount,
  totalAchievementsCount,
  onSelectSection,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [mobileMenuOpen]);

  const handleNavClick = (section: NavSection) => {
    onSelectSection(section);
    setMobileMenuOpen(false);
  };

  return (
    <header ref={headerRef} className="orbit-nav-wrapper">
      <nav className="orbit-nav" aria-label="Primary Navigation">
        {/* ORBIT Logo */}
        <button
          type="button"
          className="orbit-brand"
          onClick={() => handleNavClick('explore')}
          aria-label="ORBIT — Return to Exploration View"
        >
          <span className="orbit-brand-emblem" aria-hidden="true">
            <svg viewBox="0 0 36 36" fill="none" className="orbit-logo-svg">
              <circle
                cx="18"
                cy="18"
                r="7.5"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <ellipse
                cx="18"
                cy="18"
                rx="15"
                ry="5.5"
                transform="rotate(-26 18 18)"
                stroke="url(#orbitBrandGrad)"
                strokeWidth="1.4"
              />
              <circle cx="29" cy="12.5" r="1.8" fill="#5eead4" />
              <defs>
                <linearGradient
                  id="orbitBrandGrad"
                  x1="3"
                  y1="18"
                  x2="33"
                  y2="18"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#38bdf8" />
                  <stop offset="0.55" stopColor="#a78bfa" />
                  <stop offset="1" stopColor="#f5b971" />
                </linearGradient>
              </defs>
            </svg>
          </span>
          <span className="orbit-brand-text">
            <span className="orbit-brand-name">ORBIT</span>
            <span className="orbit-brand-sub">BEYOND THE KNOWN</span>
          </span>
        </button>

        {/* Desktop Links */}
        <ul className="orbit-nav-links" role="list">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={`orbit-nav-link ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span>{item.label}</span>
                  <span className="orbit-nav-indicator" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>

        {/* Discovery Log, Achievements & Live System Status */}
        <div className="orbit-nav-actions">
          <button
            type="button"
            className={`orbit-nav-pill-btn ${
              activeSection === 'log' ? 'is-active' : ''
            }`}
            onClick={() => handleNavClick('log')}
            aria-label={`Discovery Log (${discoveredCount} of ${totalCount} bodies discovered)`}
          >
            <BookOpen size={14} aria-hidden="true" />
            <span>Log</span>
            <span className="orbit-nav-count">
              {discoveredCount}/{totalCount}
            </span>
          </button>

          <button
            type="button"
            className={`orbit-nav-pill-btn ${
              activeSection === 'achievements' ? 'is-active' : ''
            }`}
            onClick={() => handleNavClick('achievements')}
            aria-label={`Achievements (${unlockedAchievementsCount} of ${totalAchievementsCount} unlocked)`}
          >
            <Trophy size={14} aria-hidden="true" />
            <span className="orbit-nav-count">
              {unlockedAchievementsCount}/{totalAchievementsCount}
            </span>
          </button>

          <div className="orbit-nav-status">
            <span
              className={`status-dot status-dot--${explorationMode}`}
              aria-hidden="true"
            />
            <span className="orbit-nav-status-label">
              {explorationMode === 'warping'
                ? 'WARP VECTOR'
                : explorationMode === 'engaged'
                  ? 'DEEP SCAN'
                  : 'SYS NOMINAL'}
            </span>
          </div>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          className="orbit-nav-toggle"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="orbit-mobile-drawer" role="dialog" aria-label="Mobile Navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`orbit-mobile-link ${isActive ? 'is-active' : ''}`}
                onClick={() => handleNavClick(item.id)}
              >
                <span>{item.label}</span>
                <span className="orbit-mobile-tag">
                  {isActive ? 'ACTIVE' : 'OPEN'}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            className={`orbit-mobile-link ${
              activeSection === 'log' ? 'is-active' : ''
            }`}
            onClick={() => handleNavClick('log')}
          >
            <span>Discovery Log</span>
            <span className="orbit-mobile-tag">
              {discoveredCount}/{totalCount}
            </span>
          </button>
          <button
            type="button"
            className={`orbit-mobile-link ${
              activeSection === 'achievements' ? 'is-active' : ''
            }`}
            onClick={() => handleNavClick('achievements')}
          >
            <span>Achievements</span>
            <span className="orbit-mobile-tag">
              {unlockedAchievementsCount}/{totalAchievementsCount}
            </span>
          </button>
        </div>
      )}
    </header>
  );
}
