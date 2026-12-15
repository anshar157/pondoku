import React from 'react';
import { TemaLatar } from '../types';

export const SantriBackground: React.FC<{ tema: TemaLatar }> = ({ tema }) => {
  const strokeColor =
    tema === 'malam'
      ? '#34D399'
      : tema === 'kitab'
        ? '#B45309'
        : '#047857';
  const patternOpacity = tema === 'malam' ? 0.08 : tema === 'kitab' ? 0.07 : 0.06;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Subtle Islamic 8-point Star / Girih Lattice */}
      <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern
            id={`santri-girih-${tema}`}
            width="96"
            height="96"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M48 8L58 38L88 48L58 58L48 88L38 58L8 48L38 38Z"
              fill="none"
              stroke={strokeColor}
              strokeWidth="1.2"
              strokeOpacity={patternOpacity}
            />
            <rect
              x="24"
              y="24"
              width="48"
              height="48"
              fill="none"
              stroke={strokeColor}
              strokeWidth="0.9"
              strokeOpacity={patternOpacity * 0.85}
              transform="rotate(45 48 48)"
            />
            <circle
              cx="48"
              cy="48"
              r="8"
              fill="none"
              stroke={strokeColor}
              strokeWidth="0.9"
              strokeOpacity={patternOpacity}
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#santri-girih-${tema})`} />
      </svg>

      {/* Bottom Right Subtle Pesantren Dome & Crescent Silhouette */}
      <svg
        viewBox="0 0 360 220"
        className="absolute bottom-0 right-0 w-72 sm:w-96 opacity-[0.07] dark:opacity-[0.1]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M180 42C136 82 108 118 108 156V220H252V156C252 118 224 82 180 42Z"
          fill={strokeColor}
        />
        <rect x="64" y="132" width="32" height="88" fill={strokeColor} />
        <path d="M80 100L64 132H96L80 100Z" fill={strokeColor} />
        <rect x="264" y="132" width="32" height="88" fill={strokeColor} />
        <path d="M280 100L264 132H296L280 100Z" fill={strokeColor} />
        <path
          d="M316 32C303 32 292 43 292 56C292 69 303 80 316 80C322 80 327 78 331 74C321 75 312 67 312 56C312 45 321 37 331 38C327 34 322 32 316 32Z"
          fill={strokeColor}
        />
      </svg>
    </div>
  );
};
