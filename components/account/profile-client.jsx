"use client";

import { useBase } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { updateProfile } from "firebase/auth";
import { Camera, Loader2, LogOut } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PrefsCard } from "@/components/account/prefs-card";
import { useAuth } from "@/features/auth/auth-provider";
import { signOutUser } from "@/features/auth/auth-service";
import { authErrorMessage } from "@/features/auth/auth-errors";
import { profileSchema } from "@/lib/validations/auth";
import {
  getUserProfile,
  ensureUserProfile,
  updateUserProfile,
} from "@/services/firebase/users";
import { uploadAvatar, validateAvatar } from "@/services/firebase/storage";

export function ProfileClient() {
  const router = useRouter();
  const base = useBase();
  const { user } = useAuth();
  const fileRef = useRef(null);
  const [photoURL, setPhotoURL] = useState(user.photoURL ?? null);
  const [uploading, setUploading] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { displayName: user.displayName ?? "", phone: "" },
  });
  const nameNow = watch("displayName");

  // Dependency `user.uid` hai, poora `user` nahi: Firebase ka user object badalne par (jaise naam save hone ke baad)
  // yeh effect dobara chal kar form ko reset karta aur adhoora likha hua mita deta tha.
  useEffect(() => {
    let alive = true;
    getUserProfile(user.uid)
      .then(async (p) => p ?? (await ensureUserProfile(user)))
      .then((p) => {
        if (!alive || !p) return;
        reset({
          displayName: p.displayName || user.displayName || "",
          phone: p.phone || "",
        });
        if (p.photoURL) setPhotoURL(p.photoURL);
      })
      .catch(() => toast.error("Could not load your profile."));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.uid, reset]);

  async function onSubmit({ displayName, phone }) {
    try {
      await updateUserProfile(user.uid, { displayName, phone: phone ?? "" });
      await updateProfile(user, { displayName });
      toast.success("Profile updated.");
      reset({ displayName, phone: phone ?? "" }); // ab "saved" state, Save button dobara band
    } catch (e) {
      toast.error(authErrorMessage(e));
    }
  }

  async function onAvatar(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const problem = validateAvatar(file);
    if (problem) return toast.error(problem);
    setUploading(true);
    try {
      const url = await uploadAvatar(user.uid, file);
      await updateUserProfile(user.uid, { photoURL: url });
      await updateProfile(user, { photoURL: url });
      setPhotoURL(url);
      toast.success("Photo updated.");
    } catch {
      toast.error("Could not upload the photo. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  async function signOut() {
    setSigningOut(true);
    try {
      await signOutUser();
      router.replace(withBase(base, "/"));
    } catch (e) {
      toast.error(authErrorMessage(e));
      setSigningOut(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <Card>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <CardHeader>
            <CardTitle>Your profile</CardTitle>
            <CardDescription>{user.email}</CardDescription>
          </CardHeader>
          <CardContent className="mt-5">
            <FieldGroup>
              <div className="flex items-center gap-4">
                <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-2xl font-bold">
                  {photoURL ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photoURL}
                      alt="Your profile photo"
                      className="size-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span aria-hidden="true">
                      {(nameNow || user.displayName || user.email || "?")
                        .trim()
                        .charAt(0)
                        .toUpperCase()}
                    </span>
                  )}
                </div>
                <div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={onAvatar}
                    aria-label="Upload profile photo"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                  >
                    {uploading ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Camera className="size-4" />
                    )}
                    {uploading ? "Uploading..." : "Change photo"}
                  </Button>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    JPG, PNG or WebP, under 2 MB.
                  </p>
                </div>
              </div>

              <Controller
                name="displayName"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="pf-name">Full name</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="pf-name"
                      autoComplete="name"
                      aria-invalid={fieldState.invalid}
                      disabled={isSubmitting}
                    />
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
              <Controller
                name="phone"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="pf-phone">Mobile number</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="pf-phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="0300 1234567"
                      aria-invalid={fieldState.invalid}
                      disabled={isSubmitting}
                    />
                    <FieldDescription>
                      Used to prefill checkout.
                    </FieldDescription>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
            </FieldGroup>
          </CardContent>
          <CardFooter className="mt-5 justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={signOut}
              disabled={signingOut || isSubmitting}
            >
              {signingOut ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <LogOut className="size-4" />
              )}{" "}
              Sign out
            </Button>
            <div className="flex items-center gap-3">
              {isDirty && !isSubmitting && (
                <span className="text-xs text-muted-foreground">
                  Unsaved changes
                </span>
              )}
              <Button type="submit" disabled={isSubmitting || !isDirty}>
                {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                Save changes
              </Button>
            </div>
          </CardFooter>
        </form>
      </Card>
      <PrefsCard />
    </div>
  );
}
