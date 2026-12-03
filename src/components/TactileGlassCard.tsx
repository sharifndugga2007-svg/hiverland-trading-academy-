import React, { useRef } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';

interface TactileGlassCardProps {
  children: React.ReactNode;
  className?: string;
  accent?: 'emerald' | 'cyan' | 'neutral';
  interactive?: boolean;
  onClick?: () => void;
  tiltStrength?: number;
}

export const TactileGlassCard: React.FC<TactileGlassCardProps> = ({
  children,
  className = '',
  interactive = false,
  onClick,
  tiltStrength = 5,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const spotX = useMotionValue(-300);
  const spotY = useMotionValue(-300);

  const springConfig = { stiffness: 260, damping: 24, mass: 0.55 };
  const rotateX = useSpring(rawRotateX, springConfig);
  const rotateY = useSpring(rawRotateY, springConfig);

  const spotlightBackground = useMotionTemplate`radial-gradient(360px circle at ${spotX}px ${spotY}px, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0.04) 42%, transparent 72%)`;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    spotX.set(x);
    spotY.set(y);

    const px = (x / rect.width) * 2 - 1;
    const py = (y / rect.height) * 2 - 1;
    rawRotateX.set(-py * tiltStrength);
    rawRotateY.set(px * tiltStrength);
  };

  const handleMouseLeave = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
    spotX.set(-400);
    spotY.set(-400);
  };

  const isClickable = interactive || Boolean(onClick);

  return (
    <div style={{ perspective: 1100 }} className="h-full">
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onKeyDown={
          onClick
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onClick();
                }
              }
            : undefined
        }
        style={
          prefersReduced
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: 'preserve-3d',
              }
        }
        whileHover={
          prefersReduced || !isClickable
            ? undefined
            : { y: -2, transition: { type: 'spring', stiffness: 360, damping: 26 } }
        }
        whileTap={
          prefersReduced || !isClickable
            ? undefined
            : { scale: 0.985, transition: { type: 'spring', stiffness: 460, damping: 28 } }
        }
        className={`relative overflow-hidden glass-surface rounded-2xl transition-colors duration-200 hover:border-white/35 ${
          isClickable ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/75' : ''
        } ${className}`}
      >
        {/* Pure White Cursor Spotlight Glare */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-100"
          style={{ background: spotlightBackground }}
        />

        {/* Ultra-thin Top Luminous White Rim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/45 to-transparent"
        />

        <div className="relative z-10 h-full">{children}</div>
      </motion.div>
    </div>
  );
};
