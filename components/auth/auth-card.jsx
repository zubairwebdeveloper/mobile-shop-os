import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export function AuthCard({ title, description, children, footer }) {
  return (
    <div className="container-page grid place-items-center py-12 sm:py-16">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent className="mt-5">{children}</CardContent>
        {footer && <CardFooter className="justify-center text-sm text-muted-foreground">{footer}</CardFooter>}
      </Card>
    </div>
  );
}

export function NotConfiguredNotice() {
  return (
    <p role="status" className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
      Sign-in is not available yet because Firebase is not configured. Add the <code>NEXT_PUBLIC_FIREBASE_*</code>{" "}
      variables to <code>.env.local</code>. You can keep browsing the store as a guest.
    </p>
  );
}
