import React, { useEffect, useState } from 'react';

export const CustomCursor: React.FC = () => {
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [isHovering, setIsHovering] = useState(false);
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    // Check touch screen
    if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
      setIsTouch(true);
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      setPos({ x: e.clientX, y: e.clientY });

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'BUTTON' ||
          target.tagName === 'A' ||
          target.closest('button') ||
          target.closest('a') ||
          target.classList.contains('cursor-pointer'))
      ) {
        setIsHovering(true);
      } else {
        setIsHovering(false);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  if (isTouch) return null;

  return (
    <>
      {/* Outer aura ring */}
      <div
        className="pointer-events-none fixed z-50 rounded-full transition-transform duration-100 ease-out"
        style={{
          left: `${pos.x}px`,
          top: `${pos.y}px`,
          width: isHovering ? '48px' : '28px',
          height: isHovering ? '48px' : '28px',
          transform: 'translate(-50%, -50%)',
          background: isHovering
            ? 'radial-gradient(circle, rgba(255,201,60, 0.3) 0%, rgba(255,201,60, 0) 70%)'
            : 'radial-gradient(circle, rgba(255,201,60, 0.15) 0%, rgba(255,201,60, 0) 70%)',
          border: isHovering ? '1px solid rgba(255,201,60, 0.85)' : '1px solid rgba(255,201,60, 0.35)',
          backdropFilter: 'blur(1px)'
        }}
      />
      {/* Center golden dot */}
      <div
        className="pointer-events-none fixed z-50 rounded-full bg-[#FFC93C] transition-all duration-75"
        style={{
          left: `${pos.x}px`,
          top: `${pos.y}px`,
          width: '5px',
          height: '5px',
          transform: 'translate(-50%, -50%)',
          boxShadow: '0 0 10px #FFC93C'
        }}
      />
    </>
  );
};
