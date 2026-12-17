import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-9", className)} aria-hidden="true">
      <defs>
        <mask id="hilal-mask">
          <rect width="64" height="64" fill="black" />
          <circle cx="32" cy="32" r="19" fill="white" />
          <circle cx="38" cy="30" r="15.2" fill="black" />
        </mask>
      </defs>
      <rect width="64" height="64" rx="16" className="fill-primary" />
      <rect width="64" height="64" className="fill-primary-foreground" mask="url(#hilal-mask)" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <LogoMark />
      <span className="text-lg leading-none font-extrabold tracking-tight">
        Hilal <span className="text-primary">Döner</span>
      </span>
    </span>
  );
}