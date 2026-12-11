"use client";

import Link from "next/link";
import { useBase } from "@/providers/tenant-provider";

// Next Link jo `/shop/<slug>` (path mode) mein har andar-ka raasta khud us shop ke base se jodta hai.
// Host mode (custom domain) mein base khali hota hai, to kuch nahi badalta. tel:, mailto:, http, #hash waise hi rehte hain.
export default function BaseLink({ href, ...props }) {
  const base = useBase();
  let out = href;
  if (base && typeof href === "string" && href.startsWith("/") && !href.startsWith("//")) {
    const already = href === base || href.startsWith(`${base}/`) || href.startsWith(`${base}?`) || href.startsWith(`${base}#`);
    if (!already) out = href === "/" ? base : `${base}${href}`;
  }
  return <Link href={out} {...props} />;
}
