import Link from "next/link";

interface BrandMarkProps {
  compact?: boolean;
  inverted?: boolean;
  /**
   * Where the mark navigates. Public pages pass "/" so an anonymous visitor is
   * not bounced through /dashboard into the sign-in redirect; the campus shell
   * keeps the default.
   */
  href?: string;
}

export function BrandMark({ compact = false, inverted = false, href = "/dashboard" }: BrandMarkProps) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
      aria-label={href === "/" ? "Kampüsüm tanıtım sayfası" : "Kampüsüm ana sayfa"}
    >
      <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-[13px] bg-[#2457d6] text-sm font-extrabold text-white shadow-[inset_0_-4px_0_rgba(0,0,0,.12)]">
        K
        <span className="absolute right-0 top-0 size-3.5 rounded-bl-lg bg-[#f5b942]" />
      </span>
      {!compact && (
        <span
          className={`font-heading text-[19px] font-bold tracking-[-0.04em] ${inverted ? "text-white" : "text-[#13213c]"}`}
        >
          Kampüs<span className={inverted ? "text-white/55" : "text-[#63708a]"}>üm</span>
        </span>
      )}
    </Link>
  );
}
