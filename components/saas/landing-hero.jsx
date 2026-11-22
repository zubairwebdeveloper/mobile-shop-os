"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, BadgeCheck, ShoppingBag, Smartphone, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function Mock() {
  const rows = [["iPhone 15 Pro", "Rs. 389,000", "Paid"], ["Galaxy S24", "Rs. 244,500", "Packed"], ["Redmi Note 13", "Rs. 62,000", "New"]];
  return (
    <div className="relative mx-auto w-full max-w-md" aria-hidden="true">
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-primary/25 via-accent/15 to-transparent blur-2xl" />
      <div className="rounded-3xl border bg-card p-5 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <p className="font-display text-sm font-semibold">Today</p>
          <Badge variant="mint"><TrendingUp /> +18%</Badge>
        </div>
        <div className="grid grid-cols-3 gap-3 text-center">
          {[["Orders", "24"], ["Revenue", "Rs. 1.2M"], ["Low stock", "3"]].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-muted/60 p-3">
              <p className="text-xs text-muted-foreground">{k}</p>
              <p className="mt-1 font-display text-lg font-bold">{v}</p>
            </div>
          ))}
        </div>
        <ul className="mt-4 divide-y text-sm">
          {rows.map(([n, p, s]) => (
            <li key={n} className="flex items-center gap-3 py-2.5">
              <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary"><Smartphone className="size-4" /></span>
              <span className="flex-1 font-medium">{n}</span>
              <span className="text-muted-foreground">{p}</span>
              <Badge variant="secondary">{s}</Badge>
            </li>
          ))}
        </ul>
      </div>
      <div className="absolute -bottom-5 -left-4 flex items-center gap-2 rounded-2xl border bg-card px-3 py-2 text-xs font-medium shadow-soft">
        <ShoppingBag className="size-4 text-primary" /> New order from your store
      </div>
    </div>
  );
}

export function LandingHero({ trialDays }) {
  const reduce = useReducedMotion();
  const fade = (d = 0) => (reduce ? {} : { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.55, delay: d } });
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-gradient-to-b from-primary/10 to-transparent" />
      <div className="container-page grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
        <div>
          <motion.div {...fade(0)}>
            <Badge variant="mint"><BadgeCheck /> {trialDays}-day free trial · no card needed</Badge>
          </motion.div>
          <motion.h1 {...fade(0.08)} className="mt-5 text-4xl font-extrabold leading-[1.08] sm:text-5xl lg:text-6xl">
            Your mobile shop, <span className="text-gradient-brand">online in minutes</span>
          </motion.h1>
          <motion.p {...fade(0.16)} className="mt-5 max-w-xl text-lg text-muted-foreground">
            Get your own storefront and a complete back office: products, orders, IMEI devices, warranties, repairs, coupons and an AI assistant.
          </motion.p>
          <motion.div {...fade(0.24)} className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup" className={cn(buttonVariants({ size: "lg" }))}>Create your shop <ArrowRight /></Link>
            <a href="#pricing" className={cn(buttonVariants({ size: "lg", variant: "outline" }))}>See pricing</a>
          </motion.div>
        </div>
        <motion.div {...fade(0.2)}><Mock /></motion.div>
      </div>
    </section>
  );
}
