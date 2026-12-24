import type { ReactNode } from "react";

export function Banner({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  return (
    <section className={`relative isolate overflow-hidden rounded-panel bg-brand text-white${compact ? " bg-[#0f2923]!" : ""}`}>
      <svg aria-hidden="true" viewBox="0 0 560 260" className={compact
        ? "absolute -right-5 bottom-0 -z-10 h-full max-md:top-0 max-md:h-26 md:max-lg:opacity-40"
        : "absolute right-0 bottom-0 -z-10 h-full max-sm:h-32"}>
        <defs>
          <linearGradient id="mist">
            <stop stopColor="var(--color-brand)" />
            <stop offset=".6" stopColor="var(--color-brand)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <circle cx="391" cy="141" r="106" fill="#164237" />
        <circle cx="391" cy="141" r="79" fill="#205c49" />
        <circle cx="391" cy="141" r="55" fill="#adf5ce" />
        <path fill="#26755e" d="M0 230 220 111 345 186 510 84 560 107V260H0Z" />
        <path fill="#109373" d="M0 260 186 176 270 203 392 119 560 231V260Z" />
        <path fill="#065745" d="M392 119 366 172 398 213 335 260H560V222Z" />
        <path fill="#073a30" d="M0 163Q180 137 360 260H0ZM560 159Q485 179 370 260H560Z" />
        <path fill="#70e5af" d="M281 260Q443 211 342 198T392 119Q271 187 351 189T346 260Z" />
        <path stroke="#fff" strokeWidth="3" d="M392 121V61" />
        <path fill="var(--color-accent)" d="M393 62 435 75 393 88Z" />
        <path fill="url(#mist)" d="M0 0H560V260H0Z" />
      </svg>
      <div className={compact
        ? "bg-linear-to-r from-brand via-brand/95 to-transparent px-5 py-5 max-md:via-55% md:via-75% md:px-7 md:py-6 lg:pr-[19%]"
        : "bg-linear-to-r from-brand via-brand/95 to-transparent p-6 max-sm:pb-32 sm:via-45% sm:p-10"}>
        {children}
      </div>
    </section>
  );
}
