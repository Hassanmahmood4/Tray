import { DOWNLOAD_URL } from "@/lib/site";

type Size = "sm" | "lg";

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-sm",
  lg: "h-12 px-6 text-base",
};

export function DownloadButton({ size = "lg" }: { size?: Size }) {
  return (
    <a
      href={DOWNLOAD_URL}
      className={`inline-flex items-center gap-2 rounded-full bg-ink-blue font-semibold text-paper shadow-[0_1px_0_rgb(255_255_255/0.25)_inset,0_6px_16px_-6px_rgb(42_63_191/0.6)] transition-[background-color,transform] duration-200 ease-out-quint hover:bg-ink-blue-deep active:scale-[0.98] ${sizes[size]}`}
    >
      <svg viewBox="0 0 17 20" aria-hidden="true" className="h-[1.05em] w-auto fill-current">
        <path d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9s-2-.9-3.4-.9C3.6 4.8 2 5.8 1.1 7.4c-1.9 3.3-.5 8.1 1.3 10.8.9 1.3 1.9 2.7 3.3 2.7s1.8-.9 3.4-.9 2 .9 3.4.9 2.3-1.3 3.2-2.6c1-1.5 1.4-2.9 1.4-3-.1 0-2.9-1.1-3-4.7zM11.5 2.9c.7-.9 1.2-2.1 1.1-3.3-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.2 1.2.1 2.3-.6 3-1.5z" />
      </svg>
      Download for Mac
    </a>
  );
}
