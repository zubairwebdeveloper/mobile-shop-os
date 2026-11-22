import { calcTotals, validateCoupon } from "@/lib/cart/pricing";
import { variantPrice } from "@/services/catalog";

export class OrderError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

// Pure function (Firestore se alag): request + server-side product/coupon data -> order document.
//   products: Map(productId -> catalog product with stock)   coupon: Firestore coupon doc | null
export function buildOrder({ request, products, coupon, now = new Date() }) {
  const lines = [];
  const wanted = new Map(); // productId -> total qty (alag-alag variants ka jod)

  for (const it of request.items) {
    const product = products.get(it.productId);
    if (!product) throw new OrderError("PRODUCT_UNAVAILABLE", "A product in your cart is no longer available.", 409);

    const color = product.colors?.find((c) => c.name === it.colorName);
    if (!color) throw new OrderError("INVALID_VARIANT", `${product.name}: selected colour is not available.`);
    const ram = it.ram ?? product.ramOptions[0]?.value ?? null;
    const storage = it.storage ?? product.storageOptions[0]?.value ?? null;
    if (ram !== null && !product.ramOptions.some((o) => o.value === ram))
      throw new OrderError("INVALID_VARIANT", `${product.name}: selected RAM is not available.`);
    if (storage !== null && !product.storageOptions.some((o) => o.value === storage))
      throw new OrderError("INVALID_VARIANT", `${product.name}: selected storage is not available.`);

    wanted.set(product.id, (wanted.get(product.id) ?? 0) + it.qty);
    lines.push({
      key: `${product.id}:${color.name}:${ram ?? 0}:${storage ?? 0}`,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      shape: product.shape ?? "phone",
      colorName: color.name,
      colorHex: color.hex,
      ram,
      storage,
      unitPrice: variantPrice(product, ram, storage),
      qty: it.qty,
    });
  }

  for (const [id, qty] of wanted) {
    const p = products.get(id);
    if (p.stock < qty) {
      throw new OrderError(
        "OUT_OF_STOCK",
        p.stock > 0 ? `Only ${p.stock} of ${p.name} left in stock.` : `${p.name} is out of stock.`,
        409,
      );
    }
  }

  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  let appliedCoupon = null;
  if (request.couponCode) {
    const check = validateCoupon(request.couponCode, subtotal, coupon ? [coupon] : []);
    if (!check.ok) throw new OrderError("INVALID_COUPON", check.error);
    appliedCoupon = check.coupon;
  }

  const totals = calcTotals(lines, appliedCoupon);
  const ymd = now.toISOString().slice(0, 10).replaceAll("-", "");
  return {
    lines,
    wanted,
    totals,
    couponCode: appliedCoupon?.code ?? null,
    reference: `ZM-${ymd}-${referenceSuffix(request.clientRequestId)}`,
  };
}

// clientRequestId se deterministic 4-char suffix (retry par reference same rehta hai).
export function referenceSuffix(seed) {
  let h = 5381;
  for (let i = 0; i < seed.length; i++) h = ((h << 5) + h + seed.charCodeAt(i)) >>> 0;
  return h.toString(36).toUpperCase().padStart(4, "0").slice(-4);
}
