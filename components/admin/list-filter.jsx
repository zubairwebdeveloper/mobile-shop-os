"use client";

import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";

// Client-side search: rows ko `text(row)` ke against filter karta hai.
export function useListFilter(rows, text) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return needle ? rows.filter((r) => text(r).toLowerCase().includes(needle)) : rows;
  }, [rows, q, text]);
  const input = (
    <Input
      type="search"
      value={q}
      onChange={(e) => setQ(e.target.value)}
      placeholder="Search..."
      aria-label="Search list"
      className="max-w-xs"
    />
  );
  return { filtered, input };
}
