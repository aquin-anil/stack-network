import React, { useState } from 'react';
import { sanitizeSafeUrl } from '../utils/networkLogic';

export const StackCloudMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path d="M16 3L28 9.5V22.5L16 29L4 22.5V9.5L16 3Z" fill="#101827" stroke="#6366F1" strokeWidth="1.5" />
    <path d="M16 3L28 9.5L16 16L4 9.5L16 3Z" fill="#6366F1" fillOpacity="0.28" />
    <path d="M16 16L28 9.5V22.5L16 29V16Z" fill="#06B6D4" fillOpacity="0.2" />
    <path d="M16 9L22 12.25V18.75L16 22L10 18.75V12.25L16 9Z" fill="#06B6D4" />
  </svg>
);

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const SKIN_TONES = ['#F1C27D', '#E0AC69', '#C68642', '#8D5524', '#F5CBA7'];
const HAIR_COLORS = ['#1E293B', '#3B2F2F', '#7C2D12', '#4C1D95', '#0F766E', '#CA8A04'];
const EYE_COLORS = ['#6366F1', '#06B6D4', '#22C55E', '#3B82F6', '#F59E0B'];

export const MinecraftAvatarHead: React.FC<{
  username: string;
  avatarUrl?: string;
  size?: number;
  className?: string;
}> = ({ username, avatarUrl, size = 48, className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const safeAvatar = sanitizeSafeUrl(avatarUrl);

  if (safeAvatar && !imgFailed) {
    return (
      <img
        src={safeAvatar}
        alt={`${username} avatar`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setImgFailed(true)}
        style={{ width: size, height: size }}
        className={`rounded-md object-cover border border-white/10 shrink-0 ${className}`}
      />
    );
  }

  const seed = hashString(username || 'StackPlayer');
  const skin = SKIN_TONES[seed % SKIN_TONES.length];
  const hair = HAIR_COLORS[(seed >>> 4) % HAIR_COLORS.length];
  const eye = EYE_COLORS[(seed >>> 8) % EYE_COLORS.length];
  const hasHeadband = (seed >>> 12) % 3 === 0;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      role="img"
      aria-label={`${username} Minecraft head avatar`}
      className={`rounded-md border border-white/10 shrink-0 bg-[#101827] ${className}`}
    >
      <rect width="8" height="8" fill={skin} />
      <rect x="0" y="0" width="8" height="2" fill={hair} />
      <rect x="0" y="2" width="1" height="2" fill={hair} />
      <rect x="7" y="2" width="1" height="2" fill={hair} />
      {hasHeadband && <rect x="0" y="2" width="8" height="1" fill={eye} opacity="0.85" />}
      <rect x="1" y="4" width="1" height="1" fill="#F8FAFC" />
      <rect x="2" y="4" width="1" height="1" fill={eye} />
      <rect x="5" y="4" width="1" height="1" fill={eye} />
      <rect x="6" y="4" width="1" height="1" fill="#F8FAFC" />
      <rect x="3" y="5" width="2" height="1" fill="#0F172A" opacity="0.22" />
      <rect x="2" y="6" width="4" height="1" fill="#0F172A" opacity="0.3" />
    </svg>
  );
};

export const ResilientBanner: React.FC<{
  src?: string;
  alt: string;
  title: string;
  subtitle?: string;
  className?: string;
}> = ({ src, alt, title, subtitle, className = 'w-full h-48' }) => {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeSafeUrl(src);

  if (safeSrc && !failed) {
    return (
      <img
        src={safeSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-[#101827] flex flex-col justify-end p-5 ${className}`}
      role="img"
      aria-label={alt}
    >
      <svg
        className="absolute inset-0 w-full h-full opacity-20"
        viewBox="0 0 120 80"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <pattern id="voxelGrid" width="12" height="12" patternUnits="userSpaceOnUse">
            <path d="M 12 0 L 0 0 0 12" fill="none" stroke="#6366F1" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="120" height="80" fill="url(#voxelGrid)" />
        <polygon points="88,16 108,26 108,48 88,58 68,48 68,26" fill="#06B6D4" fillOpacity="0.2" />
      </svg>
      <div className="relative z-10">
        <p className="font-display text-lg font-bold text-[#F8FAFC]">{title}</p>
        {subtitle && <p className="text-xs text-[#94A3B8] mt-1">{subtitle}</p>}
      </div>
    </div>
  );
};
