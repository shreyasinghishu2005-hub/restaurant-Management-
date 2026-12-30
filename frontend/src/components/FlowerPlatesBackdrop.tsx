'use client';

import React from 'react';

function FloralPorcelainPlate({
  size = 340,
  petalColor = '#fda4af',
  petalAccent = '#fb7185',
  rimColor = '#fef3c7',
  leafColor = '#6ee7b7',
  className = '',
}: {
  size?: number;
  petalColor?: string;
  petalAccent?: string;
  rimColor?: string;
  leafColor?: string;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 320 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <radialGradient id={`plateGrad-${petalColor}`} cx="50%" cy="42%" r="55%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
          <stop offset="58%" stopColor="#f8fafc" stopOpacity="0.72" />
          <stop offset="88%" stopColor="#e2e8f0" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#94a3b8" stopOpacity="0.28" />
        </radialGradient>
        <radialGradient id={`wellGrad-${petalColor}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff1f2" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#e2e8f0" stopOpacity="0.45" />
        </radialGradient>
      </defs>

      {/* Outer translucent porcelain plate shadow & rim */}
      <circle cx="160" cy="160" r="152" fill={`url(#plateGrad-${petalColor})`} />
      <circle cx="160" cy="160" r="149" stroke={rimColor} strokeWidth="2.5" strokeOpacity="0.75" />
      <circle
        cx="160"
        cy="160"
        r="134"
        stroke={rimColor}
        strokeWidth="1.2"
        strokeDasharray="5 6"
        strokeOpacity="0.65"
      />

      {/* Scalloped floral rim ornament dots */}
      {Array.from({ length: 16 }).map((_, idx) => {
        const angle = (idx * Math.PI * 2) / 16;
        const x = 160 + Math.cos(angle) * 141;
        const y = 160 + Math.sin(angle) * 141;
        return <circle key={idx} cx={x} cy={y} r="2.8" fill={petalAccent} fillOpacity="0.55" />;
      })}

      {/* Inner porcelain dish well */}
      <circle cx="160" cy="160" r="102" fill={`url(#wellGrad-${petalColor})`} stroke="#ffffff" strokeOpacity="0.65" strokeWidth="1.5" />
      <circle cx="160" cy="160" r="95" stroke={petalAccent} strokeOpacity="0.28" strokeWidth="1" />

      {/* Botanical sage & rosemary leaves radiating inside the plate */}
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 160 160)`}>
          <path
            d="M160 160 C180 128, 218 118, 232 134 C216 150, 188 158, 160 160 Z"
            fill={leafColor}
            fillOpacity="0.48"
          />
          <path
            d="M160 160 C145 125, 118 115, 108 132 C122 146, 144 156, 160 160 Z"
            fill={leafColor}
            fillOpacity="0.32"
          />
        </g>
      ))}

      {/* Outer ring of large flower petals */}
      {Array.from({ length: 10 }).map((_, idx) => {
        const deg = idx * 36;
        return (
          <g key={deg} transform={`rotate(${deg} 160 160)`}>
            <path
              d="M160 160 C138 115, 142 74, 160 66 C178 74, 182 115, 160 160 Z"
              fill={petalColor}
              fillOpacity="0.82"
              stroke="#ffffff"
              strokeOpacity="0.55"
              strokeWidth="1"
            />
          </g>
        );
      })}

      {/* Inner layered blossom petals */}
      {Array.from({ length: 8 }).map((_, idx) => {
        const deg = idx * 45 + 22.5;
        return (
          <g key={deg} transform={`rotate(${deg} 160 160)`}>
            <path
              d="M160 160 C144 130, 148 98, 160 92 C172 98, 176 130, 160 160 Z"
              fill={petalAccent}
              fillOpacity="0.72"
              stroke="#fff1f2"
              strokeOpacity="0.65"
              strokeWidth="0.9"
            />
          </g>
        );
      })}

      {/* Golden saffron stamen center */}
      <circle cx="160" cy="160" r="22" fill="#fde68a" fillOpacity="0.92" />
      <circle cx="160" cy="160" r="14" fill="#f59e0b" fillOpacity="0.85" />
      {Array.from({ length: 12 }).map((_, idx) => {
        const angle = (idx * Math.PI * 2) / 12;
        const x = 160 + Math.cos(angle) * 26;
        const y = 160 + Math.sin(angle) * 26;
        return <circle key={idx} cx={x} cy={y} r="2.2" fill="#fef08a" fillOpacity="0.9" />;
      })}
    </svg>
  );
}

export function FlowerPlatesBackdrop() {
  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none">
      {/* Base botanical evening-glass gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 18% 12%, rgba(52, 211, 153, 0.16), transparent 42%), radial-gradient(circle at 82% 18%, rgba(251, 113, 133, 0.18), transparent 45%), radial-gradient(circle at 50% 85%, rgba(245, 158, 11, 0.2), transparent 55%), linear-gradient(180deg, #071210 0%, #0d1f1b 48%, #161321 100%)',
        }}
      />

      {/* Special diagonal frosted glass prism light beams */}
      <div
        className="absolute -top-24 -left-24 w-[65vw] h-[420px] rotate-[-18deg] opacity-30"
        style={{
          background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.14), transparent)',
          filter: 'blur(36px)',
        }}
      />
      <div
        className="absolute top-1/3 right-[-10%] w-[55vw] h-[340px] rotate-[16deg] opacity-25"
        style={{
          background: 'linear-gradient(90deg, transparent, rgba(253,164,175,0.22), transparent)',
          filter: 'blur(44px)',
        }}
      />

      {/* Drifting flower petals descending downwards toward the plates */}
      <div className="absolute inset-x-0 top-12 bottom-32">
        {[
          { left: '12%', top: '18%', delay: '0s', rot: '22deg', color: '#fda4af' },
          { left: '28%', top: '34%', delay: '2.2s', rot: '-18deg', color: '#fde68a' },
          { left: '54%', top: '22%', delay: '1.1s', rot: '40deg', color: '#fbcfe8' },
          { left: '72%', top: '42%', delay: '3.4s', rot: '-35deg', color: '#a7f3d0' },
          { left: '86%', top: '25%', delay: '0.7s', rot: '14deg', color: '#fda4af' },
          { left: '40%', top: '56%', delay: '4.1s', rot: '-12deg', color: '#fecdd3' },
        ].map((p, idx) => (
          <svg
            key={idx}
            width="28"
            height="28"
            viewBox="0 0 32 32"
            className="absolute animate-petal"
            style={{ left: p.left, top: p.top, animationDelay: p.delay }}
          >
            <path
              d="M16 3 C23 9, 25 21, 16 29 C7 21, 9 9, 16 3 Z"
              fill={p.color}
              fillOpacity="0.48"
              transform={`rotate(${p.rot} 16 16)`}
            />
          </svg>
        ))}
      </div>

      {/* Downward-Cascading Floral Porcelain Plates anchored along the lower horizon */}
      <div className="absolute inset-x-0 bottom-0 h-[430px] flex items-end justify-center">
        {/* Soft luminous porcelain reflection aura beneath the plates */}
        <div
          className="absolute bottom-[-80px] inset-x-0 h-[340px]"
          style={{
            background:
              'radial-gradient(ellipse at 50% 90%, rgba(253, 164, 175, 0.24), rgba(110, 231, 183, 0.12) 45%, transparent 72%)',
            filter: 'blur(24px)',
          }}
        />

        {/* Far-left descending floral plate */}
        <div className="absolute -left-24 -bottom-24 opacity-60 animate-plate-slow">
          <FloralPorcelainPlate
            size={360}
            petalColor="#fbcfe8"
            petalAccent="#f472b6"
            rimColor="#fde68a"
            leafColor="#6ee7b7"
          />
        </div>

        {/* Mid-left lower plate */}
        <div className="absolute left-[14%] -bottom-32 opacity-75">
          <FloralPorcelainPlate
            size={300}
            petalColor="#fde68a"
            petalAccent="#f59e0b"
            rimColor="#fef3c7"
            leafColor="#34d399"
          />
        </div>

        {/* Center hero cascading flower plate */}
        <div className="relative -bottom-28 opacity-85 animate-plate-slow">
          <FloralPorcelainPlate
            size={410}
            petalColor="#fda4af"
            petalAccent="#fb7185"
            rimColor="#fde68a"
            leafColor="#6ee7b7"
          />
        </div>

        {/* Mid-right lower plate */}
        <div className="absolute right-[13%] -bottom-32 opacity-70">
          <FloralPorcelainPlate
            size={310}
            petalColor="#c4b5fd"
            petalAccent="#a78bfa"
            rimColor="#fde68a"
            leafColor="#6ee7b7"
          />
        </div>

        {/* Far-right descending floral plate */}
        <div className="absolute -right-20 -bottom-20 opacity-65 animate-plate-slow">
          <FloralPorcelainPlate
            size={350}
            petalColor="#fecdd3"
            petalAccent="#e11d48"
            rimColor="#fef08a"
            leafColor="#34d399"
          />
        </div>
      </div>

      {/* Subtle frosted glass horizon veil so foreground content remains crisp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(7, 18, 16, 0.25) 0%, rgba(7, 18, 16, 0.12) 65%, rgba(7, 18, 16, 0.28) 100%)',
        }}
      />
    </div>
  );
}
