import { useEffect, useRef } from 'react';

interface TrailMote {
  x: number;
  y: number;
  alpha: number;
}

const TRAIL_COUNT = 7;

const INTERACTIVE_SELECTOR =
  'button, a, [role="button"], input, select, textarea, [data-cursor="interactive"]';

export function SpaceCursor() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const rippleRef = useRef<HTMLDivElement | null>(null);
  const trailRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    let enabled = false;
    let rafId = 0;

    let mouseX = -200;
    let mouseY = -200;
    let ringX = -200;
    let ringY = -200;
    let isVisible = false;
    let isInteractive = false;
    let isPressed = false;
    let cursorMode: 'default' | 'planet' | 'star' | 'dragging' = 'default';

    const trail: TrailMote[] = Array.from({ length: TRAIL_COUNT }, () => ({
      x: -200,
      y: -200,
      alpha: 0,
    }));

    const syncCursorClasses = () => {
      const root = rootRef.current;
      if (!root) return;
      root.classList.toggle('is-visible', isVisible);
      root.classList.toggle(
        'is-interactive',
        isInteractive || cursorMode === 'planet' || cursorMode === 'star'
      );
      root.classList.toggle('is-pressed', isPressed);
      root.classList.toggle('is-dragging', cursorMode === 'dragging');
      root.classList.toggle('is-star', cursorMode === 'star');
    };

    const evaluateTarget = (target: EventTarget | null) => {
      const modeAttr = document.body.dataset.orbitCursor as
        | 'default'
        | 'planet'
        | 'star'
        | 'dragging'
        | undefined;
      cursorMode = modeAttr ?? 'default';

      if (target instanceof Element) {
        isInteractive = Boolean(target.closest(INTERACTIVE_SELECTOR));
      } else {
        isInteractive = false;
      }
      syncCursorClasses();
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      mouseX = event.clientX;
      mouseY = event.clientY;
      if (!isVisible) {
        ringX = mouseX;
        ringY = mouseY;
        for (const mote of trail) {
          mote.x = mouseX;
          mote.y = mouseY;
        }
        isVisible = true;
      }
      evaluateTarget(event.target);
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      isPressed = true;
      evaluateTarget(event.target);

      const ripple = rippleRef.current;
      if (ripple) {
        ripple.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0) translate(-50%, -50%)`;
        ripple.classList.remove('is-pulsing');
        // Restart CSS keyframe cleanly without layout thrashing
        void ripple.offsetWidth;
        ripple.classList.add('is-pulsing');
      }
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      isPressed = false;
      evaluateTarget(event.target);
    };

    const handleMouseLeave = () => {
      isVisible = false;
      isPressed = false;
      syncCursorClasses();
    };

    const handleMouseEnter = () => {
      isVisible = true;
      syncCursorClasses();
    };

    const animate = () => {
      // Smooth eased follow for outer ring
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mouseX.toFixed(1)}px, ${mouseY.toFixed(1)}px, 0) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0) translate(-50%, -50%)`;
      }

      // Subtle trailing stardust motes
      const speed = Math.hypot(mouseX - ringX, mouseY - ringY);
      let leadX = mouseX;
      let leadY = mouseY;

      for (let i = 0; i < TRAIL_COUNT; i++) {
        const mote = trail[i];
        const followRate = 0.32 - i * 0.025;
        mote.x += (leadX - mote.x) * followRate;
        mote.y += (leadY - mote.y) * followRate;
        const targetAlpha =
          isVisible && speed > 1.2 ? Math.max(0, 0.42 - i * 0.055) : 0;
        mote.alpha += (targetAlpha - mote.alpha) * 0.22;

        const el = trailRefs.current[i];
        if (el) {
          const scale = Math.max(0.35, 1 - i * 0.11);
          el.style.opacity = mote.alpha.toFixed(3);
          el.style.transform = `translate3d(${mote.x.toFixed(1)}px, ${mote.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale})`;
        }

        leadX = mote.x;
        leadY = mote.y;
      }

      // Observe dynamic 3D cursor mode changes from SolarSystemCanvas
      const nextMode =
        (document.body.dataset.orbitCursor as
          | 'default'
          | 'planet'
          | 'star'
          | 'dragging'
          | undefined) ?? 'default';
      if (nextMode !== cursorMode) {
        cursorMode = nextMode;
        syncCursorClasses();
      }

      rafId = window.requestAnimationFrame(animate);
    };

    const enableCursor = () => {
      if (enabled) return;
      enabled = true;
      document.body.classList.add('orbit-custom-cursor-active');
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
      window.addEventListener('pointerdown', handlePointerDown, { passive: true });
      window.addEventListener('pointerup', handlePointerUp, { passive: true });
      document.addEventListener('mouseleave', handleMouseLeave);
      document.addEventListener('mouseenter', handleMouseEnter);
      rafId = window.requestAnimationFrame(animate);
    };

    const disableCursor = () => {
      if (!enabled) return;
      enabled = false;
      isVisible = false;
      document.body.classList.remove('orbit-custom-cursor-active');
      syncCursorClasses();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const evaluateEligibility = () => {
      const shouldEnable =
        pointerQuery.matches &&
        !motionQuery.matches &&
        window.innerWidth >= 768;

      if (shouldEnable) {
        enableCursor();
      } else {
        disableCursor();
      }
    };

    evaluateEligibility();
    pointerQuery.addEventListener('change', evaluateEligibility);
    motionQuery.addEventListener('change', evaluateEligibility);
    window.addEventListener('resize', evaluateEligibility);

    return () => {
      disableCursor();
      pointerQuery.removeEventListener('change', evaluateEligibility);
      motionQuery.removeEventListener('change', evaluateEligibility);
      window.removeEventListener('resize', evaluateEligibility);
    };
  }, []);

  return (
    <div ref={rootRef} className="space-cursor-layer" aria-hidden="true">
      {Array.from({ length: TRAIL_COUNT }).map((_, index) => (
        <span
          key={index}
          ref={(el) => {
            trailRefs.current[index] = el;
          }}
          className="space-cursor-trail"
        />
      ))}
      <div ref={rippleRef} className="space-cursor-ripple" />
      <div ref={ringRef} className="space-cursor-ring" />
      <div ref={dotRef} className="space-cursor-dot" />
    </div>
  );
}
