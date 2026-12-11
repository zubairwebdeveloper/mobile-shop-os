"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon, Monitor, Check, Palette } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const themes = [
  {
    value: "light",
    label: "Light",
    description: "Bright and clean",
    icon: Sun,
  },
  { value: "dark", label: "Dark", description: "Easy on the eyes", icon: Moon },
  {
    value: "system",
    label: "System",
    description: "Device preference",
    icon: Monitor,
  },
];

// Header ke baaki icons (ghost, 44px phone / 36px desktop) se match karta hai.
const TRIGGER = "group relative size-11 rounded-xl sm:size-9";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);

  const menuRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeTheme = themes.find((item) => item.value === theme) || themes[2];
  const activeIndex = themes.indexOf(activeTheme);
  const ActiveIcon = activeTheme.icon;

  // Sirf jab menu khula ho: bahar click / Escape sunein.
  useEffect(() => {
    if (!open) return;
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target))
        setOpen(false);
    }
    function handleEscape(event) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus(); // keyboard user ka focus wapas trigger par
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  // Menu khulte hi maujooda theme par focus.
  useEffect(() => {
    if (open) optionRefs.current[activeIndex]?.focus();
  }, [open, activeIndex]);

  if (!mounted) {
    return (
      <Button
        variant="ghost"
        size="icon"
        className={TRIGGER}
        aria-label="Change theme"
      >
        <Palette className="size-[18px]" aria-hidden="true" />
      </Button>
    );
  }

  const handleThemeChange = (value) => {
    setTheme(value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  // Radio group ki tarah: tir / Home / End se options ke beech chalein.
  function onOptionsKeyDown(e) {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[
      e.key
    ];
    const cur = optionRefs.current.findIndex(
      (el) => el === document.activeElement,
    );
    let next = null;
    if (step) next = (cur + step + themes.length) % themes.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = themes.length - 1;
    if (next === null) return;
    e.preventDefault();
    optionRefs.current[next]?.focus();
  }

  return (
    <div ref={menuRef} className="relative">
      {/* Theme Trigger */}
      <Button
        ref={triggerRef}
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Change theme (current: ${activeTheme.label})`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="theme-menu"
        onClick={() => setOpen((prev) => !prev)}
        className={TRIGGER}
      >
        <ActiveIcon
          key={theme}
          className="size-[18px] transition-all duration-300 group-hover:rotate-12 group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:rotate-0 motion-reduce:group-hover:scale-100"
          aria-hidden="true"
        />
      </Button>

      {/* Custom Theme Menu */}
      {open && (
        <div
          id="theme-menu"
          role="dialog"
          aria-label="Appearance"
          className="absolute top-[calc(100%+10px)] right-0 z-[100] w-[250px] max-w-[calc(100vw-1.5rem)] origin-top-right animate-in fade-in zoom-in-95 slide-in-from-top-2 duration-200 motion-reduce:animate-none"
        >
          <div className="overflow-hidden rounded-2xl border border-border/70 bg-popover p-2 text-popover-foreground shadow-2xl ring-1 ring-black/5">
            {/* Header */}
            <div className="px-3 py-3">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Palette className="size-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Appearance</p>
                  <p className="text-[11px] text-muted-foreground">
                    Customize your experience
                  </p>
                </div>
              </div>
            </div>

            <div className="mx-1 h-px bg-border" />

            {/* Theme Options */}
            <div
              role="radiogroup"
              aria-label="Theme"
              onKeyDown={onOptionsKeyDown}
              className="space-y-1 py-2"
            >
              {themes.map((item, i) => {
                const Icon = item.icon;
                const isActive =
                  theme === item.value || (!theme && item.value === "system");

                return (
                  <button
                    key={item.value}
                    ref={(el) => {
                      optionRefs.current[i] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    tabIndex={i === activeIndex ? 0 : -1}
                    onClick={() => handleThemeChange(item.value)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-200 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:transition-none",
                      isActive ? "bg-primary/10" : "hover:bg-accent",
                    )}
                  >
                    {/* Icon */}
                    <div
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-xl border transition-colors",
                        isActive
                          ? "border-primary/20 bg-primary/10 text-primary"
                          : "border-border bg-muted/60 text-muted-foreground",
                      )}
                    >
                      <Icon className="size-[17px]" aria-hidden="true" />
                    </div>

                    {/* Text */}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{item.label}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {item.description}
                      </p>
                    </div>

                    {/* Active indicator */}
                    {isActive && (
                      <Check
                        className="size-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mx-1 h-px bg-border" />

            {/* Current Theme */}
            <div className="flex items-center justify-between px-3 py-3">
              <span className="text-xs text-muted-foreground">
                Active theme
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[10px] font-medium capitalize">
                <ActiveIcon className="size-3" aria-hidden="true" />
                {activeTheme.label}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
