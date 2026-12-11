"use client";

import Link from "next/link";
import { useBase } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";

// Shop ka home (path-based mode mein /shop/<slug>, warna "/"). `path` do to us shop ka path (e.g. "/login").
export function HomeLink({ path = "/", ...props }) {
  const base = useBase();
  return <Link href={withBase(base, path)} {...props} />;
}
