import { Badge } from "@/components/ui/badge";
import { discountPercent, formatPrice } from "@/lib/utils/format";
import { cn } from "@/lib/utils";

// Server aur client dono mein chalta hai (sirf CSS). size: "sm" | "md" | "lg".
export function PriceTag({ price, compareAtPrice, size = "md", className }) {
  const off = discountPercent(price, compareAtPrice);
  const saved = off > 0 ? compareAtPrice - price : 0;
  return (
    <div
      className={cn(
        "group/price flex flex-wrap items-baseline gap-x-2 gap-y-1",
        className,
      )}
    >
      <span
        className={cn(
          "font-display font-bold tracking-tight tabular-nums transition-colors duration-300",
          off > 0 && "group-hover/price:text-primary",
          size === "lg"
            ? "text-3xl sm:text-4xl"
            : size === "sm"
              ? "text-base"
              : "text-lg",
        )}
      >
        {formatPrice(price)}
      </span>
      {off > 0 && (
        <>
          <span
            className={cn(
              "text-muted-foreground tabular-nums line-through decoration-destructive/50",
              size === "lg" ? "text-base" : "text-xs",
            )}
          >
            {formatPrice(compareAtPrice)}
          </span>
          <Badge
            variant="mint"
            className="origin-left transition-transform duration-300 group-hover/price:scale-110"
          >
            {off}% off
          </Badge>
          {size === "lg" && saved > 0 && (
            <span className="basis-full text-sm font-medium text-accent">
              You save {formatPrice(saved)}
            </span>
          )}
        </>
      )}
    </div>
  );
}
