/** An uploaded image, or a soft branded block when there isn't one yet. */
export function ImageOrPlaceholder({ src, alt, className = "" }: { src: string | null | undefined; alt: string; className?: string }) {
  if (src) return <img src={src} alt={alt} className={`h-full w-full object-cover ${className}`} loading="lazy" decoding="async" />;
  return (
    <div
      role="img"
      aria-label={alt}
      className={`h-full w-full bg-[radial-gradient(120%_90%_at_20%_10%,color-mix(in_srgb,var(--c-accent)_35%,transparent),transparent_60%),linear-gradient(160deg,var(--c-deep),color-mix(in_srgb,var(--c-deep)_70%,var(--c-accent)))] ${className}`}
    />
  );
}
