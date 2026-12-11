"use client";

import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { withBase } from "@/lib/tenant/path-mode";
import { useBase } from "@/providers/tenant-provider";
import { formatDate } from "@/lib/utils/format";

// Category ke naam se fixed angle: har category ka apna rang-dhang, har baar wahi.
function angle(text) {
  let h = 0;
  for (const ch of String(text)) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return 120 + (h % 5) * 30;
}

export function PostCard({ post }) {
  const base = useBase();
  return (
    <Tilt3D className="rounded-2xl" max={5}>
      <Link
        href={withBase(base, `/blog/${post.slug}`)}
        className="group block h-full rounded-2xl focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <Card className="h-full gap-4 transition-all group-hover:shadow-glow">
          <div
            className="relative mx-6 grid aspect-[16/9] place-items-center overflow-hidden rounded-xl font-display text-2xl font-bold tracking-widest text-white/90"
            style={{
              backgroundImage: `linear-gradient(${angle(post.category)}deg, var(--primary), var(--accent))`,
            }}
          >
            <span
              aria-hidden="true"
              className="absolute -right-8 -top-8 size-32 rounded-full bg-white/15 blur-2xl transition-transform duration-700 group-hover:translate-x-4 group-hover:translate-y-4 group-hover:scale-125"
            />
            <span
              aria-hidden="true"
              className="absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-white/20 opacity-0 transition-all duration-700 group-hover:left-full group-hover:opacity-100"
            />
            <span
              className="relative transition-transform duration-500 group-hover:scale-110"
              style={{ transform: "translateZ(30px)" }}
            >
              {post.category.toUpperCase()}
            </span>
          </div>
          <CardHeader>
            <Badge variant="secondary">{post.category}</Badge>
            <CardTitle className="pt-1 text-xl leading-snug transition-colors group-hover:text-primary">
              <span className="relative">
                {post.title}
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 left-0 h-0.5 w-full origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover:scale-x-100"
                />
              </span>
            </CardTitle>
            <CardDescription>{post.excerpt}</CardDescription>
          </CardHeader>
          <CardContent className="mt-auto flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span>{formatDate(post.date)}</span>
            <span className="flex items-center gap-1">
              <Clock className="size-3.5" /> {post.readTime} min read
            </span>
            <span className="ml-auto flex items-center gap-1 font-semibold text-primary">
              Read
              <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1.5" />
            </span>
          </CardContent>
        </Card>
      </Link>
    </Tilt3D>
  );
}
