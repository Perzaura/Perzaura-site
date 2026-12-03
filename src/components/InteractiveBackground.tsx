import React, { useEffect, useRef } from 'react';

export const InteractiveBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Target and current mouse/touch positions for smooth lerping
    const pointer = {
      x: width * 0.5,
      y: height * 0.3,
      targetX: width * 0.5,
      targetY: height * 0.3,
      active: false,
      radius: 350
    };

    // Ripples array from taps/clicks
    interface Ripple {
      x: number;
      y: number;
      radius: number;
      maxRadius: number;
      alpha: number;
    }
    const ripples: Ripple[] = [];

    // Floating aura embers
    interface Ember {
      x: number;
      y: number;
      baseX: number;
      baseY: number;
      size: number;
      alpha: number;
      vx: number;
      vy: number;
      color: string;
      phase: number;
    }

    const embersCount = Math.min(Math.floor((width * height) / 18000), 45);
    const embers: Ember[] = [];

    const goldColors = ['#FFC93C', '#FFD96B', '#d9dadc', '#E6AC1E', '#d9dadc'];

    for (let i = 0; i < embersCount; i++) {
      const x = Math.random() * width;
      const y = Math.random() * height;
      embers.push({
        x,
        y,
        baseX: x,
        baseY: y,
        size: Math.random() * 2 + 1,
        alpha: Math.random() * 0.5 + 0.2,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4 - 0.1,
        color: goldColors[Math.floor(Math.random() * goldColors.length)],
        phase: Math.random() * Math.PI * 2
      });
    }

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handlePointerMove = (x: number, y: number) => {
      pointer.targetX = x;
      pointer.targetY = y;
      pointer.active = true;
    };

    const handleMouseMove = (e: MouseEvent) => {
      handlePointerMove(e.clientX, e.clientY);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const handlePointerDown = (x: number, y: number) => {
      handlePointerMove(x, y);
      ripples.push({
        x,
        y,
        radius: 10,
        maxRadius: Math.min(width, height) * 0.35,
        alpha: 0.6
      });
    };

    const handleClick = (e: MouseEvent) => {
      handlePointerDown(e.clientX, e.clientY);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        handlePointerDown(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('click', handleClick);
    window.addEventListener('touchstart', handleTouchStart, { passive: true });

    let time = 0;

    const render = () => {
      time += 0.015;

      // Smooth pointer lerping
      pointer.x += (pointer.targetX - pointer.x) * 0.08;
      pointer.y += (pointer.targetY - pointer.y) * 0.08;

      ctx.clearRect(0, 0, width, height);

      // 1. Interactive Ambient Spotlight
      const gradient = ctx.createRadialGradient(
        pointer.x,
        pointer.y,
        0,
        pointer.x,
        pointer.y,
        pointer.radius
      );
      gradient.addColorStop(0, 'rgba(255,201,60, 0.09)');
      gradient.addColorStop(0.5, 'rgba(255,201,60, 0.03)');
      gradient.addColorStop(1, 'rgba(43,45,49, 0)');

      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // 2. Render Ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += 3.5;
        r.alpha -= 0.012;

        if (r.alpha <= 0 || r.radius >= r.maxRadius) {
          ripples.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255,201,60, ${r.alpha * 0.5})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      // 3. Render and Update Floating Embers
      embers.forEach((ember) => {
        // Natural drift
        ember.x += ember.vx + Math.sin(time + ember.phase) * 0.3;
        ember.y += ember.vy + Math.cos(time + ember.phase) * 0.2;

        // Wrap around screen edges
        if (ember.x < -10) ember.x = width + 10;
        if (ember.x > width + 10) ember.x = -10;
        if (ember.y < -10) ember.y = height + 10;
        if (ember.y > height + 10) ember.y = -10;

        // Interaction with pointer proximity
        const dx = pointer.x - ember.x;
        const dy = pointer.y - ember.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        let currentAlpha = ember.alpha + Math.sin(time * 2 + ember.phase) * 0.15;
        let scale = 1;

        if (dist < 200) {
          const pushFactor = (1 - dist / 200) * 0.8;
          ember.x -= (dx / dist) * pushFactor * 2;
          ember.y -= (dy / dist) * pushFactor * 2;
          currentAlpha += (1 - dist / 200) * 0.4;
          scale = 1 + (1 - dist / 200) * 0.8;
        }

        ctx.save();
        ctx.beginPath();
        ctx.arc(ember.x, ember.y, ember.size * scale, 0, Math.PI * 2);
        ctx.fillStyle = ember.color;
        ctx.globalAlpha = Math.max(0, Math.min(1, currentAlpha));
        ctx.shadowColor = ember.color;
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.restore();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('click', handleClick);
      window.removeEventListener('touchstart', handleTouchStart);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0 transition-opacity duration-1000"
      style={{ opacity: 0.85 }}
    />
  );
};
