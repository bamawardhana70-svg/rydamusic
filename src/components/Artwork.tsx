import React, { useState } from 'react';
import { Disc3, Pause, Play } from 'lucide-react';
import { buildCustomArtworkSvg } from '../utils/formatters';

interface ArtworkProps {
  src?: string;
  alt: string;
  className?: string;
  rounded?: string;
  isPlaying?: boolean;
  isActive?: boolean;
  onPlayClick?: (e: React.MouseEvent) => void;
  showPlayOverlay?: boolean;
  isCircular?: boolean;
}

export const Artwork: React.FC<ArtworkProps> = ({
  src,
  alt,
  className = 'w-12 h-12',
  rounded = 'rounded-xl',
  isPlaying = false,
  isActive = false,
  onPlayClick,
  showPlayOverlay = true,
  isCircular = false,
}) => {
  const [errored, setErrored] = useState(false);
  const fallbackSrc = buildCustomArtworkSvg(alt || 'Metrolist', '#2d3b66', '#141926');
  const effectiveSrc = !src || errored ? fallbackSrc : src;

  return (
    <div
      className={`relative overflow-hidden shrink-0 bg-[var(--m3-surface-container-high)] select-none group ${
        isCircular ? 'rounded-full' : rounded
      } ${className}`}
    >
      <img
        src={effectiveSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setErrored(true)}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
      {!src && (
        <div className="absolute inset-0 flex items-center justify-center text-[var(--m3-on-surface-variant)]">
          <Disc3 className="w-1/2 h-1/2 opacity-50" />
        </div>
      )}
      {showPlayOverlay && onPlayClick && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPlayClick(e);
          }}
          aria-label={isPlaying && isActive ? `Pause ${alt}` : `Play ${alt}`}
          className={`absolute inset-0 flex items-center justify-center transition-opacity duration-150 bg-black/40 ${
            isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
          }`}
        >
          <span className="w-9 h-9 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center shadow-lg">
            {isPlaying && isActive ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
          </span>
        </button>
      )}
    </div>
  );
};
