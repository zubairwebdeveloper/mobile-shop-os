import { ProductImage } from "@/components/product/product-image";
import { cn } from "@/lib/utils";

// Asli photo (admin ka https link) ho to wo; warna device illustration. `src` explicit de sakte hain (gallery),
// warna product.images[0]. Plain <img>: koi next/image remote config nahi chahiye.
export function ProductPhoto({ product, src, colorHex, view, label, className }) {
  const url = src ?? product.images?.[0];
  if (url) {
    return (
      <div className={cn("relative grid aspect-square place-items-center overflow-hidden bg-muted/50", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={label || product.name} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="size-full object-contain" />
      </div>
    );
  }
  return <ProductImage shape={product.shape} color={colorHex ?? product.colors?.[0]?.hex ?? "#1a1a2e"} view={view} label={label || product.name} className={className} />;
}
