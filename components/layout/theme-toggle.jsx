"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon, Monitor, Check, Palette } from "lucide-react";

import { Button } from "@/components/ui/button";

const themes = [
  {
    value: "light",
    label: "Light",
    description: "Bright and clean",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Dark",
    description: "Easy on the eyes",
    icon: Moon,
  },
  {
    value: "system",
    label: "System",
    description: "Device preference",
    icon: Monitor,
  },
];

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);

  const menuRef = useRef(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  if (!mounted) {
    return (
      <Button
        variant="outline"
        size="icon"
        className="size-10 rounded-xl"
        aria-label="Change theme"
      >
        <Palette className="size-4" />
      </Button>
    );
  }

  const activeTheme = themes.find((item) => item.value === theme) || themes[2];
  const ActiveIcon = activeTheme.icon;

  const handleThemeChange = (value) => {
    setTheme(value);
    setOpen(false);
  };

  return (
    <div ref={menuRef} className="relative">
      {/* Theme Trigger */}
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Change theme"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="group relative size-10 overflow-hidden rounded-xl border-border/70 bg-background shadow-sm transition-all duration-300 hover:border-primary/50 hover:bg-accent hover:shadow-md"
      >
        <ActiveIcon
          key={theme}
          className="size-[18px] transition-all duration-300 group-hover:rotate-12 group-hover:scale-110"
        />

        <span className="absolute right-1 top-1 size-1.5 rounded-full bg-primary" />
      </Button>

      {/* Custom Theme Menu */}
      {open && (
        <div className="absolute right-0 top-[calc(100%+10px)] z-[100] w-[250px] origin-top-right animate-in fade-in zoom-in-95 slide-in-from-top-2 duration-200">
          <div className="overflow-hidden rounded-2xl border border-border/70 bg-popover p-2 text-popover-foreground shadow-2xl ring-1 ring-black/5">
            {/* Header */}
            <div className="px-3 py-3">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Palette className="size-4" />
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
            <div className="space-y-1 py-2">
              {themes.map((item) => {
                const Icon = item.icon;
                const isActive = theme === item.value;

                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => handleThemeChange(item.value)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-200 ${
                      isActive ? "bg-primary/10" : "hover:bg-accent"
                    }`}
                  >
                    {/* Icon */}
                    <div
                      className={`flex size-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                        isActive
                          ? "border-primary/20 bg-primary/10 text-primary"
                          : "border-border bg-muted/60 text-muted-foreground"
                      }`}
                    >
                      <Icon className="size-[17px]" />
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
                      <Check className="size-4 shrink-0 text-primary" />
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
                <ActiveIcon className="size-3" />
                {activeTheme.label}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
