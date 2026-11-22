"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function SetupChecklist({ checklist, shopUrl }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(shopUrl);
      setCopied(true);
      toast.success("Shop link copied.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Select the link and copy it manually.");
    }
  }
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {!checklist.complete && (
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Get your shop ready</CardTitle>
            <CardDescription>{checklist.doneCount} of {checklist.total} steps done</CardDescription>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Setup progress" aria-valuenow={checklist.percent} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${checklist.percent}%` }} />
            </div>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {checklist.items.map((i) => (
                <li key={i.id}>
                  <Link href={i.href} className="flex items-center gap-3 py-3 hover:text-primary">
                    <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border-2", i.done ? "border-primary bg-primary text-primary-foreground" : "border-border")}>
                      {i.done && <Check className="size-3.5" />}
                    </span>
                    <span className="flex-1">
                      <span className={cn("block text-sm font-semibold", i.done && "text-muted-foreground line-through")}>{i.label}</span>
                      {!i.done && <span className="block text-xs text-muted-foreground">{i.hint}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
      <Card className={checklist.complete ? "lg:col-span-3" : ""}>
        <CardHeader>
          <CardTitle className="text-base">Your shop link</CardTitle>
          <CardDescription>Share it on WhatsApp, Facebook and your business card.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="rounded-xl bg-muted px-3 py-2 font-mono text-sm break-all">{shopUrl}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={copy}>{copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Copied" : "Copy link"}</Button>
            <a href={shopUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}><ExternalLink className="size-4" /> Open shop</a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
