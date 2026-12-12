import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { NotFoundContent } from "@/components/shared/not-found-content";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main className="container-page grid flex-1 place-items-center py-20 text-center">
        <NotFoundContent />
      </main>
      <Footer />
    </div>
  );
}
