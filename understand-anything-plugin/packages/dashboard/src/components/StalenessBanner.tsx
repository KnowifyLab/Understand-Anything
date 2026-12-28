import BannerFrame from "./BannerFrame";
import type {
  DashboardFreshnessReport,
  GraphFreshnessResult,
  GraphFreshnessUnknownReason,
} from "../freshness";

interface StalenessBannerProps {
  freshness: DashboardFreshnessReport | null;
}

interface FreshnessBannerContent {
  title: string;
  summary: string;
  action: string;
  changedFiles: string[];
}

function plural(count: number, singular: string, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

type GraphName = "knowledge" | "domain";
type GraphEntry = { name: GraphName; result: GraphFreshnessResult };

const RISK_RANK: Record<GraphFreshnessResult["status"], number> = {
  fresh: 0,
  unknown: 1,
  dirty: 2,
  stale: 3,
};

const unknownSummary: Record<GraphFreshnessUnknownReason, string> = {
  "missing-graph-commit": "does not include a Git commit hash to compare with HEAD",
  "git-head-unavailable": "could not be compared because the dashboard could not read Git HEAD",
  "graph-commit-unavailable": "references a commit that is not available in this checkout",
  "git-command-timeout": "could not be checked because Git freshness commands timed out",
  "freshness-request-failed": "could not be refreshed because the freshness request failed",
};

function graphLabel(name: GraphName): string {
  return `${name} graph`;
}

function titleSubject(entries: GraphEntry[]): string {
  if (entries.length === 2) return "Knowledge and domain graphs";
  return entries[0].name === "knowledge" ? "Knowledge graph" : "Domain graph";
}

function changedFilesSentence(count: number): string {
  return `${plural(count, "file")} ${count === 1 ? "has" : "have"} changed since analysis.`;
}

function staleSummary(entry: GraphEntry): string {
  if (entry.result.status !== "stale") return "";
  const subject = `The ${graphLabel(entry.name)}`;
  const fileSummary = changedFilesSentence(entry.result.changedFileCount);

  if (entry.result.relation === "behind") {
    return `${subject} is ${plural(
      entry.result.commitsBehind,
      "project commit",
    )} behind HEAD; ${fileSummary}`;
  }
  if (entry.result.relation === "ahead") {
    return `${subject} comes from a newer project history than HEAD; ${fileSummary}`;
  }
  return `${subject} and HEAD come from different project histories; ${fileSummary}`;
}

function dirtySummary(entry: GraphEntry): string {
  if (entry.result.status !== "dirty") return "";
  const fileCount = entry.result.changedFileCount;
  return `${plural(fileCount, "working-tree file")} ${
    fileCount === 1 ? "has" : "have"
  } changed and ${fileCount === 1 ? "is" : "are"} not represented by the ${graphLabel(
    entry.name,
  )}'s commit metadata.`;
}

function unknownEntrySummary(entry: GraphEntry): string {
  if (entry.result.status !== "unknown") return "";
  if (entry.result.reason === "freshness-request-failed") {
    return "The dashboard could not refresh graph freshness data.";
  }
  return `The ${graphLabel(entry.name)} ${unknownSummary[entry.result.reason]}.`;
}

function refreshAction(entries: GraphEntry[]): string {
  const hasKnowledge = entries.some((entry) => entry.name === "knowledge");
  const hasDomain = entries.some((entry) => entry.name === "domain");
  const commands = hasKnowledge && hasDomain
    ? "/understand and /understand-domain"
    : hasDomain
      ? "/understand-domain"
      : "/understand";
  return `Run ${commands} to refresh ${entries.length === 1 ? "it" : "them"} before relying on impact or onboarding answers.`;
}

export function buildFreshnessBanner(
  freshness: DashboardFreshnessReport | null,
): FreshnessBannerContent | null {
  if (!freshness) return null;
  const entries: GraphEntry[] = [
    { name: "knowledge", result: freshness.graphs.knowledge },
  ];
  if (freshness.graphs.domain) {
    entries.push({ name: "domain", result: freshness.graphs.domain });
  }

  const highestRisk = Math.max(
    ...entries.map((entry) => RISK_RANK[entry.result.status]),
  );
  if (highestRisk === RISK_RANK.fresh) return null;

  const affected = entries.filter(
    (entry) => RISK_RANK[entry.result.status] === highestRisk,
  );
  const status = affected[0].result.status;
  const changedFiles = [
    ...new Set(
      affected.flatMap((entry) =>
        "changedFiles" in entry.result ? entry.result.changedFiles : [],
      ),
    ),
  ].sort();

  if (status === "stale") {
    return {
      title: `${titleSubject(affected)} may be stale`,
      summary: affected.map(staleSummary).join(" "),
      action: refreshAction(affected),
      changedFiles,
    };
  }

  if (status === "dirty") {
    return {
      title: `${titleSubject(affected)} ${
        affected.length === 1 ? "has" : "have"
      } working-tree changes`,
      summary: affected.map(dirtySummary).join(" "),
      action: refreshAction(affected),
      changedFiles,
    };
  }

  const requestFailed = affected.some(
    (entry) =>
      entry.result.status === "unknown" &&
      entry.result.reason === "freshness-request-failed",
  );

  return {
    title: `${titleSubject(affected)} freshness could not be verified`,
    summary: [...new Set(affected.map(unknownEntrySummary))].join(" "),
    action: requestFailed
      ? "Refocus the window to retry the freshness check."
      : refreshAction(affected),
    changedFiles: [],
  };
}

export function buildFreshnessCopyText(content: FreshnessBannerContent): string {
  const lines = [content.title, "", content.summary, content.action, ""];
  if (content.changedFiles.length > 0) {
    lines.push("Affected files:", ...content.changedFiles.map((file) => `- \`${file}\``));
  } else {
    lines.push("Affected files: None");
  }
  return lines.join("\n");
}

export default function StalenessBanner({ freshness }: StalenessBannerProps) {
  const content = buildFreshnessBanner(freshness);

  if (!content) return null;

  return (
    <BannerFrame
      severity="warning"
      title={content.title}
      files={content.changedFiles}
      copyText={buildFreshnessCopyText(content)}
      footerText="Copy these issues and ask your agent to refresh the graph"
    >
      <p>{content.summary}</p>
      <p className="mt-1 opacity-80">{content.action}</p>
    </BannerFrame>
  );
}
