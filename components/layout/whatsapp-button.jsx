"use client";

import { FaWhatsapp } from "react-icons/fa";
import { MessageCircle } from "lucide-react";

import { useSite } from "@/providers/tenant-provider";
import { cn } from "@/lib/utils";

export function WhatsAppButton({
  className,
  position = "right",
  message,
  size = "size-14",
  showTooltip = true,
  includePage = true, // message ke saath maujooda page ka link bhejo (product page se aaye to shop ko pata chale)
}) {
  const site = useSite();

  const digits = String(site?.whatsapp ?? "").replace(/\D/g, "");

  if (digits.length < 8) return null;

  const defaultMessage =
    message || `Hi ${site?.name || "there"}, I have a question.`;

  const whatsappUrl = `https://wa.me/${digits}?text=${encodeURIComponent(defaultMessage)}`;

  const positionClasses =
    position === "left" ? "left-4 sm:left-6" : "right-4 sm:right-6";

  // Click par hi page ka link jodte hain (render mein window use karne se hydration mismatch hota).
  function handleClick(e) {
    if (!includePage || message) return;
    e.currentTarget.href = `https://wa.me/${digits}?text=${encodeURIComponent(
      `${defaultMessage}\n\n${window.location.href}`,
    )}`;
  }

  return (
    // z-40: baaki floating buttons jaisa; dialogs/menus (z-50) ke neeche rehta hai.
    <div
      className={cn(
        "group fixed z-40 flex flex-col items-center",
        positionClasses,
        className,
      )}
    >
      {/* Tooltip: button ke kinare se align (centered hota to screen se bahar kat jata). Keyboard focus par bhi dikhta hai. */}
      {showTooltip && (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute bottom-full mb-3 translate-y-1 rounded-xl border bg-background px-3 py-2 text-xs font-semibold whitespace-nowrap text-foreground opacity-0 shadow-xl transition-all duration-200 group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 motion-reduce:transition-none",
            position === "left" ? "left-0" : "right-0",
          )}
        >
          <div className="flex items-center gap-2">
            <MessageCircle className="size-3.5 text-[#25D366]" />
            Chat with us on WhatsApp
          </div>
        </div>
      )}

      <div className="relative">
        {/* Attention ring: anchor ke BAHAR (overflow-hidden isay kaat deta), sirf 3 baar pulse. */}
        <span
          aria-hidden="true"
          style={{ animationDuration: "2.5s", animationIterationCount: 3 }}
          className="pointer-events-none absolute inset-0 animate-ping rounded-full bg-[#25D366]/40 motion-reduce:hidden"
        />

        {/* Floating button */}
        <a
          href={whatsappUrl}
          onClick={handleClick}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Chat with ${site?.name || "us"} on WhatsApp`}
          title="Chat on WhatsApp"
          className={cn(
            "relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-[#25D366] text-white",
            size,
            "shadow-lg shadow-green-600/20",
            "transition-all duration-300 ease-out",
            "hover:scale-110 hover:bg-[#20bd5a] hover:shadow-xl hover:shadow-green-600/30",
            "active:scale-95",
            "focus-visible:ring-4 focus-visible:ring-[#25D366]/30 focus-visible:ring-offset-2 focus-visible:outline-none",
            "motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100",
          )}
        >
          {/* Hover par halka brighten */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full bg-white/20 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />

          {/* Icon */}
          <FaWhatsapp
            className="relative z-10 size-6 sm:size-7"
            aria-hidden="true"
          />
        </a>
      </div>
    </div>
  );
}
