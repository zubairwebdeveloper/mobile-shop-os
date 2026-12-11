"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  MessageCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function SetupChecklist({ checklist, shopUrl }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(shopUrl);
      setCopied(true);
      toast.success("Shop link copied.");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Select the link and copy it manually.");
    }
  }

  // Pehla adhoora step "Next" ke taur par highlight hota hai.
  const nextId = checklist.items.find((i) => !i.done)?.id;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`Visit our shop: ${shopUrl}`)}`;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {!checklist.complete && (
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Get your shop ready</CardTitle>
            <CardDescription>
              {checklist.doneCount} of {checklist.total} steps done
            </CardDescription>
            <div
              className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label="Setup progress"
              aria-valuenow={checklist.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuetext={`${checklist.doneCount} of ${checklist.total} steps done`}
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-500 motion-reduce:transition-none"
                style={{ width: `${checklist.percent}%` }}
              />
            </div>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {checklist.items.map((i) => (
                <li key={i.id}>
                  <Link
                    href={i.href}
                    className="group/step flex items-center gap-3 py-3 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span
                      className={cn(
                        "grid size-6 shrink-0 place-items-center rounded-full border-2",
                        i.done
                          ? "border-primary bg-primary text-primary-foreground"
                          : i.id === nextId
                            ? "border-primary"
                            : "border-border",
                      )}
                    >
                      {i.done && <Check className="size-3.5" />}
                    </span>
                    <span className="flex-1">
                      <span
                        className={cn(
                          "block text-sm font-semibold",
                          i.done && "text-muted-foreground line-through",
                        )}
                      >
                        <span className="sr-only">
                          {i.done ? "Done: " : "To do: "}
                        </span>
                        {i.label}
                        {i.id === nextId && (
                          <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary no-underline">
                            Next
                          </span>
                        )}
                      </span>
                      {!i.done && (
                        <span className="block text-xs text-muted-foreground">
                          {i.hint}
                        </span>
                      )}
                    </span>
                    {!i.done && (
                      <ChevronRight
                        aria-hidden="true"
                        className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover/step:translate-x-0.5 motion-reduce:transition-none"
                      />
                    )}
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
          <CardDescription>
            {checklist.complete
              ? "Your shop is set up. Share the link on WhatsApp, Facebook and your business card."
              : "Share it on WhatsApp, Facebook and your business card."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="rounded-xl bg-muted px-3 py-2 font-mono text-sm break-all">
            {shopUrl}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={copy}>
              {copied ? (
                <Check className="size-4" />
              ) : (
                <Copy className="size-4" />
              )}{" "}
              {copied ? "Copied" : "Copy link"}
            </Button>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "outline" })}
            >
              <MessageCircle className="size-4" /> Share on WhatsApp
            </a>
            <a
              href={shopUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "outline" })}
            >
              <ExternalLink className="size-4" /> Open shop
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
