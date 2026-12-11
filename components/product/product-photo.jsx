"use client";

import { useEffect, useState } from "react";
import { ProductImage } from "@/components/product/product-image";
import { cn } from "@/lib/utils";

// Asli photo (admin ka https link) ho to wo; warna device illustration. `src` explicit de sakte hain (gallery),
// warna product.images[0]. Plain <img>: koi next/image remote config nahi chahiye.
// Naya: load hone tak shimmer, photo ka link toot jaye to khud illustration par wapas, hover par halka zoom + shine.
// Props wohi hain, isliye server components se bhi waise hi use hota hai (sirf plain data jata hai).
export function ProductPhoto({
  product,
  src,
  colorHex,
  view,
  label,
  className,
}) {
  const url = src ?? product.images?.[0];
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  // Gallery mein thumbnail badle to state dobara shuru.
  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [url]);

  if (url && !failed) {
    return (
      <div
        className={cn(
          "group/photo relative grid aspect-square place-items-center overflow-hidden bg-muted/50",
          className,
        )}
      >
        {/* Shimmer: photo aane tak */}
        <div
          aria-hidden
          className={cn(
            "absolute inset-0 bg-gradient-to-r from-transparent via-foreground/[0.06] to-transparent transition-opacity duration-300 motion-safe:animate-pulse",
            loaded ? "opacity-0" : "opacity-100",
          )}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={label || product.name}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn(
            "relative size-full object-contain transition-all duration-500 ease-out",
            "motion-safe:group-hover:scale-[1.06] motion-safe:group-hover/photo:scale-[1.06]",
            loaded ? "opacity-100 blur-0" : "opacity-0 blur-sm",
          )}
        />
        {/* Kinaron par halka vignette taake photo card mein baith jaye */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 shadow-[inset_0_0_32px_rgb(0_0_0/0.06)]"
        />
        {/* Hover shine */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-0 motion-safe:group-hover/photo:translate-x-[460%] motion-safe:group-hover/photo:opacity-100 transition-all duration-700 ease-out"
        />
      </div>
    );
  }
  return (
    <ProductImage
      shape={product.shape}
      color={colorHex ?? product.colors?.[0]?.hex ?? "#1a1a2e"}
      view={view}
      label={label || product.name}
      className={className}
    />
  );
}
