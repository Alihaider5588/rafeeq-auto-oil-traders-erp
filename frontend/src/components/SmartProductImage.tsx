import React, { useState } from 'react';
import { Droplet } from 'lucide-react';

interface SmartProductImageProps {
  src: string | null | undefined;
  alt: string;
  brand?: string;
  subtitle?: string;
  height?: number | string;
  iconSize?: number;
  forceContain?: boolean;
  onClick?: () => void;
}

/**
 * Automatically adapts how any product image renders inside fixed card or detail containers:
 * - Balanced/portrait-jug/landscape photos (aspect >= 0.65 && <= 1.85) fill edge-to-edge cleanly (cover)
 *   so there are zero awkward side borders.
 * - Extremely narrow tall bottles or panoramic banners automatically switch to clean white studio contain
 *   so no label or cap is cut off.
 * - Gracefully displays brand placeholder if no image or image fails to load.
 */
export const SmartProductImage: React.FC<SmartProductImageProps> = ({
  src,
  alt,
  brand,
  subtitle = 'Certified Lubricant',
  iconSize = 56,
  forceContain = false,
  onClick,
}) => {
  const [fitMode, setFitMode] = useState<'cover' | 'contain'>(forceContain ? 'contain' : 'cover');
  const [hasError, setHasError] = useState(false);

  const handleLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    if (forceContain) {
      setFitMode('contain');
      return;
    }
    const img = e.currentTarget;
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      const ratio = img.naturalWidth / img.naturalHeight;
      setFitMode(ratio >= 0.65 && ratio <= 1.85 ? 'cover' : 'contain');
    }
  };

  if (!src || hasError) {
    return (
      <div style={{ textAlign: 'center', padding: '20px', color: '#94a3b8' }}>
        <Droplet size={iconSize} color="#d97706" style={{ marginBottom: '8px', opacity: 0.85 }} />
        {brand && (
          <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#475569' }}>{brand}</div>
        )}
        <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{subtitle}</div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onLoad={handleLoad}
      onError={() => setHasError(true)}
      onClick={onClick}
      className="product-media-fg"
      style={{
        objectFit: fitMode,
        objectPosition: 'center',
        padding: fitMode === 'contain' ? '10px' : '0px',
        backgroundColor: '#ffffff',
        cursor: onClick ? 'pointer' : undefined,
      }}
    />
  );
};
