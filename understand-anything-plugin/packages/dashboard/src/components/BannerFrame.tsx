import { useEffect, useRef, useState, type ReactNode } from "react";

export type BannerSeverity = "warning" | "error";

interface BannerFrameProps {
  severity: BannerSeverity;
  title: string;
  children: ReactNode;
  files?: string[];
  footerText: string;
  copyText: string;
  ariaLabel?: string;
}

type CopyStatus = "idle" | "copied" | "failed";

async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback for non-HTTPS or restricted contexts.
    }
  }

  if (typeof document === "undefined") return false;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.readOnly = true;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  try {
    textarea.select();
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
  }
}

const MAX_VISIBLE_FILES = 8;

const STYLES = {
  warning: {
    container: "bg-amber-900/20 border-b border-amber-700 text-amber-200 text-sm",
    icon: "text-amber-400",
    toggle: "text-amber-300/80 hover:text-amber-100",
    divider: "border-amber-700/50",
    badge: "bg-amber-900/35 text-amber-100 border border-amber-700/40",
    badgeFallback: "bg-amber-950/40 text-amber-200/60 border border-amber-700/30 border-dashed",
    footer: "text-amber-200/70",
    button: "bg-amber-800/40 text-amber-200 hover:bg-amber-800/60",
  },
  error: {
    container: "bg-red-900/25 border-b border-red-700 text-red-200 text-sm",
    icon: "text-red-400",
    toggle: "text-red-300/80 hover:text-red-100",
    divider: "border-red-700/50",
    badge: "bg-red-900/35 text-red-100 border border-red-700/40",
    badgeFallback: "bg-red-950/40 text-red-200/60 border border-red-700/30 border-dashed",
    footer: "text-red-200/70",
    button: "bg-red-800/40 text-red-200 hover:bg-red-800/60",
  },
} as const;

export default function BannerFrame({
  severity,
  title,
  children,
  files = [],
  footerText,
  copyText,
  ariaLabel = title,
}: BannerFrameProps) {
  const [expanded, setExpanded] = useState(false);
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");
  const timerRef = useRef<number | null>(null);
  const s = STYLES[severity];
  const role = severity === "error" ? "alert" : "status";

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const visibleFiles = files.slice(0, MAX_VISIBLE_FILES);
  const hiddenCount = files.length - visibleFiles.length;

  const handleCopy = async () => {
    const ok = await copyToClipboard(copyText);
    if (!ok) {
      console.warn("Clipboard write failed - copy text manually from the expanded banner");
    }
    setCopyStatus(ok ? "copied" : "failed");
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopyStatus("idle"), 2000);
  };

  return (
    <section role={role} aria-label={ariaLabel} className={`shrink-0 px-5 py-3 ${s.container}`}>
      <div className="grid grid-cols-[16px_1fr] gap-x-2.5 items-start">
        {/* Left severity icon: only warning or error */}
        <span className={`mt-0.5 shrink-0 ${s.icon}`} aria-hidden="true">
          {severity === "error" ? (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z"
              />
            </svg>
          )}
        </span>

        {/* Column 2: header + all expanded content strictly left-aligned with title */}
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-4">
            <span className="min-w-0 flex-1 text-sm font-medium break-words">
              {title}
            </span>
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((prev) => !prev)}
              className={`shrink-0 text-sm font-medium transition-colors cursor-pointer ${s.toggle}`}
            >
              {expanded ? "click to collapse" : "click to expand"}
            </button>
          </div>

          {/* Kept in DOM with `hidden` so SSR tests still inspect expanded details. */}
          <div hidden={!expanded} className="mt-2.5 space-y-2.5">
            {/* Description (simple or complex) */}
            <div className="text-xs leading-relaxed break-words">{children}</div>

            {/* Divider */}
            <div className={`border-t ${s.divider}`} />

            {/* Affected file badges (1 fallback badge when none) */}
            <div className="flex flex-wrap gap-1.5">
              {visibleFiles.length > 0 ? (
                <>
                  {visibleFiles.map((file) => (
                    <code
                      key={file}
                      className={`px-1.5 py-0.5 rounded text-[11px] font-mono ${s.badge}`}
                    >
                      {file}
                    </code>
                  ))}
                  {hiddenCount > 0 && (
                    <span className={`text-[11px] self-center ${s.footer}`}>
                      +{hiddenCount} more
                    </span>
                  )}
                </>
              ) : (
                <span className={`px-1.5 py-0.5 rounded text-[11px] ${s.badgeFallback}`}>
                  No affected files
                </span>
              )}
            </div>

            {/* Divider */}
            <div className={`border-t ${s.divider}`} />

            {/* Footer: copy hint + Copy Issues button */}
            <div className="flex items-center justify-between gap-4">
              <p className={`text-xs min-w-0 ${s.footer}`}>{footerText}</p>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-colors shrink-0 cursor-pointer ${s.button}`}
              >
                {copyStatus === "copied" ? (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Copied!
                  </>
                ) : copyStatus === "failed" ? (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Copy failed
                  </>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                      />
                    </svg>
                    Copy Issues
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
