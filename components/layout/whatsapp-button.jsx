"use client";

import { FaWhatsapp } from "react-icons/fa";
import { useSite } from "@/providers/tenant-provider";
import { cn } from "@/lib/utils";

// Shop ka WhatsApp number ho to floating chat button (left-bottom; AI widget right mein hai).
export function WhatsAppButton({ className = "bottom-4 left-4" }) {
  const site = useSite();
  const digits = (site.whatsapp ?? "").replace(/\D/g, "");
  if (digits.length < 8) return null;
  return (
    <a
      href={`https://wa.me/${digits}?text=${encodeURIComponent(`Hi ${site.name}, I have a question.`)}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className={cn("fixed z-40 grid size-12 place-items-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none", className)}
    >
      <FaWhatsapp className="size-6" />
    </a>
  );
}
