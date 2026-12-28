import type { GraphIssue } from "@understand-anything/core/schema";
import BannerFrame from "./BannerFrame";

interface WarningBannerProps {
  issues: GraphIssue[];
}

export function buildWarningCopyText(issues: GraphIssue[]): string {
  const hasFatal = issues.some((i) => i.level === "fatal");
  const lines = hasFatal
    ? [
        "Some of these issues look like dashboard rendering bugs.",
        "Please file an issue at github.com/KnowifyLab/Understand-Anything/issues with the text below.",
        "",
        "Issues:",
      ]
    : [
        "The following issues were found in your knowledge-graph.json.",
        "These are LLM generation errors - not a system bug.",
        "You can ask your agent to fix these specific issues in `knowledge-graph.json`:",
        "",
        "Issues:",
      ];

  const sorted = [...issues].sort((a, b) => {
    const order: Record<string, number> = { fatal: 0, dropped: 1, "auto-corrected": 2 };
    return (order[a.level] ?? 3) - (order[b.level] ?? 3);
  });

  for (const issue of sorted) {
    const label =
      issue.level === "auto-corrected"
        ? "Auto-corrected"
        : issue.level === "dropped"
          ? "Dropped"
          : "Fatal";
    lines.push(`- [${label}] ${issue.message}`);
  }

  return lines.join("\n");
}

export default function WarningBanner({ issues }: WarningBannerProps) {
  const fatal = issues.filter((i) => i.level === "fatal");
  const autoCorrected = issues.filter((i) => i.level === "auto-corrected");
  const dropped = issues.filter((i) => i.level === "dropped");
  const hasFatal = fatal.length > 0;

  // Build summary text - only mention counts > 0
  const parts: string[] = [];
  if (fatal.length > 0) {
    parts.push(`${fatal.length} fatal error${fatal.length !== 1 ? "s" : ""}`);
  }
  if (autoCorrected.length > 0) {
    parts.push(`${autoCorrected.length} auto-correction${autoCorrected.length !== 1 ? "s" : ""}`);
  }
  if (dropped.length > 0) {
    parts.push(`${dropped.length} dropped item${dropped.length !== 1 ? "s" : ""}`);
  }
  const summary = hasFatal
    ? `Dashboard hit ${parts.join(", ")}`
    : `Knowledge graph loaded with ${parts.join(" and ")}`;

  if (issues.length === 0) return null;

  const footerCopy = hasFatal
    ? "Copy these issues and file a bug report on GitHub"
    : "Copy these issues and ask your agent to fix them in knowledge-graph.json";
  const affectedFiles = hasFatal ? [] : ["knowledge-graph.json"];

  return (
    <BannerFrame
      severity={hasFatal ? "error" : "warning"}
      title={summary}
      files={affectedFiles}
      copyText={buildWarningCopyText(issues)}
      footerText={footerCopy}
    >
      <div className="space-y-2">
        {fatal.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-red-400 mb-1">
              Fatal ({fatal.length})
            </h4>
            <div className="space-y-0.5 text-red-200">
              {fatal.map((issue, i) => (
                <div key={`ft-${i}`}>{issue.message}</div>
              ))}
            </div>
          </div>
        )}

        {autoCorrected.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-400 mb-1">
              Auto-corrected ({autoCorrected.length})
            </h4>
            <div className="space-y-0.5 text-amber-200/80">
              {autoCorrected.map((issue, i) => (
                <div key={`ac-${i}`}>{issue.message}</div>
              ))}
            </div>
          </div>
        )}

        {dropped.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-orange-400 mb-1">
              Dropped ({dropped.length})
            </h4>
            <div className="space-y-0.5 text-orange-300/80">
              {dropped.map((issue, i) => (
                <div key={`dr-${i}`}>{issue.message}</div>
              ))}
            </div>
          </div>
        )}
      </div>
    </BannerFrame>
  );
}
