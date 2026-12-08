import { useState } from "react";

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackIcon?: string;
  fallbackLabel?: string;
  fallbackClassName?: string;
}

export function ResilientImage({
  src,
  alt,
  className = "",
  fallbackIcon = "pets",
  fallbackLabel,
  fallbackClassName = "bg-primary-fixed text-on-primary-fixed",
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center select-none ${fallbackClassName} ${className}`}
      >
        {fallbackLabel ? (
          <span className="font-bold text-xs">{fallbackLabel}</span>
        ) : (
          <span className="material-symbols-outlined material-symbols-filled text-[20px]">
            {fallbackIcon}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
