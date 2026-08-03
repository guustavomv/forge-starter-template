import { cn } from "@/lib/utils";

// Rebranding the template: change APP_NAME and the letter inside <text> below.
export const APP_NAME = "Forge";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("size-5", className)}
    >
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <text
        x="16"
        y="16.5"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize="17"
        fontWeight="600"
        fontFamily="inherit"
        className="fill-primary-foreground"
      >
        F
      </text>
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <LogoMark />
      <span className="text-sm font-semibold tracking-tight">{APP_NAME}</span>
    </span>
  );
}
