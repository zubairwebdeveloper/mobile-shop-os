import { ProductPhoto } from "@/components/product/product-photo";

// Cart/checkout line ki tasveer: asli photo ho to wo, warna device illustration (purani saved carts mein image nahi hoti).
export function CartThumb({ item, className }) {
  return (
    <ProductPhoto
      product={{ name: item.name, shape: item.shape, images: item.image ? [item.image] : [] }}
      colorHex={item.colorHex}
      label={item.name}
      className={className}
    />
  );
}
