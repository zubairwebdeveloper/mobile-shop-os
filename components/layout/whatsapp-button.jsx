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
}) {
  const site = useSite();

  const digits = String(site?.whatsapp ?? "").replace(/\D/g, "");

  if (digits.length < 8) return null;

  const defaultMessage =
    message || `Hi ${site?.name || "there"}, I have a question.`;

  const whatsappUrl = `https://wa.me/${digits}?text=${encodeURIComponent(defaultMessage)}`;

  const positionClasses =
    position === "left" ? "left-4 sm:left-6" : "right-4 sm:right-6";

  return (
    <div
      className={cn(
        "group fixed z-[60] flex flex-col items-center",
        positionClasses,
        className,
      )}
    >
      {/* Tooltip */}
      {showTooltip && (
        <div className="pointer-events-none absolute bottom-full mb-3 translate-y-1 whitespace-nowrap rounded-xl border bg-background px-3 py-2 text-xs font-semibold text-foreground opacity-0 shadow-xl transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
          <div className="flex items-center gap-2">
            <MessageCircle className="size-3.5 text-[#25D366]" />
            Chat with us on WhatsApp
          </div>
        </div>
      )}

      {/* Floating button */}
      <a
        href={whatsappUrl}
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
          "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#25D366]/30 focus-visible:ring-offset-2",
          "motion-reduce:transition-none",
        )}
      >
        {/* Pulse animation */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full bg-white/20 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />

        {/* Soft pulse */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full bg-[#25D366] opacity-30 animate-ping [animation-duration:3s] motion-reduce:hidden"
        />

        {/* Icon */}
        <FaWhatsapp className="relative z-10 size-6 sm:size-7" />
      </a>
    </div>
  );
}
