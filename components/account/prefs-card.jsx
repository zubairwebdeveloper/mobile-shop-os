"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/features/auth/auth-provider";
import { useSite } from "@/providers/tenant-provider";
import { getUserProfile, updateUserProfile } from "@/services/firebase/users";

const DEFAULTS = { orderUpdates: true, promotions: false, whatsapp: false };
const ROWS = [
  ["orderUpdates", "Order & repair updates", "Notifications when your order, warranty or repair changes."],
  ["promotions", "Offers and promotions", "Occasional deals from the shop."],
  ["whatsapp", "WhatsApp contact", "Allow the shop to contact you on WhatsApp about your orders."],
];

export function PrefsCard() {
  const { user } = useAuth();
  const WHATSAPP_NUMBER = useSite().whatsapp;
  const [prefs, setPrefs] = useState(DEFAULTS);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    getUserProfile(user.uid).then((p) => alive && p?.prefs && setPrefs({ ...DEFAULTS, ...p.prefs })).catch(() => {});
    return () => { alive = false; };
  }, [user.uid]);

  async function toggle(key, value) {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    setBusy(true);
    try {
      await updateUserProfile(user.uid, { prefs: next });
    } catch {
      setPrefs(prefs);
      toast.error("Could not save your preference.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="text-base">Notification preferences</CardTitle>
        <CardDescription>Choose what you hear from us.</CardDescription>
      </CardHeader>
      <CardContent className="mt-4 space-y-4">
        {ROWS.filter(([k]) => k !== "whatsapp" || WHATSAPP_NUMBER).map(([key, label, desc]) => (
          <Field key={key} orientation="horizontal">
            <div className="flex-1">
              <FieldLabel htmlFor={`pref-${key}`}>{label}</FieldLabel>
              <FieldDescription>{desc}</FieldDescription>
            </div>
            <Switch id={`pref-${key}`} checked={prefs[key]} disabled={busy} onCheckedChange={(v) => toggle(key, v)} />
          </Field>
        ))}
      </CardContent>
    </Card>
  );
}
