import type { Metadata, ResolvingMetadata } from "next";

const title = "Privacy: Tray";
const description = "Tray keeps your screenshots on your Mac. No account, no cloud, no tracking.";

// Nested objects replace the layout's, so the shared preview image is carried over from it.
export async function generateMetadata(_: unknown, parent: ResolvingMetadata): Promise<Metadata> {
  const { openGraph, twitter } = await parent;
  return {
    title,
    description,
    openGraph: { ...openGraph, url: "/privacy", title, description },
    twitter: { ...twitter, title, description },
  };
}

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-[68ch] px-5 pt-[clamp(2.5rem,6vw,5rem)] pb-24 sm:px-8">
      <h1 className="font-wide text-title text-ink">Privacy</h1>
      <p className="mt-6 text-lead text-space-gray">
        Tray keeps your screenshots on your Mac. It has no account, no cloud sync and no analytics.
      </p>

      <h2 className="font-wide mt-12 text-xl text-ink">The app</h2>
      <ul className="mt-4 grid list-disc gap-2 pl-5 text-ink">
        <li>
          Tray reads images from your clipboard and new screenshots that macOS saves as files, and keeps copies in{" "}
          <code className="text-[0.95em]">~/Library/Application Support/Tray/</code> on your Mac. The original files stay
          where macOS saved them.
        </li>
        <li>Screenshots never leave your Mac unless you copy or drag them somewhere yourself.</li>
        <li>Tray does not connect to the internet and collects no usage data.</li>
        <li>Deleting a screenshot in Tray removes its file. Quitting Tray and deleting that folder removes everything.</li>
      </ul>

      <h2 className="font-wide mt-12 text-xl text-ink">This website</h2>
      <ul className="mt-4 grid list-disc gap-2 pl-5 text-ink">
        <li>The site uses no cookies and no analytics.</li>
        <li>It is hosted on Vercel, which keeps standard server logs. Downloads come from GitHub Releases.</li>
      </ul>
    </article>
  );
}
