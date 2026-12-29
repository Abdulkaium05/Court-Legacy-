import React, { useEffect, useState } from 'react';
import { isValidImageUrl } from '../firebase';

interface AvatarImageProps {
  src?: string | null;
  alt: string;
  sizeClass?: string;
  textClass?: string;
  roundedClass?: string;
  className?: string;
}

export const AvatarImage: React.FC<AvatarImageProps> = ({
  src,
  alt,
  sizeClass = 'w-12 h-12',
  textClass = 'text-lg',
  roundedClass = 'rounded-2xl',
  className = '',
}) => {
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setErrored(false);
  }, [src]);

  const valid = isValidImageUrl(src) && !errored;
  const initial = (alt.trim() || '?').slice(0, 1).toUpperCase();

  if (valid) {
    return (
      <img
        src={src!.trim()}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setErrored(true)}
        className={`${sizeClass} ${roundedClass} object-cover border border-purple-400/35 bg-[#120B21] shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} ${roundedClass} bg-gradient-to-br from-purple-700 to-purple-950 border border-purple-400/40 flex items-center justify-center font-bold text-white shrink-0 ${textClass} ${className}`}
      aria-label={alt}
    >
      {initial}
    </div>
  );
};
