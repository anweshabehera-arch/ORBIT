import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AlertTriangle, ArrowLeft, RotateCcw } from 'lucide-react';
import { ALL_CELESTIAL_BODIES } from '../data/solarSystemData';
import type { DiscoveryRecord } from '../types/discovery';
import type { CelestialBodyId, HoveredBodyInfo } from '../types/solarSystem';
import { PlanetInfoPanel } from './PlanetInfoPanel';
import { SolarSystemCanvas, type CameraCommand } from './SolarSystemCanvas';
import { SolarSystemControls } from './SolarSystemControls';

export interface FocusBodyRequest {
  id: CelestialBodyId;
  seq: number;
}

export interface SolarSystemViewProps {
  reducedMotion: boolean;
  isModalOpen: boolean;
  discoveries: Partial<Record<CelestialBodyId, DiscoveryRecord>>;
  discoveredCount: number;
  totalCount: number;
  formattedPercentage: string;
  unlockedAchievementsCount: number;
  totalAchievementsCount: number;
  focusBodyRequest: FocusBodyRequest | null;
  onDiscoverBody: (id: CelestialBodyId) => void;
  onOpenDiscoveryLog: () => void;
  onOpenAchievements: () => void;
  onExitToLanding: () => void;
  onSelectionChange?: (bodyName: string | null) => void;
}

export function SolarSystemView({
  reducedMotion,
  isModalOpen,
  discoveries,
  discoveredCount,
  totalCount,
  formattedPercentage,
  unlockedAchievementsCount,
  totalAchievementsCount,
  focusBodyRequest,
  onDiscoverBody,
  onOpenDiscoveryLog,
  onOpenAchievements,
  onExitToLanding,
  onSelectionChange,
}: SolarSystemViewProps) {
  const [selectedBodyId, setSelectedBodyId] = useState<CelestialBodyId | null>(
    () => focusBodyRequest?.id ?? null
  );
  const [hoveredBody, setHoveredBody] = useState<HoveredBodyInfo | null>(null);
  const [isPaused, setIsPaused] = useState<boolean>(reducedMotion);
  const [cameraCommand, setCameraCommand] = useState<CameraCommand | null>(
    null
  );
  const [canvasError, setCanvasError] = useState<string | null>(null);
  const [canvasKey, setCanvasKey] = useState<number>(0);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const lastTooltipPosRef = useRef<{ x: number; y: number }>({
    x: -9999,
    y: -9999,
  });

  useEffect(() => {
    setIsPaused(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    if (focusBodyRequest) {
      setSelectedBodyId(focusBodyRequest.id);
    }
  }, [focusBodyRequest]);

  const selectedBody = useMemo(
    () => ALL_CELESTIAL_BODIES.find((b) => b.id === selectedBodyId) ?? null,
    [selectedBodyId]
  );

  useEffect(() => {
    onSelectionChange?.(selectedBody ? selectedBody.name : null);
  }, [selectedBody, onSelectionChange]);

  // Allow Escape key to return to overview when no top-level modal is open
  useEffect(() => {
    if (!selectedBodyId || isModalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedBodyId(null);
        setCameraCommand((prev) => ({
          type: 'overview',
          seq: (prev?.seq ?? 0) + 1,
        }));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedBodyId, isModalOpen]);

  const issueCameraCommand = useCallback((type: CameraCommand['type']) => {
    setCameraCommand((prev) => ({
      type,
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  const handleSelectBody = useCallback((id: CelestialBodyId) => {
    setSelectedBodyId(id);
  }, []);

  const handleReturnToOverview = useCallback(() => {
    setSelectedBodyId(null);
    issueCameraCommand('overview');
  }, [issueCameraCommand]);

  const handleResetView = useCallback(() => {
    setSelectedBodyId(null);
    issueCameraCommand('reset');
  }, [issueCameraCommand]);

  const handleHoverPositionUpdate = useCallback((x: number, y: number) => {
    lastTooltipPosRef.current = { x, y };
    if (tooltipRef.current) {
      tooltipRef.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
  }, []);

  // Ensure initial mount of tooltip paints immediately at its projected coordinates
  useLayoutEffect(() => {
    if (hoveredBody && tooltipRef.current) {
      const { x, y } = lastTooltipPosRef.current;
      tooltipRef.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
  }, [hoveredBody]);

  const handleRetryCanvas = useCallback(() => {
    setCanvasError(null);
    setCanvasKey((prev) => prev + 1);
  }, []);

  return (
    <section
      className="solar-system-stage"
      aria-label="Interactive 3D Solar System"
    >
      {canvasError ? (
        <div className="solar-status-fallback" role="alert">
          <div className="solar-fallback-card">
            <div className="solar-fallback-icon is-error" aria-hidden="true">
              <AlertTriangle size={22} />
            </div>
            <h2 className="solar-fallback-title">
              3D Graphics Initialization Failed
            </h2>
            <p className="solar-fallback-desc">{canvasError}</p>
            <div className="solar-fallback-actions">
              <button
                type="button"
                className="btn-primary btn-primary--compact"
                onClick={handleRetryCanvas}
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>RETRY 3D VIEW</span>
              </button>
              <button
                type="button"
                className="btn-secondary btn-secondary--compact"
                onClick={onExitToLanding}
              >
                <ArrowLeft size={15} aria-hidden="true" />
                <span>RETURN TO LANDING</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <SolarSystemCanvas
          key={canvasKey}
          selectedBodyId={selectedBodyId}
          isPaused={isPaused}
          reducedMotion={reducedMotion}
          cameraCommand={cameraCommand}
          onSelectBody={handleSelectBody}
          onReturnToOverview={handleReturnToOverview}
          onHoverBodyChange={setHoveredBody}
          onHoverPositionUpdate={handleHoverPositionUpdate}
          onInitError={setCanvasError}
        />
      )}

      {/* Floating Hover Identification Reticle */}
      {hoveredBody && (
        <div
          ref={tooltipRef}
          className={`planet-hover-tooltip ${
            hoveredBody.isStar ? 'planet-hover-tooltip--star' : ''
          }`}
          aria-hidden="true"
        >
          <span className="planet-hover-name">
            {hoveredBody.id === 'moon'
              ? `${hoveredBody.name} — ${hoveredBody.type}`
              : hoveredBody.name}
          </span>
          {hoveredBody.id !== 'moon' && (
            <span className="planet-hover-type">{hoveredBody.type}</span>
          )}
        </div>
      )}

      {/* Navigation, Quick Selector & Camera Controls */}
      <SolarSystemControls
        selectedBodyId={selectedBodyId}
        isPaused={isPaused}
        discoveries={discoveries}
        discoveredCount={discoveredCount}
        totalCount={totalCount}
        formattedPercentage={formattedPercentage}
        unlockedAchievementsCount={unlockedAchievementsCount}
        totalAchievementsCount={totalAchievementsCount}
        onSelectBody={handleSelectBody}
        onTogglePause={() => setIsPaused((prev) => !prev)}
        onZoomIn={() => issueCameraCommand('zoomIn')}
        onZoomOut={() => issueCameraCommand('zoomOut')}
        onResetView={handleResetView}
        onReturnToOverview={handleReturnToOverview}
        onExitToLanding={onExitToLanding}
        onOpenDiscoveryLog={onOpenDiscoveryLog}
        onOpenAchievements={onOpenAchievements}
      />

      {/* Selected Celestial Body Information Panel */}
      <PlanetInfoPanel
        body={selectedBody}
        discoveryRecord={
          selectedBody ? discoveries[selectedBody.id] : undefined
        }
        onDiscoverBody={onDiscoverBody}
        onClose={handleReturnToOverview}
        onReturnToOverview={handleReturnToOverview}
      />
    </section>
  );
}
