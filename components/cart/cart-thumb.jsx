import { ProductPhoto } from "@/components/product/product-photo";
import { cn } from "@/lib/utils";

// Cart/checkout line ki tasveer: asli photo ho to wo, warna device illustration (purani saved carts mein image nahi hoti).
// Server aur client dono mein chalta hai (sirf CSS): hover par halki chamak ki patti guzarti hai.
export function CartThumb({ item, className }) {
  return (
    <span className="group/thumb relative block overflow-hidden rounded-xl ring-1 ring-border/60">
      <ProductPhoto
        product={{
          name: item.name,
          shape: item.shape,
          images: item.image ? [item.image] : [],
        }}
        colorHex={item.colorHex}
        label={item.name}
        className={cn(
          "transition-transform duration-500 group-hover/thumb:scale-105",
          className,
        )}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-white/25 opacity-0 transition-all duration-700 group-hover/thumb:left-full group-hover/thumb:opacity-100"
      />
    </span>
  );
}
