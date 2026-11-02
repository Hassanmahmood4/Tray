"use client";

import { useRef } from "react";
import { Reveal } from "@/components/reveal";
import Image from "next/image";
import Link from "next/link";
import { gsap, useGSAP } from "@/lib/gsap";
import { TrayMark } from "@/components/tray-mark";
import { ShortcutKeys } from "@/components/footer/shortcut-keys";
import { DOWNLOAD_URL, GITHUB_URL, PORTFOLIO_URL } from "@/lib/site";
import halftone from "../../../public/footer-halftone.png";

const LINKS = [
  {
    title: "Product",
    items: [
      { label: "Download", href: DOWNLOAD_URL },
      { label: "GitHub", href: GITHUB_URL },
      { label: "Changelog", href: `${GITHUB_URL}/releases` },
    ],
  },
  { title: "Legal", items: [{ label: "Privacy", href: "/privacy" }] },
];

export function SiteFooter() {
  const scope = useRef<HTMLElement>(null);

  // Subtle parallax: the halftone landscape rises a little slower than the page.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".js-halftone",
          { yPercent: 14 },
          {
            yPercent: 0,
            ease: "none",
            scrollTrigger: { trigger: scope.current, start: "top bottom", end: "bottom bottom", scrub: 0.6 },
          },
        );
      });
      return () => mm.revert();
    },
    { scope },
  );

  return (
    <footer ref={scope} className="relative overflow-hidden">
      <Reveal className="mx-auto grid max-w-[76rem] gap-12 px-5 pt-16 sm:px-8 md:grid-cols-[1.4fr_1fr_auto]">
        <div data-reveal className="max-w-[30ch]">
          <Link href="/" className="inline-flex items-center gap-2 text-ink">
            <TrayMark className="size-6" />
            <span className="font-wide text-lg leading-none">Tray</span>
          </Link>
          <p className="mt-4 text-space-gray">Keeps your recent screenshots in the Mac menu bar.</p>
          <p className="mt-4 text-sm text-space-gray">
            Built in Islamabad by{" "}
            <a href={PORTFOLIO_URL} className="text-ink-blue underline underline-offset-4 hover:text-ink-blue-deep">
              Hassan Mahmood
            </a>
          </p>
        </div>

        <div data-reveal>
          <ShortcutKeys />
        </div>

        <nav data-reveal aria-label="Footer" className="flex gap-14">
          {LINKS.map((group) => (
            <div key={group.title}>
              <h2 className="text-sm font-semibold text-ink">{group.title}</h2>
              <ul className="mt-3 grid gap-2 text-sm">
                {group.items.map((l) => (
                  <li key={l.label}>
                    <a href={l.href} className="text-space-gray underline-offset-4 hover:text-ink hover:underline">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </Reveal>

      <div className="mx-auto mt-14 flex max-w-[76rem] flex-col gap-1 px-5 text-xs text-space-gray sm:flex-row sm:justify-between sm:px-8">
        <p>© 2026 Hassan Mahmood</p>
        <p>macOS is a trademark of Apple Inc. Tray is not affiliated with Apple.</p>
      </div>

      <div className="mt-6 h-[clamp(9rem,22vw,20rem)]" aria-hidden="true">
        <Image
          src={halftone}
          alt=""
          className="js-halftone h-full w-full object-cover object-bottom"
          sizes="100vw"
          placeholder="empty"
        />
      </div>
    </footer>
  );
}
