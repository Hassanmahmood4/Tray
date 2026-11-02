import type { ReactNode } from "react";

/*
  A MacBook drawn in CSS: black bezel lid with a notch, aluminum base edge.
  Sizes are percentages of the lid width so it scales as one object.
*/
export function MacBook({ children, label }: { children: ReactNode; label: string }) {
  return (
    <figure className="relative isolate" role="img" aria-label={label}>
      {/* Lid */}
      <div
        className="relative mx-[5.5%] rounded-[2.2%/3.4%] bg-[#141518] p-[1.35%] shadow-[0_0_0_1px_rgb(36_38_42/0.5),inset_0_0_0_2px_rgb(255_255_255/0.06)]"
      >
        <div className="relative aspect-[16/10] overflow-hidden rounded-[0.8%/1.3%] bg-ink" aria-hidden="true">
          {children}
          {/* Notch */}
          <div className="absolute top-0 left-1/2 h-[3.6%] w-[12.5%] -translate-x-1/2 rounded-b-[30%/45%] bg-[#141518]" />
        </div>
      </div>

      {/* Base: thin aluminum slab with the opening notch */}
      <div className="relative h-0 pb-[1.9%]">
        <div
          className="absolute inset-0 rounded-b-[45%_100%] rounded-t-[0.4%]"
          style={{
            background:
              "linear-gradient(180deg, #eef0f2 0%, #d5d8dc 38%, #a9adb3 100%)",
            boxShadow: "inset 0 1px 0 rgb(255 255 255 / 0.9), 0 1px 0 rgb(36 38 42 / 0.12)",
          }}
        />
        <div className="absolute top-0 left-1/2 h-[45%] w-[13%] -translate-x-1/2 rounded-b-[40%_100%] bg-gradient-to-b from-[#b9bdc2] to-[#d3d6da]" />
      </div>

      {/* Contact shadow on the desk */}
      <div
        className="pointer-events-none absolute inset-x-[3%] -bottom-[3%] h-[5%] -z-10 rounded-[50%] bg-ink/25 blur-xl"
        aria-hidden="true"
      />
    </figure>
  );
}
