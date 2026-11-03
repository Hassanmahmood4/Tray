import Link from "next/link";
import type { CSSProperties } from "react";
import { TrayMark } from "@/components/tray-mark";
import { DownloadButton } from "@/components/download-button";
import { GITHUB_URL } from "@/lib/site";

export function SiteHeader() {
  return (
    <header
      className="enter mx-auto flex max-w-[76rem] items-center justify-between px-5 py-5 sm:px-8"
      style={{ "--enter-delay": "0.05s" } as CSSProperties}
    >
      <Link href="/" className="flex items-center gap-2 text-ink" aria-label="Tray home">
        <TrayMark className="size-6" data-tray-logo />
        <span className="font-wide text-lg leading-none">Tray</span>
      </Link>
      <nav className="flex items-center gap-5 text-sm">
        <a
          href={GITHUB_URL}
          className="hidden text-space-gray underline-offset-4 hover:text-ink hover:underline sm:inline"
        >
          GitHub
        </a>
        <DownloadButton size="sm" />
      </nav>
    </header>
  );
}
