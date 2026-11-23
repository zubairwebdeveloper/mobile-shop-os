"use client";

import { useEffect, useRef, useState } from "react";
import { GitCompareArrows, Heart, MessageCircle, Minus, Plus, Share2, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { toast } from "sonner";
import { useSite } from "@/providers/tenant-provider";
import { useSelector } from "react-redux";
import { useShoppingActions } from "@/hooks/use-cart-actions";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { ProductPhoto } from "@/components/product/product-photo";
import { PriceTag } from "@/components/product/price-tag";
import { installmentOptions } from "@/lib/payments/installments";
import { formatPrice } from "@/lib/utils/format";
import { RatingStars } from "@/components/product/rating-stars";
import { formatStorage } from "@/lib/utils/format";
import { cn } from "@/lib/utils";
import { variantPrice } from "@/services/catalog";
import { prettifySlug } from "@/lib/catalog/taxonomy";
import { useHydrated } from "@/hooks/use-hydrated";

const VIEWS = [
  { id: "front", label: "Front view" },
  { id: "back", label: "Back view" },
  { id: "side", label: "Side view" },
];

function OptionGroup({ legend, options, value, onChange, format }) {
  if (options.length === 0) return null;
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              "h-10 rounded-lg border px-4 text-sm font-semibold transition-all focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
              value === o.value
                ? "border-primary bg-primary/10 text-primary"
                : "bg-card hover:border-primary/40",
            )}
          >
            {format(o.value)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function ProductDetail({ product }) {
  const [colorIndex, setColorIndex] = useState(0);
  const [ram, setRam] = useState(product.ramOptions[0]?.value ?? null);
  const [storage, setStorage] = useState(product.storageOptions[0]?.value ?? null);
  const [view, setView] = useState("front");
  const [zoom, setZoom] = useState(null);
  const [qty, setQty] = useState(1);
  const buyRef = useRef(null);
  const [buyVisible, setBuyVisible] = useState(true);
  const { addToCart, toggleWish, toggleComparison } = useShoppingActions();
  const ready = useHydrated();
  const wishedStored = useSelector((s) => s.wishlist.ids.includes(product.id));
  const slots = useSelector((s) => s.comparison.slots);
  const wished = ready && wishedStored;
  const compared = ready && slots.includes(product.id);
  const maxQty = Math.max(1, Math.min(product.stock, 10));

  const color = product.colors[colorIndex];
  const price = variantPrice(product, ram, storage);
  const gallery = product.images ?? [];
  const [imgIndex, setImgIndex] = useState(0);

  // Mobile: asli "Add to cart" screen se bahar jaye to neeche chipka hua buy bar dikhao.
  useEffect(() => {
    const el = buyRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setBuyVisible(e.isIntersecting), { rootMargin: "0px 0px -64px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };

  const stockText =
    product.stock <= 0 ? "Out of stock" : product.stock <= 5 ? `Only ${product.stock} left in stock` : "In stock";

  const site = useSite();
  const waDigits = String(site?.whatsapp ?? "").replace(/\D/g, "");
  const waLink = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(`Hi, I am interested in ${product.name}. Is it available?`)}`
    : null;
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: product.name, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied.");
      }
    } catch {
      /* user ne share cancel kiya */
    }
  }

  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
      {/* Gallery */}
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div
          className="relative cursor-zoom-in overflow-hidden rounded-3xl bg-muted/60"
          onMouseMove={onMove}
          onMouseLeave={() => setZoom(null)}
        >
          <div
            className="transition-transform duration-200 ease-out"
            style={
              zoom
                ? { transform: "scale(1.7)", transformOrigin: `${zoom.x}% ${zoom.y}%` }
                : { transform: "scale(1)" }
            }
          >
            <ProductPhoto product={product} src={gallery.length ? gallery[imgIndex] : undefined} colorHex={color.hex} view={view} label={`${product.name} ${gallery.length ? `photo ${imgIndex + 1}` : `${view} view`}`} className="aspect-[5/6] bg-transparent" />
          </div>
          {product.badge && <Badge className="absolute top-4 left-4">{product.badge}</Badge>}
          <p className="pointer-events-none absolute right-4 bottom-4 hidden rounded-full bg-background/80 px-3 py-1 text-xs text-muted-foreground backdrop-blur lg:block">
            Hover to zoom
          </p>
        </div>
        {gallery.length > 1 && (
          <div className="mt-3 grid grid-cols-5 gap-2 sm:gap-3" role="group" aria-label="Product photos">
            {gallery.map((url, i) => (
              <button
                key={url}
                type="button"
                aria-pressed={imgIndex === i}
                aria-label={`Photo ${i + 1}`}
                onClick={() => setImgIndex(i)}
                className={cn(
                  "overflow-hidden rounded-xl border-2 transition-all focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                  imgIndex === i ? "border-primary" : "border-transparent hover:border-border",
                )}
              >
                <ProductPhoto product={product} src={url} label={`${product.name} photo ${i + 1}`} className="aspect-square" />
              </button>
            ))}
          </div>
        )}
        {gallery.length === 0 && (
          <div className="mt-4 grid grid-cols-3 gap-3" role="group" aria-label="Product views">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                aria-pressed={view === v.id}
                aria-label={v.label}
                onClick={() => setView(v.id)}
                className={cn(
                  "overflow-hidden rounded-xl border-2 transition-all focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                  view === v.id ? "border-primary" : "border-transparent hover:border-border",
                )}
              >
                <ProductPhoto product={product} colorHex={color.hex} view={v.id} label={v.label} className="aspect-square" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="space-y-6">
        <div>
          <p className="text-sm text-muted-foreground">
            {product.brandName || prettifySlug(product.brand)} &middot; {product.condition}
          </p>
          <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-balance sm:text-4xl">{product.name}</h2>
          <RatingStars rating={product.rating} count={product.reviewCount} className="mt-3" size="size-4" />
          {product.summary && <p className="mt-4 text-muted-foreground">{product.summary}</p>}
          {product.highlights.length > 0 && (
            <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              {product.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <PriceTag price={price} compareAtPrice={product.compareAtPrice && product.compareAtPrice + (price - product.basePrice)} size="lg" />
          <p className={cn("mt-2 text-sm font-semibold", product.stock > 0 ? "text-accent" : "text-destructive")}>
            {stockText}
          </p>
          <InstallmentBox price={price} cfg={site.installments} />
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">
            Color: <span className="font-normal text-muted-foreground">{color.name}</span>
          </legend>
          <div className="flex flex-wrap gap-3">
            {product.colors.map((c, i) => (
              <button
                key={c.name}
                type="button"
                aria-label={c.name}
                aria-pressed={colorIndex === i}
                onClick={() => setColorIndex(i)}
                className={cn(
                  "size-9 rounded-full border-2 border-white shadow ring-offset-2 ring-offset-background transition-all focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:outline-none",
                  colorIndex === i ? "ring-2 ring-primary" : "ring-1 ring-border hover:ring-primary/50",
                )}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </fieldset>

        <OptionGroup legend="Storage" options={product.storageOptions} value={storage} onChange={setStorage} format={formatStorage} />
        <OptionGroup legend="RAM" options={product.ramOptions} value={ram} onChange={setRam} format={(v) => `${v}GB`} />

        <div ref={buyRef} className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-full border bg-card" role="group" aria-label="Quantity">
            <Button variant="ghost" size="icon" aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))}>
              <Minus />
            </Button>
            <span className="min-w-8 text-center font-semibold" aria-live="polite">
              {qty}
            </span>
            <Button variant="ghost" size="icon" aria-label="Increase quantity" disabled={qty >= maxQty || product.stock <= 0} onClick={() => setQty((q) => Math.min(maxQty, q + 1))}>
              <Plus />
            </Button>
          </div>
          <Button
            size="lg"
            className="flex-1 rounded-full sm:flex-none sm:px-10"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product, { colorIndex, ram, storage }, qty)}
          >
            <ShoppingBag /> Add to cart
          </Button>
          <Button
            size="lg"
            variant="outline"
            aria-pressed={wished}
            aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
            onClick={() => toggleWish(product, wished)}
          >
            <Heart className={cn(wished && "fill-destructive text-destructive")} /> {wished ? "Saved" : "Wishlist"}
          </Button>
          {(product.category === "smartphones" || product.shape === "phone") && (
            <Button
              size="lg"
              variant="outline"
              aria-pressed={compared}
              onClick={() => toggleComparison(product, slots)}
              className={cn(compared && "border-primary text-primary")}
            >
              <GitCompareArrows /> {compared ? "In comparison" : "Compare"}
            </Button>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          {waLink && (
            <a href={waLink} target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: "outline" }))}>
              <MessageCircle className="size-4" /> Ask on WhatsApp
            </a>
          )}
          <Button type="button" variant="outline" onClick={share}>
            <Share2 className="size-4" /> Share
          </Button>
        </div>

        <ul className="grid gap-3 rounded-2xl border bg-card p-4 text-sm sm:grid-cols-3">
          <li className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-accent" /> {product.warranty || "Warranty included"}
          </li>
          <li className="flex items-center gap-2">
            <Truck className="size-4 text-accent" /> Track your order online
          </li>
          {waLink && (
            <li className="flex items-center gap-2">
              <MessageCircle className="size-4 text-accent" /> Support on WhatsApp
            </li>
          )}
        </ul>
      </div>

      {/* Mobile sticky buy bar */}
      {!buyVisible && product.stock > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 border-t bg-background/95 px-4 py-2.5 backdrop-blur-lg animate-in slide-in-from-bottom-4 md:bottom-0 lg:hidden">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-muted-foreground">{product.name}</p>
              <p className="font-display text-lg leading-tight font-bold">{formatPrice(price)}</p>
            </div>
            <Button className="rounded-full px-6" onClick={() => addToCart(product, { colorIndex, ram, storage }, qty)}>
              <ShoppingBag /> Add to cart
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function InstallmentBox({ price, cfg }) {
  const options = installmentOptions(price, cfg);
  if (options.length === 0) return null;
  return (
    <div className="mt-4 rounded-2xl border bg-muted/40 p-4">
      <p className="text-sm font-semibold">
        Pay in installments, from <span className="text-primary">{formatPrice(Math.min(...options.map((o) => o.monthly)))}</span> / month
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-3">
        {options.map((o) => (
          <li key={o.months} className="rounded-xl border bg-card p-3 text-center">
            <p className="font-heading text-lg font-extrabold">{formatPrice(o.monthly)}</p>
            <p className="text-xs text-muted-foreground">for {o.months} months</p>
            <p className="mt-1 text-[11px] text-muted-foreground">Total {formatPrice(o.total)}</p>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">Estimate only. Contact the shop to apply; approval and terms are set by the shop.</p>
    </div>
  );
}
