import { HomeLink } from "@/components/shared/home-link";
import { ArrowLeft, SearchX } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { cn } from "@/lib/utils";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main className="container-page grid flex-1 place-items-center py-20 text-center">
        <div className="max-w-md">
          <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-primary/10 text-primary">
            <SearchX className="size-8" />
          </span>
          <p className="mt-6 font-display text-6xl font-bold text-gradient-brand">404</p>
          <h1 className="mt-3 text-2xl font-extrabold">Page not found</h1>
          <p className="mt-2 text-muted-foreground">
            This page does not exist or has been moved. Check the link, or go back to the home page.
          </p>
          <HomeLink className={cn(buttonVariants({ size: "lg" }), "mt-8")}>
            <ArrowLeft /> Back to home
          </HomeLink>
        </div>
      </main>
      <Footer />
    </div>
  );
}
