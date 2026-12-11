import { Sparkles } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";

// Dev-only strip: sirf development mein dikhta hai, production visitors ko kabhi nahi.
// Jab storefront complete ho jaye to is component ko homepage se hata dein.
export function PhaseNote() {
  if (process.env.NODE_ENV !== "development") return null;

  return (
    <section className="container-page mt-24" aria-label="Development note">
      <Reveal>
        <div className="[perspective:1000px]">
          <div className="group relative overflow-hidden rounded-3xl bg-brand-dark px-6 py-12 text-center text-white transition-all duration-300 [transform-style:preserve-3d] hover:shadow-2xl hover:shadow-primary/20 motion-safe:md:hover:[transform:rotateX(2deg)_rotateY(-2deg)_translateY(-3px)] sm:px-12">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(50%_80%_at_50%_0%,rgb(37_99_235/0.45),transparent)]"
            />
            <div className="relative mx-auto max-w-2xl">
              <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-white/10 transition-transform duration-300 motion-safe:group-hover:rotate-12 motion-safe:group-hover:scale-110">
                <Sparkles className="size-6 text-accent" />
              </span>
              <p className="mt-4 inline-block rounded-full border border-white/15 px-3 py-0.5 text-[11px] font-semibold tracking-wide text-white/70 uppercase">
                Dev only
              </p>
              <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
                The full storefront is on its way
              </h2>
              <p className="mt-3 text-white/70">
                Foundation ready hai: theme, navigation, layout aur providers.
                Featured products, 3D showcase, AI assistant aur baqi sections
                Phase 02 mein add honge.
              </p>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
