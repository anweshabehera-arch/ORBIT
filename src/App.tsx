import {
  type ComponentType,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AlertTriangle, ArrowLeft, Loader2, RotateCcw } from 'lucide-react';
import { StarfieldCanvas } from './components/StarfieldCanvas';
import { CelestialPlanet } from './components/CelestialPlanet';
import { Navbar } from './components/Navbar';
import { ExplorationHud } from './components/ExplorationHud';
import { HeroOverlay } from './components/HeroOverlay';
import { SectionOverlay } from './components/SectionOverlay';
import { SpaceCursor } from './components/SpaceCursor';
import { DiscoveryToast } from './components/DiscoveryToast';
import { SolarSystemErrorBoundary } from './components/SolarSystemErrorBoundary';
import { useDiscoverySystem } from './hooks/useDiscoverySystem';
import type {
  FocusBodyRequest,
  SolarSystemViewProps,
} from './components/SolarSystemView';
import type { ExplorationMode, NavSection, ParallaxOffset } from './types/orbit';
import type { CelestialBodyId } from './types/solarSystem';

type SolarSystemModule = typeof import('./components/SolarSystemView');

let cachedSolarModulePromise: Promise<SolarSystemModule> | null = null;

function loadSolarSystemModule(): Promise<SolarSystemModule> {
  if (!cachedSolarModulePromise) {
    cachedSolarModulePromise = import('./components/SolarSystemView').catch(
      (err) => {
        cachedSolarModulePromise = null;
        throw err;
      }
    );
  }
  return cachedSolarModulePromise;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(
        new Error(
          'Loading the 3D Solar System took too long. Please check your connection and retry.'
        )
      );
    }, timeoutMs);

    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('explore');
  const [explorationMode, setExplorationMode] =
    useState<ExplorationMode>('standby');
  const [parallax, setParallax] = useState<ParallaxOffset>({ x: 0, y: 0 });
  const [discoverAccent, setDiscoverAccent] = useState<string | null>(null);
  const [focusBodyRequest, setFocusBodyRequest] =
    useState<FocusBodyRequest | null>(null);
  const [SolarSystemComponent, setSolarSystemComponent] =
    useState<ComponentType<SolarSystemViewProps> | null>(null);
  const [solarLoadError, setSolarLoadError] = useState<string | null>(null);
  const [solarRetryKey, setSolarRetryKey] = useState<number>(0);

  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const {
    discoveries,
    achievements,
    progress,
    unlockedAchievementsCount,
    totalAchievementsCount,
    toast,
    dismissToast,
    discoverBody,
    resetProgress,
  } = useDiscoverySystem();

  const warpTimerRef = useRef<number | null>(null);
  const loadAttemptRef = useRef<number>(0);

  // Track prefers-reduced-motion dynamically
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotionPreference = () => setReducedMotion(mediaQuery.matches);
    updateMotionPreference();
    mediaQuery.addEventListener('change', updateMotionPreference);
    return () => mediaQuery.removeEventListener('change', updateMotionPreference);
  }, []);

  // Subtle pointer-driven parallax across the viewport
  useEffect(() => {
    if (reducedMotion) {
      setParallax({ x: 0, y: 0 });
      return;
    }

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      targetX = (event.clientX / window.innerWidth - 0.5) * 2;
      targetY = (event.clientY / window.innerHeight - 0.5) * 2;
      if (!rafId) {
        rafId = window.requestAnimationFrame(() => {
          setParallax({ x: targetX, y: targetY });
          rafId = 0;
        });
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  // Clean up pending warp timer and invalidate in-flight loads on unmount
  useEffect(() => {
    return () => {
      loadAttemptRef.current += 1;
      if (warpTimerRef.current !== null) {
        window.clearTimeout(warpTimerRef.current);
      }
    };
  }, []);

  const enterSolarSystem = useCallback(
    async (warpDelayMs: number) => {
      const attemptId = ++loadAttemptRef.current;
      setSolarLoadError(null);
      setActiveSection('explore');
      setExplorationMode('warping');

      const warpDelay = new Promise<void>((resolve) => {
        if (warpTimerRef.current !== null) {
          window.clearTimeout(warpTimerRef.current);
        }
        warpTimerRef.current = window.setTimeout(() => {
          warpTimerRef.current = null;
          resolve();
        }, warpDelayMs);
      });

      const modulePromise = withTimeout(loadSolarSystemModule(), 12000);

      try {
        const [mod] = await Promise.all([modulePromise, warpDelay]);
        if (loadAttemptRef.current !== attemptId) return;
        setSolarSystemComponent(() => mod.SolarSystemView);
        setExplorationMode('engaged');
      } catch (err) {
        if (loadAttemptRef.current !== attemptId) return;
        if (warpTimerRef.current !== null) {
          window.clearTimeout(warpTimerRef.current);
          warpTimerRef.current = null;
        }
        cachedSolarModulePromise = null;
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to initialize the 3D Solar System.';
        setSolarLoadError(message);
        setExplorationMode('engaged');
      }
    },
    []
  );

  const handleBeginExploration = useCallback(() => {
    if (explorationMode === 'warping') return;
    if (explorationMode === 'engaged' && !solarLoadError) {
      setActiveSection('explore');
      return;
    }
    void enterSolarSystem(reducedMotion ? 240 : 1050);
  }, [enterSolarSystem, explorationMode, reducedMotion, solarLoadError]);

  const handleReturnToOrbit = useCallback(() => {
    loadAttemptRef.current += 1;
    if (warpTimerRef.current !== null) {
      window.clearTimeout(warpTimerRef.current);
      warpTimerRef.current = null;
    }
    setSolarLoadError(null);
    setExplorationMode('standby');
    setFocusBodyRequest(null);
  }, []);

  const handleRetrySolarSystem = useCallback(() => {
    setSolarRetryKey((prev) => prev + 1);
    void enterSolarSystem(reducedMotion ? 150 : 400);
  }, [enterSolarSystem, reducedMotion]);

  const handleSelectSection = useCallback((section: NavSection) => {
    setActiveSection(section);
    if (section !== 'discover') {
      setDiscoverAccent(null);
    }
  }, []);

  const handleCloseOverlay = useCallback(() => {
    setActiveSection('explore');
    setDiscoverAccent(null);
  }, []);

  const handleFocusDiscoveredBody = useCallback(
    (bodyId: CelestialBodyId) => {
      setActiveSection('explore');
      setDiscoverAccent(null);
      setFocusBodyRequest((prev) => ({
        id: bodyId,
        seq: (prev?.seq ?? 0) + 1,
      }));

      if (explorationMode !== 'engaged' || !SolarSystemComponent) {
        void enterSolarSystem(reducedMotion ? 150 : 350);
      }
    },
    [SolarSystemComponent, enterSolarSystem, explorationMode, reducedMotion]
  );

  const isSolarSystemActive = explorationMode === 'engaged';

  return (
    <div
      className={`orbit-shell ${
        isSolarSystemActive ? 'orbit-shell--solar' : ''
      }`}
    >
      {/* Deep Space Canvas Background */}
      <StarfieldCanvas
        explorationMode={explorationMode}
        parallax={parallax}
        discoverAccent={discoverAccent}
      />

      {/* Ambient Atmospheric Vignette */}
      <div className="orbit-vignette" aria-hidden="true" />

      {/* Milestone 1 Central Planet (Standby & Warp Transition) */}
      {!isSolarSystemActive && (
        <CelestialPlanet
          explorationMode={explorationMode}
          parallax={parallax}
          isOverlayOpen={activeSection !== 'explore'}
        />
      )}

      {/* Top Navigation */}
      <Navbar
        activeSection={activeSection}
        explorationMode={explorationMode}
        discoveredCount={progress.discoveredCount}
        totalCount={progress.totalCount}
        unlockedAchievementsCount={unlockedAchievementsCount}
        totalAchievementsCount={totalAchievementsCount}
        onSelectSection={handleSelectSection}
      />

      {/* Milestone 1 Spacecraft HUD (Standby & Warp) */}
      {!isSolarSystemActive && (
        <ExplorationHud
          explorationMode={explorationMode}
          parallax={parallax}
          explorationProgress={progress.percentage}
          discoveredCount={progress.discoveredCount}
          totalBodies={progress.totalCount}
        />
      )}

      {/* Main Content Stage */}
      {!isSolarSystemActive ? (
        <main className="orbit-main">
          <HeroOverlay
            explorationMode={explorationMode}
            parallax={parallax}
            onBeginExploration={handleBeginExploration}
            onReturnToOrbit={handleReturnToOrbit}
            onDiscoverUniverse={() => handleSelectSection('discover')}
          />
        </main>
      ) : (
        <main className="orbit-solar-main">
          {solarLoadError ? (
            <div className="solar-status-fallback" role="alert">
              <div className="solar-fallback-card">
                <div className="solar-fallback-icon is-error" aria-hidden="true">
                  <AlertTriangle size={22} />
                </div>
                <h2 className="solar-fallback-title">
                  Unable to Launch 3D Solar System
                </h2>
                <p className="solar-fallback-desc">{solarLoadError}</p>
                <div className="solar-fallback-actions">
                  <button
                    type="button"
                    className="btn-primary btn-primary--compact"
                    onClick={handleRetrySolarSystem}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>RETRY EXPLORATION</span>
                  </button>
                  <button
                    type="button"
                    className="btn-secondary btn-secondary--compact"
                    onClick={handleReturnToOrbit}
                  >
                    <ArrowLeft size={15} aria-hidden="true" />
                    <span>RETURN TO LANDING</span>
                  </button>
                </div>
              </div>
            </div>
          ) : SolarSystemComponent ? (
            <SolarSystemErrorBoundary
              onRetry={handleRetrySolarSystem}
              onReturnToLanding={handleReturnToOrbit}
            >
              <SolarSystemComponent
                key={solarRetryKey}
                reducedMotion={reducedMotion}
                isModalOpen={activeSection !== 'explore'}
                discoveries={discoveries}
                discoveredCount={progress.discoveredCount}
                totalCount={progress.totalCount}
                formattedPercentage={progress.formattedPercentage}
                unlockedAchievementsCount={unlockedAchievementsCount}
                totalAchievementsCount={totalAchievementsCount}
                focusBodyRequest={focusBodyRequest}
                onDiscoverBody={discoverBody}
                onOpenDiscoveryLog={() => handleSelectSection('log')}
                onOpenAchievements={() => handleSelectSection('achievements')}
                onExitToLanding={handleReturnToOrbit}
              />
            </SolarSystemErrorBoundary>
          ) : (
            <div className="solar-status-fallback" role="status">
              <div className="solar-fallback-card">
                <div className="solar-fallback-icon" aria-hidden="true">
                  <Loader2 size={22} className="solar-spinner" />
                </div>
                <h2 className="solar-fallback-title">
                  Initializing Solar System
                </h2>
                <p className="solar-fallback-desc">
                  Preparing 3D orbital mechanics and planetary surfaces...
                </p>
                <div className="solar-fallback-actions">
                  <button
                    type="button"
                    className="btn-secondary btn-secondary--compact"
                    onClick={handleReturnToOrbit}
                  >
                    <ArrowLeft size={15} aria-hidden="true" />
                    <span>RETURN TO LANDING</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      )}

      {/* Functional Section Overlays (Discover / Log / Achievements / Missions / About) */}
      <SectionOverlay
        activeSection={activeSection}
        explorationMode={explorationMode}
        discoveries={discoveries}
        achievements={achievements}
        discoveredCount={progress.discoveredCount}
        totalCount={progress.totalCount}
        percentage={progress.percentage}
        formattedPercentage={progress.formattedPercentage}
        unlockedAchievementsCount={unlockedAchievementsCount}
        totalAchievementsCount={totalAchievementsCount}
        onClose={handleCloseOverlay}
        onBeginExploration={handleBeginExploration}
        onFocusDiscoveredBody={handleFocusDiscoveredBody}
        onResetProgress={resetProgress}
        onHoverDomainAccent={setDiscoverAccent}
      />

      {/* Discovery & Achievement Toast Notification */}
      <DiscoveryToast toast={toast} onDismiss={dismissToast} />

      {/* Custom Desktop Space Cursor */}
      <SpaceCursor />
    </div>
  );
}
