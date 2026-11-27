import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ALL_CELESTIAL_BODIES } from '../data/solarSystemData';
import {
  createPlanetTexture,
  createRingTexture,
  createSunGlowTexture,
} from '../three/proceduralTextures';
import type {
  CelestialBodyData,
  CelestialBodyId,
  HoveredBodyInfo,
} from '../types/solarSystem';

export interface CameraCommand {
  type: 'zoomIn' | 'zoomOut' | 'reset' | 'overview';
  seq: number;
}

interface SolarSystemCanvasProps {
  selectedBodyId: CelestialBodyId | null;
  isPaused: boolean;
  reducedMotion: boolean;
  cameraCommand: CameraCommand | null;
  onSelectBody: (id: CelestialBodyId) => void;
  onReturnToOverview: () => void;
  onHoverBodyChange: (hovered: HoveredBodyInfo | null) => void;
  onHoverPositionUpdate: (x: number, y: number) => void;
  onInitError?: (message: string) => void;
}

interface BodyRuntime {
  data: CelestialBodyData;
  orbitPivot: THREE.Group;
  tiltGroup: THREE.Group;
  mesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
  highlightMat: THREE.ShaderMaterial | null;
  coronaSprites: THREE.Sprite[];
  orbitLine: THREE.LineLoop | null;
  orbitAngle: number;
}

const OVERVIEW_POS = new THREE.Vector3(0, 30, 68);
const OVERVIEW_TARGET = new THREE.Vector3(0, 0, 0);

function createAtmosphereMaterial(hexColor: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(hexColor) },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float intensity = pow(0.66 - dot(vNormal, vViewDir), 2.8);
        gl_FragColor = vec4(uColor, clamp(intensity, 0.0, 0.72));
      }
    `,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
}

function createRadialRingGeometry(
  innerRadius: number,
  outerRadius: number,
  segments = 96
): THREE.RingGeometry {
  const geom = new THREE.RingGeometry(innerRadius, outerRadius, segments);
  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;
  const v3 = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i);
    const radius = v3.length();
    const u = (radius - innerRadius) / (outerRadius - innerRadius);
    uv.setXY(i, u, 0.5);
  }
  uv.needsUpdate = true;
  return geom;
}

function createHighlightShellMaterial(hexColor: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(hexColor) },
      uIntensity: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float rim = pow(clamp(0.72 - dot(vNormal, vViewDir), 0.0, 1.0), 2.4);
        gl_FragColor = vec4(uColor, rim * uIntensity);
      }
    `,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
}

function getBodyMinDistance(body: CelestialBodyData): number {
  if (body.isStar) {
    return body.sceneRadius * 1.78;
  }
  if (body.isSatellite) {
    return Math.max(0.95, body.sceneRadius * 2.8);
  }
  if (body.hasRings && body.ringOuterRatio) {
    return Math.max(2.6, body.sceneRadius * body.ringOuterRatio * 1.15);
  }
  return Math.max(1.9, body.sceneRadius * 1.95);
}

function getBodyFocusDistance(body: CelestialBodyData, zoomMultiplier = 1): number {
  const baseDist = body.isStar
    ? 15.5
    : body.isSatellite
      ? Math.max(1.85, body.sceneRadius * 6.4)
      : body.hasRings
        ? Math.max(5.8, body.sceneRadius * 4.4)
        : Math.max(3.6, body.sceneRadius * 4.2);

  return Math.max(getBodyMinDistance(body) * 1.06, baseDist * zoomMultiplier);
}

export function SolarSystemCanvas({
  selectedBodyId,
  isPaused,
  reducedMotion,
  cameraCommand,
  onSelectBody,
  onReturnToOverview,
  onHoverBodyChange,
  onHoverPositionUpdate,
  onInitError,
}: SolarSystemCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedRef = useRef<CelestialBodyId | null>(selectedBodyId);
  const pausedRef = useRef<boolean>(isPaused);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const onSelectRef = useRef(onSelectBody);
  const onReturnToOverviewRef = useRef(onReturnToOverview);
  const onHoverChangeRef = useRef(onHoverBodyChange);
  const onHoverPositionRef = useRef(onHoverPositionUpdate);
  const onInitErrorRef = useRef(onInitError);

  const transitionGoalRef = useRef<{
    active: boolean;
    mode: 'overview' | 'focus';
    bodyId: CelestialBodyId | null;
    zoomMultiplier: number;
  }>({
    active: false,
    mode: 'overview',
    bodyId: null,
    zoomMultiplier: 1,
  });

  const zoomTargetDeltaRef = useRef<number | null>(null);

  useEffect(() => {
    const prevSelected = selectedRef.current;
    selectedRef.current = selectedBodyId;

    if (selectedBodyId) {
      // If switching to a new body, start standard focus transition
      if (prevSelected !== selectedBodyId) {
        transitionGoalRef.current = {
          active: true,
          mode: 'focus',
          bodyId: selectedBodyId,
          zoomMultiplier: 1,
        };
      }
    }
  }, [selectedBodyId]);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    onSelectRef.current = onSelectBody;
  }, [onSelectBody]);

  useEffect(() => {
    onReturnToOverviewRef.current = onReturnToOverview;
  }, [onReturnToOverview]);

  useEffect(() => {
    onHoverChangeRef.current = onHoverBodyChange;
  }, [onHoverBodyChange]);

  useEffect(() => {
    onHoverPositionRef.current = onHoverPositionUpdate;
  }, [onHoverPositionUpdate]);

  useEffect(() => {
    onInitErrorRef.current = onInitError;
  }, [onInitError]);

  useEffect(() => {
    if (!cameraCommand) return;
    if (cameraCommand.type === 'overview' || cameraCommand.type === 'reset') {
      transitionGoalRef.current = {
        active: true,
        mode: 'overview',
        bodyId: null,
        zoomMultiplier: 1,
      };
      zoomTargetDeltaRef.current = null;
    } else if (cameraCommand.type === 'zoomIn') {
      zoomTargetDeltaRef.current = 0.72;
    } else if (cameraCommand.type === 'zoomOut') {
      zoomTargetDeltaRef.current = 1.38;
    }
  }, [cameraCommand]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const disposables: { dispose: () => void }[] = [];
    let renderer: THREE.WebGLRenderer | null = null;
    let controls: OrbitControls | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let rafId = 0;

    let handleResize: (() => void) | null = null;
    let handleControlStart: (() => void) | null = null;
    let handlePointerMove: ((e: PointerEvent) => void) | null = null;
    let handlePointerLeave: (() => void) | null = null;
    let handlePointerDown: ((e: PointerEvent) => void) | null = null;
    let handlePointerUp: ((e: PointerEvent) => void) | null = null;
    let handlePointerCancel: (() => void) | null = null;
    let handleContextLost: ((e: Event) => void) | null = null;

    try {
      const scene = new THREE.Scene();

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 500);
      camera.position.copy(OVERVIEW_POS);

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      container.appendChild(renderer.domElement);

      handleContextLost = (event: Event) => {
        event.preventDefault();
        window.cancelAnimationFrame(rafId);
        onInitErrorRef.current?.(
          'WebGL graphics context was lost. Please retry to reinitialize the 3D scene.'
        );
      };
      renderer.domElement.addEventListener(
        'webglcontextlost',
        handleContextLost
      );

      controls = new OrbitControls(camera, renderer.domElement);
      const activeRenderer = renderer;
      const activeControls = controls;

      activeControls.enableDamping = true;
      activeControls.dampingFactor = 0.065;
      activeControls.rotateSpeed = 0.78;
      activeControls.zoomSpeed = 0.85;
      activeControls.panSpeed = 0.75;
      activeControls.enablePan = true;
      activeControls.minDistance = 6.5;
      activeControls.maxDistance = 120;
      activeControls.maxPolarAngle = Math.PI - 0.12;
      activeControls.minPolarAngle = 0.12;
      activeControls.touches = {
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      };
      activeControls.target.copy(OVERVIEW_TARGET);

      handleControlStart = () => {
        // User manual drag/wheel immediately takes precedence over auto-fly
        transitionGoalRef.current.active = false;
      };
      activeControls.addEventListener('start', handleControlStart);

    // Track last hover state to avoid redundant React re-renders
    let lastReportedHoverId: CelestialBodyId | null = null;
    let lastTooltipX = -9999;
    let lastTooltipY = -9999;

    // Lighting
    const ambientLight = new THREE.AmbientLight('#475c8c', 0.78);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight('#93c5fd', '#080e21', 0.45);
    scene.add(hemiLight);

    const sunLight = new THREE.PointLight('#fff4de', 3.4, 240, 0.25);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);

    // Subtle 3D deep-field dust stars for spatial depth while orbiting
    const starCount = 520;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 95 + Math.random() * 140;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeom = new THREE.BufferGeometry();
    starGeom.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: '#cfe2ff',
      size: 0.42,
      transparent: true,
      opacity: 0.52,
      sizeAttenuation: true,
      depthWrite: false,
    });
    const bgStars = new THREE.Points(starGeom, starMat);
    scene.add(bgStars);
    disposables.push(starGeom, starMat);

    // Shared sphere geometries
    const planetSphereGeom = new THREE.SphereGeometry(1, 48, 36);
    const atmosphereSphereGeom = new THREE.SphereGeometry(1.06, 40, 32);
    const highlightSphereGeom = new THREE.SphereGeometry(1.13, 40, 32);
    const hitSphereGeom = new THREE.SphereGeometry(1, 16, 12);
    disposables.push(
      planetSphereGeom,
      atmosphereSphereGeom,
      highlightSphereGeom,
      hitSphereGeom
    );

    const hitMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    disposables.push(hitMaterial);

    const sunGlowTexture = createSunGlowTexture();
    disposables.push(sunGlowTexture);

    const bodyRuntimes = new Map<CelestialBodyId, BodyRuntime>();
    const visualMeshes: THREE.Mesh[] = [];
    const hitMeshes: THREE.Mesh[] = [];

    for (const body of ALL_CELESTIAL_BODIES) {
      const parentRuntime = body.parentId
        ? bodyRuntimes.get(body.parentId)
        : undefined;

      let orbitParent: THREE.Object3D = scene;
      if (parentRuntime) {
        if (body.orbitTiltDeg) {
          const orbitPlaneGroup = new THREE.Group();
          orbitPlaneGroup.rotation.z = THREE.MathUtils.degToRad(body.orbitTiltDeg);
          parentRuntime.orbitPivot.add(orbitPlaneGroup);
          orbitParent = orbitPlaneGroup;
        } else {
          orbitParent = parentRuntime.orbitPivot;
        }
      }

      const orbitPivot = new THREE.Group();
      orbitParent.add(orbitPivot);

      const tiltGroup = new THREE.Group();
      tiltGroup.rotation.z = THREE.MathUtils.degToRad(body.axialTiltDeg);
      orbitPivot.add(tiltGroup);

      const texture = createPlanetTexture(body.id);
      disposables.push(texture);

      let material: THREE.Material;
      if (body.isStar) {
        material = new THREE.MeshBasicMaterial({ map: texture });
      } else {
        material = new THREE.MeshStandardMaterial({
          map: texture,
          roughness: body.id === 'earth' ? 0.62 : body.isSatellite ? 0.92 : 0.82,
          metalness: 0.04,
          emissive: new THREE.Color(body.accentColor),
          emissiveIntensity: 0,
        });
      }
      disposables.push(material);

      const mesh = new THREE.Mesh(planetSphereGeom, material);
      mesh.scale.setScalar(body.sceneRadius);
      mesh.userData.bodyId = body.id;
      tiltGroup.add(mesh);
      visualMeshes.push(mesh);

      // Sun corona sprites
      const coronaSprites: THREE.Sprite[] = [];
      if (body.isStar) {
        const innerCoronaMat = new THREE.SpriteMaterial({
          map: sunGlowTexture,
          color: '#fde68a',
          transparent: true,
          opacity: 0.82,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const innerCorona = new THREE.Sprite(innerCoronaMat);
        innerCorona.scale.setScalar(body.sceneRadius * 3.4);
        tiltGroup.add(innerCorona);

        const outerCoronaMat = new THREE.SpriteMaterial({
          map: sunGlowTexture,
          color: '#fb923c',
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const outerCorona = new THREE.Sprite(outerCoronaMat);
        outerCorona.scale.setScalar(body.sceneRadius * 5.6);
        tiltGroup.add(outerCorona);

        coronaSprites.push(innerCorona, outerCorona);
        disposables.push(innerCoronaMat, outerCoronaMat);
      }

      // Subtle atmospheric rim glow
      if (body.atmosphereColor && !body.isStar) {
        const atmoMat = createAtmosphereMaterial(body.atmosphereColor);
        const atmoMesh = new THREE.Mesh(atmosphereSphereGeom, atmoMat);
        atmoMesh.scale.setScalar(body.sceneRadius);
        tiltGroup.add(atmoMesh);
        disposables.push(atmoMat);
      }

      // Planetary rings (Saturn & Uranus)
      if (body.hasRings && body.ringInnerRatio && body.ringOuterRatio) {
        const ringGeom = createRadialRingGeometry(
          body.sceneRadius * body.ringInnerRatio,
          body.sceneRadius * body.ringOuterRatio,
          104
        );
        const ringTexture = createRingTexture(
          body.id === 'saturn' ? 'saturn' : 'uranus'
        );
        const ringMat = new THREE.MeshStandardMaterial({
          map: ringTexture,
          side: THREE.DoubleSide,
          transparent: true,
          roughness: 0.85,
          metalness: 0.02,
          depthWrite: false,
        });
        const ringMesh = new THREE.Mesh(ringGeom, ringMat);
        ringMesh.rotation.x = Math.PI / 2;
        tiltGroup.add(ringMesh);
        disposables.push(ringGeom, ringTexture, ringMat);
      }

      // Spherical rim glow highlight for hover & selection (no circular ring around planets)
      let highlightMat: THREE.ShaderMaterial | null = null;
      if (!body.isStar) {
        highlightMat = createHighlightShellMaterial(body.accentColor);
        const highlightMesh = new THREE.Mesh(highlightSphereGeom, highlightMat);
        highlightMesh.scale.setScalar(body.sceneRadius);
        tiltGroup.add(highlightMesh);
        disposables.push(highlightMat);
      }

      // Invisible enlarged hit mesh for effortless pointer picking
      const hitMesh = new THREE.Mesh(hitSphereGeom, hitMaterial);
      const hitScale = body.isStar
        ? body.sceneRadius * 1.18
        : body.isSatellite
          ? Math.max(0.54, body.sceneRadius * 1.9)
          : Math.max(1.25, body.sceneRadius * 1.45);
      hitMesh.scale.setScalar(hitScale);
      hitMesh.userData.bodyId = body.id;
      tiltGroup.add(hitMesh);
      hitMeshes.push(hitMesh);

      // Orbital path line (around Sun for planets, around Earth for Moon)
      let orbitLine: THREE.LineLoop | null = null;
      if (body.orbitRadius > 0) {
        const segments = body.isSatellite ? 96 : 144;
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i < segments; i++) {
          const theta = (i / segments) * Math.PI * 2;
          pts.push(
            new THREE.Vector3(
              Math.cos(theta) * body.orbitRadius,
              0,
              Math.sin(theta) * body.orbitRadius
            )
          );
        }
        const orbitGeom = new THREE.BufferGeometry().setFromPoints(pts);
        const orbitMat = new THREE.LineBasicMaterial({
          color: body.accentColor,
          transparent: true,
          opacity: body.isSatellite ? 0.14 : 0.2,
          depthWrite: false,
        });
        orbitLine = new THREE.LineLoop(orbitGeom, orbitMat);
        orbitParent.add(orbitLine);
        disposables.push(orbitGeom, orbitMat);
      }

      // Position at initial orbital angle relative to parent
      const x = Math.cos(body.initialAngle) * body.orbitRadius;
      const z = Math.sin(body.initialAngle) * body.orbitRadius;
      orbitPivot.position.set(x, 0, z);

      bodyRuntimes.set(body.id, {
        data: body,
        orbitPivot,
        tiltGroup,
        mesh,
        hitMesh,
        highlightMat,
        coronaSprites,
        orbitLine,
        orbitAngle: body.initialAngle,
      });
    }

    // Raycasting & pointer gesture state
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(-99, -99);
    let hoveredId: CelestialBodyId | null = null;
    let isPointerInside = false;
    let pointerDownState: {
      x: number;
      y: number;
      maxTravel: number;
      button: number;
      pointerId: number;
    } | null = null;
    let lastTapInfo: { time: number; bodyId: CelestialBodyId | null } = {
      time: 0,
      bodyId: null,
    };

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = activeRenderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const syncCursor = () => {
      if (pointerDownState && pointerDownState.maxTravel > 5) {
        activeRenderer.domElement.style.cursor = 'grabbing';
        document.body.dataset.orbitCursor = 'dragging';
      } else if (hoveredId) {
        activeRenderer.domElement.style.cursor = 'pointer';
        document.body.dataset.orbitCursor =
          hoveredId === 'sun' ? 'star' : 'planet';
      } else {
        activeRenderer.domElement.style.cursor = 'grab';
        document.body.dataset.orbitCursor = 'default';
      }
    };

    handlePointerMove = (event: PointerEvent) => {
      isPointerInside = event.pointerType !== 'touch';
      updateNdc(event.clientX, event.clientY);

      if (pointerDownState && pointerDownState.pointerId === event.pointerId) {
        const travel = Math.hypot(
          event.clientX - pointerDownState.x,
          event.clientY - pointerDownState.y
        );
        if (travel > pointerDownState.maxTravel) {
          pointerDownState.maxTravel = travel;
        }
        syncCursor();
      }
    };

    handlePointerLeave = () => {
      isPointerInside = false;
      hoveredId = null;
      if (lastReportedHoverId !== null) {
        lastReportedHoverId = null;
        onHoverChangeRef.current(null);
      }
      activeRenderer.domElement.style.cursor = 'grab';
      document.body.dataset.orbitCursor = 'default';
    };

    handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType !== 'touch') return;
      pointerDownState = {
        x: event.clientX,
        y: event.clientY,
        maxTravel: 0,
        button: event.button,
        pointerId: event.pointerId,
      };
      updateNdc(event.clientX, event.clientY);
    };

    handlePointerCancel = () => {
      pointerDownState = null;
      syncCursor();
    };

    const pickBodyAtPointer = (): CelestialBodyId | null => {
      raycaster.setFromCamera(pointerNdc, camera);
      // Check actual visible spheres first so clicking Earth never hits Moon's tolerance sphere
      const visualHits = raycaster.intersectObjects(visualMeshes, false);
      if (visualHits.length > 0) {
        return (visualHits[0].object.userData.bodyId as CelestialBodyId) ?? null;
      }
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        return (hits[0].object.userData.bodyId as CelestialBodyId) ?? null;
      }
      return null;
    };

    handlePointerUp = (event: PointerEvent) => {
      if (!pointerDownState || pointerDownState.pointerId !== event.pointerId) {
        return;
      }
      const maxTravel = pointerDownState.maxTravel;
      const movedEnd = Math.hypot(
        event.clientX - pointerDownState.x,
        event.clientY - pointerDownState.y
      );
      pointerDownState = null;
      syncCursor();

      // Dragging must never accidentally select or deselect
      if (Math.max(maxTravel, movedEnd) > 5) {
        return;
      }

      updateNdc(event.clientX, event.clientY);
      const hitId = pickBodyAtPointer();

      if (hitId) {
        const now = performance.now();
        const isDoubleTap =
          now - lastTapInfo.time < 340 && lastTapInfo.bodyId === hitId;
        lastTapInfo = { time: now, bodyId: hitId };

        if (isDoubleTap) {
          // Double-click / double-tap zooms smoothly closer without duplicate selection
          if (selectedRef.current !== hitId) {
            onSelectRef.current(hitId);
          }
          transitionGoalRef.current = {
            active: true,
            mode: 'focus',
            bodyId: hitId,
            zoomMultiplier: 0.56,
          };
        } else if (selectedRef.current !== hitId) {
          onSelectRef.current(hitId);
        } else {
          // Clicking already-selected body gently re-centers if user orbited away
          transitionGoalRef.current = {
            active: true,
            mode: 'focus',
            bodyId: hitId,
            zoomMultiplier: 1,
          };
        }
      } else {
        // Clicking empty space returns to full solar system overview
        lastTapInfo = { time: 0, bodyId: null };
        if (selectedRef.current !== null) {
          onReturnToOverviewRef.current();
        }
      }
    };

    activeRenderer.domElement.style.cursor = 'grab';
    activeRenderer.domElement.addEventListener('pointermove', handlePointerMove);
    activeRenderer.domElement.addEventListener('pointerleave', handlePointerLeave);
    activeRenderer.domElement.addEventListener('pointerdown', handlePointerDown);
    activeRenderer.domElement.addEventListener('pointerup', handlePointerUp);
    activeRenderer.domElement.addEventListener('pointercancel', handlePointerCancel);

    // ResizeObserver for crisp layout across window/panel changes
    handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      activeRenderer.setSize(w, h);
    };

    resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    // Tracking & animation loop
    let lastTime = performance.now();
    const prevSelectedWorld = new THREE.Vector3();
    const currSelectedWorld = new THREE.Vector3();
    const worldDelta = new THREE.Vector3();
    const desiredCamPos = new THREE.Vector3();
    const projVec = new THREE.Vector3();
    const collisionBodyWorld = new THREE.Vector3();
    const collisionOffset = new THREE.Vector3();
    let lastTrackedBodyId: CelestialBodyId | null = null;

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const motionPaused = pausedRef.current;

      // Capture previous position of currently selected body for delta tracking
      const activeSelectedId = selectedRef.current;
      if (activeSelectedId && activeSelectedId === lastTrackedBodyId) {
        const activeRuntime = bodyRuntimes.get(activeSelectedId);
        activeRuntime?.tiltGroup.getWorldPosition(prevSelectedWorld);
      }

      // Advance orbital revolution, axial rotation, and visual hover/selection highlights
      for (const runtime of bodyRuntimes.values()) {
        const {
          data,
          orbitPivot,
          mesh,
          highlightMat,
          coronaSprites,
          orbitLine,
        } = runtime;

        if (!motionPaused) {
          if (data.orbitRadius > 0) {
            runtime.orbitAngle += data.orbitSpeed * dt;
            orbitPivot.position.set(
              Math.cos(runtime.orbitAngle) * data.orbitRadius,
              0,
              Math.sin(runtime.orbitAngle) * data.orbitRadius
            );
          }
          mesh.rotation.y += data.rotationSpeed * dt;
        }

        const isSelected = data.id === activeSelectedId;
        const isHovered = data.id === hoveredId;

        // Visual body highlight (emissive + spherical rim aura for planets/Moon, corona boost for Sun)
        if (data.isStar && coronaSprites.length === 2) {
          const innerMat = coronaSprites[0].material;
          const outerMat = coronaSprites[1].material;
          const targetInner = isSelected ? 0.98 : isHovered ? 0.92 : 0.82;
          const targetOuter = isSelected ? 0.62 : isHovered ? 0.48 : 0.34;
          innerMat.opacity += (targetInner - innerMat.opacity) * 0.14;
          outerMat.opacity += (targetOuter - outerMat.opacity) * 0.14;
        } else if (mesh.material instanceof THREE.MeshStandardMaterial) {
          const targetEmissive = isSelected ? 0.24 : isHovered ? 0.15 : 0;
          mesh.material.emissiveIntensity +=
            (targetEmissive - mesh.material.emissiveIntensity) * 0.16;
        }

        if (highlightMat) {
          const targetRim = isSelected ? 0.9 : isHovered ? 0.52 : 0;
          const currentRim = highlightMat.uniforms.uIntensity.value as number;
          highlightMat.uniforms.uIntensity.value =
            currentRim + (targetRim - currentRim) * 0.16;
        }

        // Subtle orbital path highlight
        if (orbitLine) {
          const mat = orbitLine.material as THREE.LineBasicMaterial;
          const baseOpacity = data.isSatellite ? 0.14 : 0.18;
          const targetOpacity = isSelected
            ? data.isSatellite
              ? 0.48
              : 0.65
            : isHovered
              ? data.isSatellite
                ? 0.38
                : 0.5
              : baseOpacity;
          mat.opacity += (targetOpacity - mat.opacity) * 0.14;
        }
      }

      // Keep camera locked to moving selected body & adapt minDistance
      if (activeSelectedId) {
        const activeRuntime = bodyRuntimes.get(activeSelectedId);
        if (activeRuntime) {
          activeControls.minDistance = getBodyMinDistance(activeRuntime.data);
          activeRuntime.tiltGroup.getWorldPosition(currSelectedWorld);
          if (activeSelectedId === lastTrackedBodyId) {
            worldDelta.subVectors(currSelectedWorld, prevSelectedWorld);
            activeControls.target.add(worldDelta);
            camera.position.add(worldDelta);
          }
          lastTrackedBodyId = activeSelectedId;
        }
      } else {
        activeControls.minDistance = 6.5;
        lastTrackedBodyId = null;
      }

      // Smooth camera transition toward focus target or overview
      const goal = transitionGoalRef.current;
      if (goal.active) {
        const lerpAlpha = reducedMotionRef.current ? 0.35 : 0.08;
        if (goal.mode === 'overview') {
          activeControls.target.lerp(OVERVIEW_TARGET, lerpAlpha);
          camera.position.lerp(OVERVIEW_POS, lerpAlpha);
          if (
            activeControls.target.distanceTo(OVERVIEW_TARGET) < 0.08 &&
            camera.position.distanceTo(OVERVIEW_POS) < 0.18
          ) {
            activeControls.target.copy(OVERVIEW_TARGET);
            camera.position.copy(OVERVIEW_POS);
            goal.active = false;
          }
        } else if (goal.mode === 'focus' && goal.bodyId) {
          const focusRuntime = bodyRuntimes.get(goal.bodyId);
          if (focusRuntime) {
            focusRuntime.tiltGroup.getWorldPosition(currSelectedWorld);
            const idealDist = getBodyFocusDistance(
              focusRuntime.data,
              goal.zoomMultiplier
            );

            // Approach from slightly elevated outward-angled view
            const radialDir =
              currSelectedWorld.lengthSq() > 0.01
                ? currSelectedWorld.clone().normalize()
                : new THREE.Vector3(0.4, 0, 1).normalize();
            const sideDir = new THREE.Vector3(-radialDir.z, 0, radialDir.x);
            const offset = radialDir
              .multiplyScalar(idealDist * 0.65)
              .add(sideDir.multiplyScalar(idealDist * 0.6))
              .add(new THREE.Vector3(0, idealDist * 0.42, 0));

            desiredCamPos.copy(currSelectedWorld).add(offset);
            activeControls.target.lerp(currSelectedWorld, lerpAlpha * 1.25);
            camera.position.lerp(desiredCamPos, lerpAlpha);

            if (
              activeControls.target.distanceTo(currSelectedWorld) < 0.05 &&
              camera.position.distanceTo(desiredCamPos) < 0.12
            ) {
              goal.active = false;
            }
          }
        }
      }

      // Apply discrete zoom button steps smoothly
      if (zoomTargetDeltaRef.current !== null) {
        const offset = camera.position.clone().sub(activeControls.target);
        const currentDist = offset.length();
        const nextDist = THREE.MathUtils.clamp(
          currentDist * zoomTargetDeltaRef.current,
          activeControls.minDistance,
          activeControls.maxDistance
        );
        offset.setLength(nextDist);
        camera.position.copy(activeControls.target).add(offset);
        zoomTargetDeltaRef.current = null;
      }

      // Clamp pan target inside solar system bounds in overview
      if (!activeSelectedId && activeControls.target.length() > 68) {
        activeControls.target.setLength(68);
      }

      activeControls.update();

      // Prevent camera clipping through any celestial body while zooming/orbiting
      for (const runtime of bodyRuntimes.values()) {
        runtime.tiltGroup.getWorldPosition(collisionBodyWorld);
        const safeRadius = getBodyMinDistance(runtime.data) * 0.88;
        collisionOffset.subVectors(camera.position, collisionBodyWorld);
        const dist = collisionOffset.length();
        if (dist > 0.0001 && dist < safeRadius) {
          collisionOffset.setLength(safeRadius);
          camera.position.copy(collisionBodyWorld).add(collisionOffset);
        }
      }

      // Raycast hover detection
      if (isPointerInside) {
        const hitId = pickBodyAtPointer();
        if (hitId) {
          hoveredId = hitId;
          syncCursor();
          const runtime = bodyRuntimes.get(hitId);
          if (runtime) {
            runtime.tiltGroup.getWorldPosition(projVec);
            projVec.y += runtime.data.sceneRadius * 1.35 + 0.35;
            projVec.project(camera);
            const rect = activeRenderer.domElement.getBoundingClientRect();
            const screenX = (projVec.x * 0.5 + 0.5) * rect.width;
            const screenY = (-projVec.y * 0.5 + 0.5) * rect.height;

            if (hitId !== lastReportedHoverId) {
              lastReportedHoverId = hitId;
              onHoverChangeRef.current({
                id: runtime.data.id,
                name: runtime.data.name,
                type: runtime.data.tooltipSubtitle ?? runtime.data.type,
                isStar: Boolean(runtime.data.isStar),
              });
            }

            if (
              Math.abs(screenX - lastTooltipX) > 0.4 ||
              Math.abs(screenY - lastTooltipY) > 0.4
            ) {
              lastTooltipX = screenX;
              lastTooltipY = screenY;
              onHoverPositionRef.current(screenX, screenY);
            }
          }
        } else if (hoveredId !== null) {
          hoveredId = null;
          lastReportedHoverId = null;
          lastTooltipX = -9999;
          lastTooltipY = -9999;
          syncCursor();
          onHoverChangeRef.current(null);
        }
      }

      activeRenderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to initialize the 3D WebGL Solar System.';
      onInitErrorRef.current?.(message);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      if (handleResize) window.removeEventListener('resize', handleResize);
      if (handleControlStart) {
        controls?.removeEventListener('start', handleControlStart);
      }
      if (renderer) {
        const dom = renderer.domElement;
        if (handleContextLost) {
          dom.removeEventListener('webglcontextlost', handleContextLost);
        }
        if (handlePointerMove) dom.removeEventListener('pointermove', handlePointerMove);
        if (handlePointerLeave) dom.removeEventListener('pointerleave', handlePointerLeave);
        if (handlePointerDown) dom.removeEventListener('pointerdown', handlePointerDown);
        if (handlePointerUp) dom.removeEventListener('pointerup', handlePointerUp);
        if (handlePointerCancel) dom.removeEventListener('pointercancel', handlePointerCancel);
        renderer.dispose();
        if (dom.parentElement === container) {
          container.removeChild(dom);
        }
      }
      controls?.dispose();
      delete document.body.dataset.orbitCursor;

      for (const item of disposables) {
        item.dispose();
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="solar-canvas-host"
      aria-label="Interactive 3D Solar System Canvas"
    />
  );
}
