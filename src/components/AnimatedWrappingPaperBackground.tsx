import React, { useEffect, useState } from 'react';
import { resolveAssetUrl } from '../utils/assetUrl';

interface AnimatedWrappingPaperBackgroundProps {
  opacity?: number;
  blurPx?: number;
}

export const AnimatedWrappingPaperBackground: React.FC<AnimatedWrappingPaperBackgroundProps> = ({
  opacity = 0.28,
  blurPx = 2.5
}) => {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    let frameId: number;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      // Normalize to range [-1, 1]
      targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const animateParallax = () => {
      currentX += (targetX - currentX) * 0.05;
      currentY += (targetY - currentY) * 0.05;
      setMousePos({ x: currentX, y: currentY });
      frameId = requestAnimationFrame(animateParallax);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    frameId = requestAnimationFrame(animateParallax);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(frameId);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* 
        Oversized container with negative margins so that the blur filter does not create
        semi-transparent border artifacts near the screen edges.
      */}
      <div
        className="absolute w-[calc(100%+120px)] h-[calc(100%+120px)] -top-[60px] -left-[60px] will-change-transform transition-opacity duration-700"
        style={{
          transform: `translate3d(${mousePos.x * -16}px, ${mousePos.y * -16}px, 0)`,
        }}
      >
        {/* Animated Repeating Wrapping Paper Layer */}
        <div
          className="w-full h-full animate-wrapping-drift wrapping-paper-layer mix-blend-screen"
          style={{
            backgroundImage: `url('${resolveAssetUrl('/assets/aistudio/Perzaura_Wrapping_Paper_e7465096.jpg')}')`,
            backgroundRepeat: 'repeat',
            backgroundSize: '380px 537.48px',
            filter: `blur(${blurPx}px)`,
            opacity: opacity,
          }}
        />
      </div>

      {/* Atmospheric Vignette & Soft Golden Ambience Mask */}
      <div className="absolute inset-0 bg-radial-[circle_at_50%_40%_rgba(255,201,60,0.06)_0%,transparent_65%] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(43,45,49,0.75)_100%)] dark-vignette pointer-events-none" />
    </div>
  );
};
