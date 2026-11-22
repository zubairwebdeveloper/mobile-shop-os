"use client";

import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { FaFacebookF, FaInstagram, FaWhatsapp, FaYoutube } from "react-icons/fa";
import { FOOTER_NAV } from "@/lib/constants/navigation";
import { useSite } from "@/providers/tenant-provider";
import { Logo } from "@/components/shared/logo";
import { Separator } from "@/components/ui/separator";

const SOCIALS = [
  { label: "Facebook", href: "#", icon: FaFacebookF },
  { label: "Instagram", href: "#", icon: FaInstagram },
  { label: "WhatsApp", href: "#", icon: FaWhatsapp },
  { label: "YouTube", href: "#", icon: FaYoutube },
];

export function Footer() {
  const SITE = useSite();
  return (
    <footer className="mt-24 bg-brand-dark text-white">
      <div className="container-page grid gap-12 py-16 lg:grid-cols-[1.4fr_2fr]">
        <div className="space-y-5">
          <Logo onDark />
          <p className="max-w-sm text-sm leading-relaxed text-white/65">{SITE.description}</p>
          <ul className="space-y-2.5 text-sm text-white/75">
            <li className="flex items-center gap-2.5">
              <Phone className="size-4 text-accent" /> {SITE.contact.phone}
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="size-4 text-accent" /> {SITE.contact.email}
            </li>
            <li className="flex items-center gap-2.5">
              <MapPin className="size-4 text-accent" /> {SITE.contact.address}
            </li>
          </ul>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {FOOTER_NAV.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="mb-4 font-heading text-sm font-bold tracking-wide text-white">
                {group.title}
              </h2>
              <ul className="space-y-2.5">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-white/65 transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className="container-page">
        <Separator className="bg-white/10" />
        <div className="flex flex-col items-center justify-between gap-4 py-6 text-xs text-white/55 sm:flex-row">
          <p>
            &copy; {new Date().getFullYear()} {SITE.name}. All rights reserved.
          </p>
          <ul className="flex items-center gap-2">
            {SOCIALS.map(({ label, href, icon: Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  aria-label={label}
                  className="grid size-9 place-items-center rounded-full bg-white/5 text-white/75 transition-colors hover:bg-primary hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none"
                >
                  <Icon className="size-4" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
