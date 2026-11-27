import { useEffect, useRef } from 'react';
import type { ExplorationMode, ParallaxOffset } from '../types/orbit';

interface StarfieldCanvasProps {
  explorationMode: ExplorationMode;
  parallax: ParallaxOffset;
  discoverAccent: string | null;
}

interface Star {
  x: number;
  y: number;
  z: number; // depth 0.15..1.0
  radius: number;
  baseAlpha: number;
  twinklePhase: number;
  twinkleSpeed: number;
  hue: string;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  alpha: number;
  active: boolean;
}

const STAR_PALETTE = [
  '255, 255, 255',
  '210, 232, 255',
  '176, 224, 255',
  '204, 194, 255',
  '255, 232, 200',
];

export function StarfieldCanvas({
  explorationMode,
  parallax,
  discoverAccent,
}: StarfieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef<ExplorationMode>(explorationMode);
  const parallaxRef = useRef<ParallaxOffset>(parallax);
  const accentRef = useRef<string | null>(discoverAccent);
  const redrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    modeRef.current = explorationMode;
    redrawRef.current?.();
  }, [explorationMode]);

  useEffect(() => {
    parallaxRef.current = parallax;
  }, [parallax]);

  useEffect(() => {
    accentRef.current = discoverAccent;
    redrawRef.current?.();
  }, [discoverAccent]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = motionQuery.matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let stars: Star[] = [];
    let animationFrameId = 0;
    let speedMultiplier = 1;
    let smoothParallaxX = 0;
    let smoothParallaxY = 0;

    // Smooth mouse screen position for subtle ambient light & star response
    let pointerActive = false;
    let mousePx = -999;
    let mousePy = -999;
    let smoothMousePx = -999;
    let smoothMousePy = -999;

    // Offscreen pre-rendered distant nebula & galaxy layer for 60fps performance
    const nebulaBuffer = document.createElement('canvas');
    const nebulaCtx = nebulaBuffer.getContext('2d');

    const shootingStar: ShootingStar = {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      length: 90,
      alpha: 0,
      active: false,
    };

    const createStar = (): Star => {
      const z = 0.15 + Math.random() * 0.85;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        z,
        radius: z < 0.45 ? 0.65 : z < 0.8 ? 1.15 : 1.78,
        baseAlpha: 0.25 + z * 0.68,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.008 + Math.random() * 0.022,
        hue: STAR_PALETTE[Math.floor(Math.random() * STAR_PALETTE.length)],
      };
    };

    const buildNebulaLayer = () => {
      if (!nebulaCtx || width === 0 || height === 0) return;
      nebulaBuffer.width = Math.max(1, Math.floor(width));
      nebulaBuffer.height = Math.max(1, Math.floor(height));
      nebulaCtx.clearRect(0, 0, width, height);

      // Sweeping diagonal cosmic dust clouds
      const cloud1 = nebulaCtx.createRadialGradient(
        width * 0.22,
        height * 0.28,
        20,
        width * 0.22,
        height * 0.28,
        Math.max(width, height) * 0.48
      );
      cloud1.addColorStop(0, 'rgba(56, 189, 248, 0.065)');
      cloud1.addColorStop(0.5, 'rgba(99, 102, 241, 0.032)');
      cloud1.addColorStop(1, 'rgba(2, 5, 13, 0)');
      nebulaCtx.fillStyle = cloud1;
      nebulaCtx.fillRect(0, 0, width, height);

      const cloud2 = nebulaCtx.createRadialGradient(
        width * 0.78,
        height * 0.72,
        20,
        width * 0.78,
        height * 0.72,
        Math.max(width, height) * 0.45
      );
      cloud2.addColorStop(0, 'rgba(167, 139, 250, 0.06)');
      cloud2.addColorStop(0.5, 'rgba(56, 189, 248, 0.028)');
      cloud2.addColorStop(1, 'rgba(2, 5, 13, 0)');
      nebulaCtx.fillStyle = cloud2;
      nebulaCtx.fillRect(0, 0, width, height);

      // Subtle warm celestial dust whisper
      const cloud3 = nebulaCtx.createRadialGradient(
        width * 0.16,
        height * 0.76,
        10,
        width * 0.16,
        height * 0.76,
        Math.max(width, height) * 0.28
      );
      cloud3.addColorStop(0, 'rgba(245, 185, 113, 0.042)');
      cloud3.addColorStop(1, 'rgba(2, 5, 13, 0)');
      nebulaCtx.fillStyle = cloud3;
      nebulaCtx.fillRect(0, 0, width, height);

      // Distant tilted spiral galaxy silhouette in upper-right deep field
      nebulaCtx.save();
      nebulaCtx.translate(width * 0.81, height * 0.24);
      nebulaCtx.rotate(-0.42);
      nebulaCtx.scale(1, 0.36);
      const galGrad = nebulaCtx.createRadialGradient(0, 0, 2, 0, 0, 95);
      galGrad.addColorStop(0, 'rgba(224, 242, 254, 0.22)');
      galGrad.addColorStop(0.28, 'rgba(167, 139, 250, 0.11)');
      galGrad.addColorStop(0.65, 'rgba(56, 189, 248, 0.04)');
      galGrad.addColorStop(1, 'rgba(2, 5, 13, 0)');
      nebulaCtx.fillStyle = galGrad;
      nebulaCtx.beginPath();
      nebulaCtx.arc(0, 0, 95, 0, Math.PI * 2);
      nebulaCtx.fill();
      nebulaCtx.restore();
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const area = width * height;
      const count = Math.min(380, Math.max(145, Math.floor(area / 4600)));
      stars = Array.from({ length: count }, createStar);
      buildNebulaLayer();
    };

    const spawnShootingStar = () => {
      if (shootingStar.active || prefersReducedMotion) return;
      shootingStar.x = width * (0.15 + Math.random() * 0.65);
      shootingStar.y = height * (0.06 + Math.random() * 0.35);
      const angle = Math.PI * (0.14 + Math.random() * 0.12);
      const velocity = 10 + Math.random() * 6;
      shootingStar.vx = Math.cos(angle) * velocity;
      shootingStar.vy = Math.sin(angle) * velocity;
      shootingStar.length = 80 + Math.random() * 70;
      shootingStar.alpha = 0.9;
      shootingStar.active = true;
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      mousePx = event.clientX;
      mousePy = event.clientY;
      if (!pointerActive) {
        smoothMousePx = mousePx;
        smoothMousePy = mousePy;
        pointerActive = true;
      }
    };

    const handlePointerLeave = () => {
      pointerActive = false;
    };

    resize();
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);

    let lastTime = performance.now();
    let shootingTimer = 0;

    const drawFrame = (now: number) => {
      const dt = Math.min(32, now - lastTime) / 16.667;
      lastTime = now;

      const targetSpeed = modeRef.current === 'warping' ? 14 : 1;
      speedMultiplier += (targetSpeed - speedMultiplier) * 0.06 * dt;

      if (prefersReducedMotion) {
        smoothParallaxX = 0;
        smoothParallaxY = 0;
      } else {
        smoothParallaxX +=
          (parallaxRef.current.x - smoothParallaxX) * 0.08 * dt;
        smoothParallaxY +=
          (parallaxRef.current.y - smoothParallaxY) * 0.08 * dt;
        if (pointerActive) {
          smoothMousePx += (mousePx - smoothMousePx) * 0.14 * dt;
          smoothMousePy += (mousePy - smoothMousePy) * 0.14 * dt;
        }
      }

      // Clear deep space canvas
      ctx.clearRect(0, 0, width, height);

      // Blit pre-rendered cosmic dust & distant galaxy layer with subtle parallax
      if (nebulaBuffer.width > 0 && nebulaBuffer.height > 0) {
        ctx.drawImage(
          nebulaBuffer,
          smoothParallaxX * 10,
          smoothParallaxY * 10,
          width,
          height
        );
      }

      // Central atmospheric nebula glow
      const centerX = width * 0.5 + smoothParallaxX * 16;
      const centerY = height * 0.48 + smoothParallaxY * 16;

      const nebulaGrad = ctx.createRadialGradient(
        centerX,
        centerY,
        Math.min(width, height) * 0.05,
        centerX,
        centerY,
        Math.max(width, height) * 0.72
      );
      if (accentRef.current === 'amber') {
        nebulaGrad.addColorStop(0, 'rgba(245, 185, 113, 0.11)');
        nebulaGrad.addColorStop(0.42, 'rgba(99, 102, 241, 0.065)');
      } else if (accentRef.current === 'violet') {
        nebulaGrad.addColorStop(0, 'rgba(167, 139, 250, 0.12)');
        nebulaGrad.addColorStop(0.45, 'rgba(56, 189, 248, 0.055)');
      } else {
        nebulaGrad.addColorStop(0, 'rgba(56, 189, 248, 0.095)');
        nebulaGrad.addColorStop(0.45, 'rgba(99, 102, 241, 0.06)');
      }
      nebulaGrad.addColorStop(1, 'rgba(2, 5, 13, 0)');
      ctx.fillStyle = nebulaGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle mouse-reactive ambient illumination on hero landing
      if (
        pointerActive &&
        !prefersReducedMotion &&
        modeRef.current === 'standby'
      ) {
        const cursorAura = ctx.createRadialGradient(
          smoothMousePx,
          smoothMousePy,
          0,
          smoothMousePx,
          smoothMousePy,
          210
        );
        cursorAura.addColorStop(0, 'rgba(94, 234, 212, 0.05)');
        cursorAura.addColorStop(0.45, 'rgba(56, 189, 248, 0.025)');
        cursorAura.addColorStop(1, 'rgba(2, 5, 13, 0)');
        ctx.fillStyle = cursorAura;
        ctx.fillRect(0, 0, width, height);
      }

      // Draw multi-depth stars
      const cx = width * 0.5;
      const cy = height * 0.5;
      const warpFactor = Math.max(0, (speedMultiplier - 1.4) / 12.6);

      for (let i = 0; i < stars.length; i++) {
        const star = stars[i];

        if (!prefersReducedMotion) {
          star.twinklePhase += star.twinkleSpeed * dt;

          if (speedMultiplier > 1.35) {
            const dx = star.x - cx;
            const dy = star.y - cy;
            const dist = Math.hypot(dx, dy) || 1;
            const step = (0.38 + star.z * 1.45) * speedMultiplier * dt;
            star.x += (dx / dist) * step;
            star.y += (dy / dist) * step;

            if (
              star.x < -30 ||
              star.x > width + 30 ||
              star.y < -30 ||
              star.y > height + 30
            ) {
              const angle = Math.random() * Math.PI * 2;
              const spawnDist =
                20 + Math.random() * Math.min(width, height) * 0.28;
              star.x = cx + Math.cos(angle) * spawnDist;
              star.y = cy + Math.sin(angle) * spawnDist;
            }
          } else {
            star.x -= 0.055 * star.z * dt;
            star.y += 0.018 * star.z * dt;
            if (star.x < -4) star.x = width + 4;
            if (star.y > height + 4) star.y = -4;
          }
        }

        let px = star.x + smoothParallaxX * (star.z * 26);
        let py = star.y + smoothParallaxY * (star.z * 26);

        // Gentle cursor proximity shimmer & subtle repulsion on foreground stars
        let cursorBoost = 0;
        if (
          pointerActive &&
          !prefersReducedMotion &&
          modeRef.current === 'standby' &&
          star.z > 0.45
        ) {
          const mdx = px - smoothMousePx;
          const mdy = py - smoothMousePy;
          const distSq = mdx * mdx + mdy * mdy;
          if (distSq < 19600 && distSq > 1) {
            const dist = Math.sqrt(distSq);
            const influence = (1 - dist / 140) * star.z;
            px += (mdx / dist) * influence * 7;
            py += (mdy / dist) * influence * 7;
            cursorBoost = influence * 0.28;
          }
        }

        const twinkle = prefersReducedMotion
          ? 0.9
          : 0.72 + Math.sin(star.twinklePhase) * 0.28;
        const alpha = Math.min(1, star.baseAlpha * twinkle + cursorBoost);

        if (warpFactor > 0.05 && !prefersReducedMotion) {
          const dx = px - cx;
          const dy = py - cy;
          const dist = Math.hypot(dx, dy) || 1;
          const streak = (6 + star.z * 28) * warpFactor;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px - (dx / dist) * streak, py - (dy / dist) * streak);
          ctx.strokeStyle = `rgba(${star.hue}, ${Math.min(0.95, alpha + 0.15)})`;
          ctx.lineWidth = Math.max(0.8, star.radius * 0.85);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(px, py, star.radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${star.hue}, ${alpha})`;
          ctx.fill();

          // Subtle 4-point diffraction sparkle on brightest foreground stars
          if (star.z > 0.92 && alpha > 0.65) {
            const spike = 4.2 + cursorBoost * 6;
            ctx.beginPath();
            ctx.moveTo(px - spike, py);
            ctx.lineTo(px + spike, py);
            ctx.moveTo(px, py - spike);
            ctx.lineTo(px, py + spike);
            ctx.strokeStyle = `rgba(${star.hue}, ${alpha * 0.32})`;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }
      }

      // Occasional distant shooting star in calm mode
      if (!prefersReducedMotion) {
        shootingTimer += dt;
        if (shootingTimer > 380 && modeRef.current === 'standby') {
          shootingTimer = 0;
          if (Math.random() < 0.65) spawnShootingStar();
        }

        if (shootingStar.active) {
          const tailX =
            shootingStar.x - shootingStar.vx * (shootingStar.length / 12);
          const tailY =
            shootingStar.y - shootingStar.vy * (shootingStar.length / 12);
          const grad = ctx.createLinearGradient(
            shootingStar.x,
            shootingStar.y,
            tailX,
            tailY
          );
          grad.addColorStop(0, `rgba(210, 245, 255, ${shootingStar.alpha})`);
          grad.addColorStop(1, 'rgba(56, 189, 248, 0)');

          ctx.beginPath();
          ctx.moveTo(shootingStar.x, shootingStar.y);
          ctx.lineTo(tailX, tailY);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          shootingStar.x += shootingStar.vx * dt;
          shootingStar.y += shootingStar.vy * dt;
          shootingStar.alpha -= 0.018 * dt;
          if (shootingStar.alpha <= 0) {
            shootingStar.active = false;
          }
        }
      }
    };

    const render = (now: number) => {
      drawFrame(now);
      if (!prefersReducedMotion) {
        animationFrameId = window.requestAnimationFrame(render);
      } else {
        animationFrameId = 0;
      }
    };

    const redrawStatic = () => {
      if (prefersReducedMotion) {
        drawFrame(performance.now());
      }
    };
    redrawRef.current = redrawStatic;

    const handleResize = () => {
      resize();
      redrawStatic();
    };

    const handleMotionChange = () => {
      prefersReducedMotion = motionQuery.matches;
      window.cancelAnimationFrame(animationFrameId);
      animationFrameId = 0;
      shootingStar.active = false;
      if (prefersReducedMotion) {
        drawFrame(performance.now());
      } else {
        lastTime = performance.now();
        animationFrameId = window.requestAnimationFrame(render);
      }
    };

    window.addEventListener('resize', handleResize);
    motionQuery.addEventListener('change', handleMotionChange);

    if (prefersReducedMotion) {
      drawFrame(performance.now());
    } else {
      animationFrameId = window.requestAnimationFrame(render);
    }

    return () => {
      redrawRef.current = null;
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
      window.removeEventListener('resize', handleResize);
      motionQuery.removeEventListener('change', handleMotionChange);
      if (animationFrameId) window.cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="orbit-starfield"
      aria-hidden="true"
    />
  );
}
