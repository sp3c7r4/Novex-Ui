import { Globe } from "lucide-react";
import type { BrowserName } from "@/lib/user-agent";

/* @info - Small hand-drawn marks in each browser's colors, not the official logos,
   so no brand assets are bundled. Unknown browsers get a globe. */
export function BrowserIcon({
  browser,
  className = "size-6",
}: {
  browser: BrowserName;
  className?: string;
}) {
  const common = {
    viewBox: "0 0 24 24",
    className,
    role: "img",
    "aria-label": browser,
  };

  if (browser === "Chrome") {
    return (
      <svg {...common}>
        <title>{browser}</title>
        <circle cx="12" cy="12" r="11" fill="#EA4335" />
        <path d="M12 12 L21.53 6.5 A11 11 0 0 1 12 23 Z" fill="#FBBC04" />
        <path d="M12 12 L12 23 A11 11 0 0 1 2.47 6.5 Z" fill="#34A853" />
        <circle cx="12" cy="12" r="5.2" fill="#fff" />
        <circle cx="12" cy="12" r="4" fill="#4285F4" />
      </svg>
    );
  }
  if (browser === "Firefox") {
    return (
      <svg {...common}>
        <title>{browser}</title>
        <circle cx="12" cy="12" r="11" fill="#FF7139" />
        <path
          d="M6.5 9c2.2-3.6 8.2-3.6 10.5 0 2 3.2.8 8.2-4.4 8.8 3.4-2.2 3.4-6.2.2-8.6-1.6 2.6-4.4 2.6-6.3-.2Z"
          fill="#FFCB3D"
        />
      </svg>
    );
  }
  if (browser === "Safari") {
    return (
      <svg {...common}>
        <title>{browser}</title>
        <circle cx="12" cy="12" r="11" fill="#1A9BF0" />
        <g transform="rotate(45 12 12)">
          <path d="M12 4.5 L14.6 12 H9.4 Z" fill="#FF3B30" />
          <path d="M12 19.5 L9.4 12 H14.6 Z" fill="#fff" />
        </g>
      </svg>
    );
  }
  if (browser === "Edge") {
    return (
      <svg {...common}>
        <title>{browser}</title>
        <circle cx="12" cy="12" r="11" fill="#0C8DD8" />
        <path
          d="M5.5 13.5c0-4 3.2-7 7-7 3 0 5.2 2 5.2 4.6H9.6c.2 2.8 3.6 3.4 6 1.4v3.3c-3.8 2.2-10.1.8-10.1-2.3Z"
          fill="#3DD68C"
        />
      </svg>
    );
  }
  if (browser === "Opera") {
    return (
      <svg {...common}>
        <title>{browser}</title>
        <circle cx="12" cy="12" r="11" fill="#FF1B2D" />
        <ellipse cx="12" cy="12" rx="3.6" ry="6.4" fill="#fff" />
        <ellipse cx="12" cy="12" rx="1.8" ry="4.6" fill="#FF1B2D" />
      </svg>
    );
  }
  return <Globe className={`${className} text-muted-foreground`} aria-hidden />;
}
