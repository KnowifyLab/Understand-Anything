import { describe, expect, it } from "vitest";
import { buildWarningCopyText } from "../WarningBanner";

describe("buildWarningCopyText", () => {
  it("routes fatal issues to GitHub bug reporting and orders fatal first", () => {
    const text = buildWarningCopyText([
      {
        level: "auto-corrected",
        category: "out-of-range",
        message: "edges[0]: weight 5 clamped to 1",
      },
      {
        level: "dropped",
        category: "invalid-reference",
        message: "edges[1]: missing source",
      },
      {
        level: "fatal",
        category: "layout",
        message: "ELK layout failed",
      },
    ]);

    expect(text).toBe(
      [
        "Some of these issues look like dashboard rendering bugs.",
        "Please file an issue at github.com/KnowifyLab/Understand-Anything/issues with the text below.",
        "",
        "Issues:",
        "- [Fatal] ELK layout failed",
        "- [Dropped] edges[1]: missing source",
        "- [Auto-corrected] edges[0]: weight 5 clamped to 1",
      ].join("\n"),
    );
  });

  it("routes non-fatal issues to the agent and orders dropped before auto-corrected", () => {
    const text = buildWarningCopyText([
      {
        level: "auto-corrected",
        category: "missing-field",
        message: "nodes[0]: missing summary",
      },
      {
        level: "dropped",
        category: "invalid-reference",
        message: "edges[1]: missing target",
      },
    ]);

    expect(text).toBe(
      [
        "The following issues were found in your knowledge-graph.json.",
        "These are LLM generation errors - not a system bug.",
        "You can ask your agent to fix these specific issues in `knowledge-graph.json`:",
        "",
        "Issues:",
        "- [Dropped] edges[1]: missing target",
        "- [Auto-corrected] nodes[0]: missing summary",
      ].join("\n"),
    );
  });
});
