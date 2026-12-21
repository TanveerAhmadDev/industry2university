import Link from "next/link";

export function BrandMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 28 28" aria-hidden>
      <rect width="28" height="28" rx="6" fill="rgb(var(--accent))" />
      <path
        d="M8 18.5V10h5.2M15 18.5V10h5"
        stroke="rgb(var(--accent-fg))"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-tight"
    >
      <BrandMark className="h-6 w-6" />
      ITU
    </Link>
  );
}
