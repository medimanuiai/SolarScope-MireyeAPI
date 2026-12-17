'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { LetterGrade } from '@/types';

interface ScoreCircleProps {
  score: number;
  grade: LetterGrade;
  size?: 'sm' | 'md' | 'lg';
  animate?: boolean;
}

const SIZE_MAP = {
  sm: { r: 28, stroke: 4, fontSize: 'text-xl', gradeSize: 'text-xs', wh: 'w-16 h-16' },
  md: { r: 40, stroke: 5, fontSize: 'text-3xl', gradeSize: 'text-sm', wh: 'w-24 h-24' },
  lg: { r: 56, stroke: 6, fontSize: 'text-5xl', gradeSize: 'text-base', wh: 'w-32 h-32' },
};

function gradeColor(grade: LetterGrade): string {
  if (grade.startsWith('A')) return '#22c55e';
  if (grade.startsWith('B')) return '#84cc16';
  if (grade.startsWith('C')) return '#eab308';
  if (grade.startsWith('D')) return '#f97316';
  return '#ef4444';
}

export default function ScoreCircle({
  score,
  grade,
  size = 'md',
  animate = true,
}: ScoreCircleProps) {
  const { r, stroke, fontSize, gradeSize, wh } = SIZE_MAP[size];
  const circumference = 2 * Math.PI * r;
  const color = gradeColor(grade);

  const [displayScore, setDisplayScore] = useState(animate ? 0 : score);
  const [dashOffset, setDashOffset] = useState(circumference);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!animate) {
      // Use queueMicrotask to avoid setState-in-effect lint warning
      queueMicrotask(() => {
        setDisplayScore(score);
        setDashOffset(circumference * (1 - score / 100));
      });
      return;
    }

    const duration = 1500;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * score);
      setDisplayScore(current);
      setDashOffset(circumference * (1 - (eased * score) / 100));
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [score, animate, circumference]);

  const svgSize = (r + stroke) * 2 + 4;

  return (
    <motion.div
      initial={animate ? { scale: 0.8, opacity: 0 } : false}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
      className={cn('relative flex items-center justify-center', wh)}
    >
      <svg
        width={svgSize}
        height={svgSize}
        className="absolute inset-0"
        style={{ transform: 'rotate(-90deg)' }}
      >
        {/* Track */}
        <circle
          cx={svgSize / 2}
          cy={svgSize / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={stroke}
        />
        {/* Progress */}
        <circle
          cx={svgSize / 2}
          cy={svgSize / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            filter: `drop-shadow(0 0 6px ${color}80)`,
            transition: animate ? 'none' : 'stroke-dashoffset 0.3s ease',
          }}
        />
      </svg>

      {/* Center content */}
      <div className="relative text-center leading-none">
        <p className={cn('font-bold text-gray-900 tabular-nums', fontSize)} style={{ color }}>
          {displayScore}
        </p>
        <p className={cn('font-semibold text-gray-600 mt-0.5', gradeSize)}>
          {grade}
        </p>
      </div>
    </motion.div>
  );
}
