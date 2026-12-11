"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/features/auth/auth-provider";
import { useSite } from "@/providers/tenant-provider";
import { getUserProfile, updateUserProfile } from "@/services/firebase/users";

const DEFAULTS = { orderUpdates: true, promotions: false, whatsapp: false };
const ROWS = [
  [
    "orderUpdates",
    "Order & repair updates",
    "Notifications when your order, warranty or repair changes.",
  ],
  ["promotions", "Offers and promotions", "Occasional deals from the shop."],
  [
    "whatsapp",
    "WhatsApp contact",
    "Allow the shop to contact you on WhatsApp about your orders.",
  ],
];

export function PrefsCard() {
  const { user } = useAuth();
  const WHATSAPP_NUMBER = useSite().whatsapp;
  const [prefs, setPrefs] = useState(DEFAULTS);
  const [loadState, setLoadState] = useState("loading"); // loading | ready | error
  const [savingKey, setSavingKey] = useState(null);

  useEffect(() => {
    let alive = true;
    setLoadState("loading");
    getUserProfile(user.uid)
      .then((p) => {
        if (!alive) return;
        if (p?.prefs) setPrefs({ ...DEFAULTS, ...p.prefs });
        setLoadState("ready");
      })
      .catch(() => alive && setLoadState("error"));
    return () => {
      alive = false;
    };
  }, [user.uid]);

  async function toggle(key, value) {
    const previous = prefs;
    setPrefs({ ...prefs, [key]: value });
    setSavingKey(key);
    try {
      await updateUserProfile(user.uid, { prefs: { ...prefs, [key]: value } });
      toast.success("Preference saved.");
    } catch {
      setPrefs(previous);
      toast.error("Could not save your preference.");
    } finally {
      setSavingKey(null);
    }
  }

  // Jab tak saved prefs load na hon (ya load fail ho), switches band: warna default values purani saved values par likh jati thin.
  const locked = loadState !== "ready" || savingKey !== null;

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="text-base">Notification preferences</CardTitle>
        <CardDescription>Choose what you hear from us.</CardDescription>
      </CardHeader>
      <CardContent className="mt-4 space-y-4">
        {loadState === "error" && (
          <p role="alert" className="text-sm text-destructive">
            Could not load your saved preferences. Please refresh the page to
            change them.
          </p>
        )}
        {ROWS.filter(([k]) => k !== "whatsapp" || WHATSAPP_NUMBER).map(
          ([key, label, desc]) => (
            <Field key={key} orientation="horizontal">
              <div className="flex-1">
                <FieldLabel htmlFor={`pref-${key}`}>{label}</FieldLabel>
                <FieldDescription>{desc}</FieldDescription>
              </div>
              {savingKey === key && (
                <Loader2
                  aria-hidden="true"
                  className="size-4 animate-spin text-muted-foreground"
                />
              )}
              <Switch
                id={`pref-${key}`}
                checked={!!prefs[key]}
                disabled={locked}
                onCheckedChange={(v) => toggle(key, v)}
              />
            </Field>
          ),
        )}
      </CardContent>
    </Card>
  );
}
