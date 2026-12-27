import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  DashboardFreshnessReport,
  GraphFreshnessResult,
} from "../../freshness";
import StalenessBanner, {
  buildFreshnessBanner,
  freshnessDismissalKey,
} from "../StalenessBanner";

const fresh: GraphFreshnessResult = {
  status: "fresh",
  graphCommitHash: "a".repeat(40),
  headCommitHash: "a".repeat(40),
  changedFileCount: 0,
  changedFiles: [],
  commitsBehind: 0,
  commitsAhead: 0,
};

function report(
  knowledge: GraphFreshnessResult,
  domain?: GraphFreshnessResult,
): DashboardFreshnessReport {
  return { graphs: domain ? { knowledge, domain } : { knowledge } };
}

describe("buildFreshnessBanner", () => {
  it("returns no banner for fresh or missing freshness data", () => {
    expect(buildFreshnessBanner(null)).toBeNull();
    expect(buildFreshnessBanner(report(fresh))).toBeNull();
  });

  it("uses singular grammar for a graph one project commit behind", () => {
    const banner = buildFreshnessBanner(
      report({
        status: "stale",
        relation: "behind",
        graphCommitHash: "a".repeat(40),
        headCommitHash: "b".repeat(40),
        changedFileCount: 1,
        changedFiles: ["src/auth.ts"],
        commitsBehind: 1,
        commitsAhead: 0,
      }),
    );

    expect(banner).toEqual({
      title: "Knowledge graph may be stale",
      summary:
        "The knowledge graph is 1 project commit behind HEAD; 1 file has changed since analysis.",
      action:
        "Run /understand to refresh it before relying on impact or onboarding answers.",
      changedFiles: ["src/auth.ts"],
    });
  });

  it("explains an ahead domain graph with the correct refresh command", () => {
    const banner = buildFreshnessBanner(
      report(fresh, {
        status: "stale",
        relation: "ahead",
        graphCommitHash: "b".repeat(40),
        headCommitHash: "a".repeat(40),
        changedFileCount: 2,
        changedFiles: ["domain/a.ts", "domain/b.ts"],
        commitsBehind: 0,
        commitsAhead: 1,
      }),
    );

    expect(banner).toMatchObject({
      title: "Domain graph may be stale",
      summary:
        "The domain graph comes from a newer project history than HEAD; 2 files have changed since analysis.",
      action:
        "Run /understand-domain to refresh it before relying on impact or onboarding answers.",
    });
  });

  it("explains divergent histories", () => {
    const banner = buildFreshnessBanner(
      report({
        status: "stale",
        relation: "diverged",
        graphCommitHash: "a".repeat(40),
        headCommitHash: "b".repeat(40),
        changedFileCount: 2,
        changedFiles: ["src/a.ts", "src/b.ts"],
        commitsBehind: 1,
        commitsAhead: 1,
      }),
    );

    expect(banner?.summary).toBe(
      "The knowledge graph and HEAD come from different project histories; 2 files have changed since analysis.",
    );
  });

  it("prioritizes stale over dirty and unknown graph results", () => {
    const banner = buildFreshnessBanner(
      report(
        {
          status: "dirty",
          graphCommitHash: "a".repeat(40),
          headCommitHash: "a".repeat(40),
          changedFileCount: 1,
          changedFiles: ["src/dirty.ts"],
          commitsBehind: 0,
          commitsAhead: 0,
        },
        {
          status: "stale",
          relation: "behind",
          graphCommitHash: "a".repeat(40),
          headCommitHash: "b".repeat(40),
          changedFileCount: 1,
          changedFiles: ["domain/stale.ts"],
          commitsBehind: 1,
          commitsAhead: 0,
        },
      ),
    );

    expect(banner?.title).toBe("Domain graph may be stale");
    expect(banner?.changedFiles).toEqual(["domain/stale.ts"]);
  });

  it("names both graphs when they share the highest dirty risk", () => {
    const dirtyKnowledge: GraphFreshnessResult = {
      status: "dirty",
      graphCommitHash: "a".repeat(40),
      headCommitHash: "a".repeat(40),
      changedFileCount: 1,
      changedFiles: ["src/shared.ts"],
      commitsBehind: 0,
      commitsAhead: 0,
    };
    const banner = buildFreshnessBanner(
      report(dirtyKnowledge, {
        ...dirtyKnowledge,
        changedFileCount: 2,
        changedFiles: ["src/shared.ts", "domain/model.ts"],
      }),
    );

    expect(banner?.title).toBe(
      "Knowledge and domain graphs have working-tree changes",
    );
    expect(banner?.changedFiles).toEqual([
      "domain/model.ts",
      "src/shared.ts",
    ]);
  });

  it("makes endpoint failures visible instead of treating them as fresh", () => {
    const banner = buildFreshnessBanner({
      graphs: {
        knowledge: {
          status: "unknown",
          reason: "freshness-request-failed",
        },
      },
    });

    expect(banner).toMatchObject({
      title: "Knowledge graph freshness could not be verified",
      summary: "The dashboard could not refresh graph freshness data.",
      changedFiles: [],
    });
  });
});

describe("dismissing the banner", () => {
  const stale = (graph: string, head: string): GraphFreshnessResult => ({
    status: "stale",
    relation: "behind",
    graphCommitHash: graph.repeat(40),
    headCommitHash: head.repeat(40),
    changedFileCount: 1,
    changedFiles: ["src/auth.ts"],
    commitsBehind: 1,
    commitsAhead: 0,
  });
  const renderWithDismissed = (
    freshness: DashboardFreshnessReport,
    dismissedKey: string | null,
  ) => {
    vi.stubGlobal("window", { localStorage: { getItem: () => dismissedKey } });
    return renderToStaticMarkup(createElement(StalenessBanner, { freshness }));
  };

  afterEach(() => vi.unstubAllGlobals());

  it("offers a dismiss button and stays hidden after a reload", () => {
    const freshness = report(stale("a", "b"));

    expect(renderWithDismissed(freshness, null)).toContain(
      'aria-label="Dismiss until the graph or HEAD changes"',
    );
    expect(
      renderWithDismissed(freshness, freshnessDismissalKey(freshness)),
    ).toBe("");
  });

  it("returns when the graph, HEAD, or status changes", () => {
    const dismissed = freshnessDismissalKey(report(stale("a", "b")));

    for (const changed of [
      report(stale("a", "c")),
      report(stale("c", "b")),
      report(stale("a", "b"), stale("a", "b")),
      report({ status: "unknown", reason: "git-command-timeout" }),
    ]) {
      expect(renderWithDismissed(changed, dismissed)).not.toBe("");
    }
  });

  it("still renders when browser storage is blocked", () => {
    vi.stubGlobal("window", {
      get localStorage() {
        throw new Error("blocked");
      },
    });

    expect(
      renderToStaticMarkup(
        createElement(StalenessBanner, { freshness: report(stale("a", "b")) }),
      ),
    ).toContain("Knowledge graph may be stale");
  });
});
