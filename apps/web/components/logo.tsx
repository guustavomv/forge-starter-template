import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("size-5", className)}
    >
      <path
        d="M16 3C8.82 3 3 8.37 3 15c0 3.42 1.55 6.5 4.04 8.68.29 1.9-.36 3.93-1.68 5.32 2.59.14 5.1-.76 6.97-2.24 1.17.29 2.4.44 3.67.44 7.18 0 13-5.37 13-12S23.18 3 16 3Z"
        className="fill-primary"
      />
      <circle cx="10.5" cy="15" r="1.8" fill="#fff" />
      <circle cx="16" cy="15" r="1.8" fill="#fff" />
      <circle cx="21.5" cy="15" r="1.8" fill="#fff" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <LogoMark />
      <span className="text-sm font-semibold tracking-tight">Chatbot</span>
    </span>
  );
}
