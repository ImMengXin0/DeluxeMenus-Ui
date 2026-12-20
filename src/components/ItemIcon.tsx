import React, { useEffect, useMemo, useState } from 'react';
import { resolveMaterialInfo } from '../core/materials';

interface ItemIconProps {
  material: string;
  amount?: number;
  glint?: boolean;
  size?: number;
  showBadge?: boolean;
  useRemoteTextures?: boolean;
}

function decodeBaseheadSkinUrl(rawMaterial: string): string | null {
  const trimmed = rawMaterial.trim();
  const lower = trimmed.toLowerCase();

  if (lower.startsWith('texture-')) {
    const hash = trimmed.slice(8).trim();
    if (/^[a-f0-9]{32,80}$/i.test(hash)) {
      return `https://textures.minecraft.net/texture/${hash}`;
    }
    return null;
  }

  if (lower.startsWith('basehead-')) {
    const b64 = trimmed.slice(9).trim();
    if (!b64) return null;
    try {
      const normalized = b64.replace(/-/g, '+').replace(/_/g, '/');
      const decoded = atob(normalized);
      const parsed = JSON.parse(decoded) as {
        textures?: { SKIN?: { url?: string } };
      };
      const url = parsed.textures?.SKIN?.url;
      if (url && typeof url === 'string' && url.includes('textures.minecraft.net')) {
        return url.replace(/^http:\/\//i, 'https://');
      }
    } catch {
      return null;
    }
  }

  return null;
}

function resolvePlayerAvatarUrl(rawMaterial: string): string | null {
  const trimmed = rawMaterial.trim();
  if (!trimmed.toLowerCase().startsWith('head-')) return null;
  const playerName = trimmed.slice(5).trim();
  if (!playerName || playerName.includes('%') || playerName.includes('{')) return null;
  if (!/^[a-zA-Z0-9_]{2,16}$/.test(playerName)) return null;
  return `https://mc-heads.net/avatar/${encodeURIComponent(playerName)}/32`;
}

const SkinFacePreview: React.FC<{
  skinUrl: string;
  size: number;
  onError: () => void;
}> = ({ skinUrl, size, onError }) => {
  const [isLegacy32, setIsLegacy32] = useState(false);

  return (
    <div
      className="relative overflow-hidden rounded-[2px] border border-black/40"
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
    >
      {/* Base face (8x8 at 8,8) */}
      <img
        src={skinUrl}
        alt="skin"
        loading="lazy"
        onLoad={(e) => {
          const img = e.currentTarget;
          setIsLegacy32(img.naturalHeight > 0 && img.naturalWidth / img.naturalHeight >= 1.9);
        }}
        onError={onError}
        draggable={false}
        className="max-w-none pointer-events-none absolute top-0 left-0"
        style={{
          width: `${size * 8}px`,
          height: isLegacy32 ? `${size * 4}px` : `${size * 8}px`,
          transform: `translate(-${size}px, -${size}px)`,
          imageRendering: 'pixelated',
        }}
      />
      {/* Hat overlay (8x8 at 40,8) */}
      <img
        src={skinUrl}
        alt=""
        loading="lazy"
        draggable={false}
        className="max-w-none pointer-events-none absolute top-0 left-0"
        style={{
          width: `${size * 8}px`,
          height: isLegacy32 ? `${size * 4}px` : `${size * 8}px`,
          transform: `translate(-${size * 5}px, -${size}px)`,
          imageRendering: 'pixelated',
        }}
      />
    </div>
  );
};

const FallbackSvg: React.FC<{
  color: string;
  shape: ReturnType<typeof resolveMaterialInfo>['fallbackShape'];
  size: number;
}> = ({ color, shape, size }) => {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none' };

  switch (shape) {
    case 'pane':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="16" rx="2" fill={color} fillOpacity="0.45" stroke={color} strokeWidth="2" />
          <path d="M7 7L10 10M15 14L17 16" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'gem':
      return (
        <svg {...common}>
          <polygon points="12,3 20,9 16,20 8,20 4,9" fill={color} stroke="#0F172A" strokeWidth="1.4" />
          <polygon points="12,3 16,9 12,15 8,9" fill="#FFFFFF" fillOpacity="0.35" />
        </svg>
      );
    case 'star':
      return (
        <svg {...common}>
          <polygon
            points="12,2 14.8,8.5 22,9.3 16.5,14 18.2,21 12,17.3 5.8,21 7.5,14 2,9.3 9.2,8.5"
            fill={color}
            stroke="#1E293B"
            strokeWidth="1.3"
          />
        </svg>
      );
    case 'sword':
      return (
        <svg {...common}>
          <path d="M19 3L10 12L12 14L21 5V3H19Z" fill={color} stroke="#0F172A" strokeWidth="1.2" />
          <path d="M7 11L13 17M8.5 15.5L4 20" stroke="#92400E" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'head':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="16" rx="2" fill={color} stroke="#1F2937" strokeWidth="1.5" />
          <rect x="7" y="10" width="3" height="2.5" fill="#1F2937" />
          <rect x="14" y="10" width="3" height="2.5" fill="#1F2937" />
          <rect x="9.5" y="14.5" width="5" height="2.5" fill="#78350F" />
        </svg>
      );
    case 'barrier':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" stroke="#EF4444" strokeWidth="2.6" fill="#7F1D1D" fillOpacity="0.35" />
          <line x1="6.5" y1="6.5" x2="17.5" y2="17.5" stroke="#EF4444" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'arrow':
      return (
        <svg {...common}>
          <path d="M5 12H19M19 12L13 6M19 12L13 18" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'compass':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" fill="#CBD5E1" stroke="#334155" strokeWidth="1.8" />
          <polygon points="12,5 14.5,12 12,19 9.5,12" fill="#EF4444" />
          <polygon points="12,12 14.5,12 12,19 9.5,12" fill="#1E293B" />
        </svg>
      );
    case 'clock':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" fill="#FACC15" stroke="#854D0E" strokeWidth="1.8" />
          <path d="M12 7.5V12L15.5 14" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'book':
      return (
        <svg {...common}>
          <rect x="5" y="3.5" width="14" height="17" rx="1.8" fill={color} stroke="#1F2937" strokeWidth="1.4" />
          <line x1="8" y1="3.5" x2="8" y2="20.5" stroke="#00000055" strokeWidth="1.5" />
          <line x1="10.5" y1="8.5" x2="16" y2="8.5" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1.4" />
          <line x1="10.5" y1="12" x2="16" y2="12" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1.4" />
        </svg>
      );
    case 'potion':
      return (
        <svg {...common}>
          <rect x="10" y="3" width="4" height="3" fill="#CBD5E1" />
          <path d="M9 6H15L17.5 11.5C18.8 14.5 16.8 20 12 20C7.2 20 5.2 14.5 6.5 11.5L9 6Z" fill={color} stroke="#1E293B" strokeWidth="1.4" />
        </svg>
      );
    case 'chest':
      return (
        <svg {...common}>
          <rect x="4" y="5" width="16" height="14" rx="1.5" fill={color} stroke="#451A03" strokeWidth="1.6" />
          <line x1="4" y1="10.5" x2="20" y2="10.5" stroke="#451A03" strokeWidth="1.6" />
          <rect x="10.5" y="9" width="3" height="3.5" fill="#FACC15" />
        </svg>
      );
    case 'light':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="5" fill="#FEF08A" />
          <path d="M12 2V5M12 19V22M2 12H5M19 12H22M4.9 4.9L7.1 7.1M16.9 16.9L19.1 19.1M19.1 4.9L16.9 7.1M7.1 16.9L4.9 19.1" stroke="#FDE047" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="16" rx="1.5" fill={color} stroke="#0F172A" strokeWidth="1.5" />
          <path d="M4 9H20" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="2" />
        </svg>
      );
  }
};

export const ItemIcon: React.FC<ItemIconProps> = ({
  material,
  amount,
  glint = false,
  size = 28,
  showBadge = true,
  useRemoteTextures = true,
}) => {
  const info = resolveMaterialInfo(material);
  const skinUrl = useMemo(() => decodeBaseheadSkinUrl(material), [material]);
  const avatarUrl = useMemo(() => resolvePlayerAvatarUrl(material), [material]);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [info.textureUrl, skinUrl, avatarUrl]);

  const showSkinFace = useRemoteTextures && Boolean(skinUrl) && !imgFailed;
  const showAvatar = useRemoteTextures && !showSkinFace && Boolean(avatarUrl) && !imgFailed;
  const showImg = useRemoteTextures && !showSkinFace && !showAvatar && Boolean(info.textureUrl) && !imgFailed;

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${glint ? 'mc-glint' : ''}`}
      style={{ width: size, height: size }}
    >
      {showSkinFace ? (
        <SkinFacePreview skinUrl={skinUrl!} size={size} onError={() => setImgFailed(true)} />
      ) : showAvatar ? (
        <img
          src={avatarUrl!}
          alt={info.raw}
          loading="lazy"
          onError={() => setImgFailed(true)}
          draggable={false}
          className="w-full h-full object-contain rounded-[2px] border border-black/40"
          style={{ imageRendering: 'pixelated' }}
        />
      ) : showImg ? (
        <img
          src={info.textureUrl}
          alt={info.raw}
          loading="lazy"
          onError={() => setImgFailed(true)}
          draggable={false}
          className="w-full h-full object-contain"
          style={{ imageRendering: 'pixelated' }}
        />
      ) : (
        <FallbackSvg color={info.fallbackColor} shape={info.fallbackShape} size={size} />
      )}

      {showBadge && info.sourceBadge && (
        <span className="absolute -top-1 -left-1 px-1 py-0 text-[8px] leading-tight font-bold rounded bg-purple-700/90 text-white border border-purple-300/40 pointer-events-none">
          {info.sourceBadge}
        </span>
      )}

      {amount !== undefined && amount > 1 && (
        <span
          className="absolute -bottom-0.5 -right-0.5 text-[11px] font-bold text-white leading-none pointer-events-none"
          style={{ textShadow: '1px 1px 0 #000, -1px 0 0 #000' }}
        >
          {amount}
        </span>
      )}
    </div>
  );
};
