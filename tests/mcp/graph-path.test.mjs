import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const mcpRoot = resolve("understand-anything-plugin/packages/mcp");
const require = createRequire(join(mcpRoot, "package.json"));
const { Client } = await import(pathToFileURL(require.resolve("@modelcontextprotocol/sdk/client/index.js")).href);
const { StdioClientTransport } = await import(pathToFileURL(require.resolve("@modelcontextprotocol/sdk/client/stdio.js")).href);
const roots = [];
const clients = [];

afterEach(async () => {
  for (const client of clients.splice(0)) await client.close();
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function graphFixture() {
  const root = mkdtempSync(join(tmpdir(), "ua-mcp-path-"));
  roots.push(root);
  const git = (args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  git(["init", "-q"]);
  writeFileSync(join(root, ".gitignore"), ".ua/\n.understand-anything/\n");
  for (const file of ["a.ts", "b.ts", "c.ts"]) {
    writeFileSync(join(root, file), `export const name = "${file}";\n`);
  }
  git(["add", "."]);
  git(["-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "-qm", "source"]);

  mkdirSync(join(root, ".ua"));
  const graphPath = join(root, ".ua", "knowledge-graph.json");
  const graph = {
    version: "1.0.0",
    project: {
      name: "PathProject",
      languages: ["TypeScript"],
      frameworks: [],
      description: "MCP path tool fixture",
      analyzedAt: new Date().toISOString(),
      gitCommitHash: git(["rev-parse", "HEAD"]),
    },
    nodes: [
      { id: "file:a.ts", type: "file", name: "a.ts", filePath: "a.ts", summary: "Entry module", tags: [], complexity: "simple" },
      { id: "file:b.ts", type: "file", name: "b.ts", filePath: "b.ts", summary: "Store bridge layer", tags: [], complexity: "simple" },
      { id: "file:c.ts", type: "file", name: "c.ts", filePath: "c.ts", summary: "Leaf module", tags: [], complexity: "simple" },
      { id: "function:a.ts:run", type: "function", name: "run", filePath: "a.ts", lineRange: [1, 1], summary: "Runs the entry point", tags: [], complexity: "simple" },
    ],
    edges: [
      { source: "file:a.ts", target: "file:b.ts", type: "imports", direction: "forward", weight: 0.7, description: "loads b" },
      { source: "file:b.ts", target: "file:c.ts", type: "imports", direction: "forward", weight: 0.7 },
      { source: "file:a.ts", target: "function:a.ts:run", type: "contains", direction: "forward", weight: 1 },
    ],
    layers: [],
    tour: [],
    analysis: {
      version: 1,
      runId: "path-test",
      status: "complete",
      expectedFiles: ["a.ts", "b.ts", "c.ts"],
      completedFiles: ["a.ts", "b.ts", "c.ts"],
      failures: [],
    },
  };
  writeFileSync(graphPath, JSON.stringify(graph));
  return { root, graphPath, git };
}

async function connect(root) {
  const client = new Client({ name: "graph-path-test", version: "1.0.0" });
  clients.push(client);
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: [join(mcpRoot, "bin/understand-anything-mcp.mjs")],
    stderr: "pipe",
  }));
  return async (name, args = {}) => {
    const result = await client.callTool({ name, arguments: { projectPath: root, ...args } });
    return {
      isError: result.isError === true,
      text: result.content.filter((item) => item.type === "text").map((item) => item.text).join("\n"),
    };
  };
}

describe("understand_path over stdio", () => {
  it("finds the shortest chain between resolved endpoints and formats relationships", async () => {
    const { root } = graphFixture();
    const call = await connect(root);

    const path = await call("understand_path", { from: "a.ts", to: "c.ts" });
    expect(path.isError, path.text).toBe(false);
    expect(path.text).toContain("# Path: a.ts → c.ts");
    expect(path.text).toContain("**Length:** 2 hops (undirected traversal)");
    expect(path.text).toContain("↳ `imports` (forward, weight 0.7) — loads b");
    expect(path.text).toContain("**b.ts** (`file:b.ts`, file)");
    expect(path.text).toContain("**c.ts** (`file:c.ts`, file)");

    const symbol = await call("understand_path", { from: "file:a.ts", to: "a.ts:run" });
    expect(symbol.isError, symbol.text).toBe(false);
    expect(symbol.text).toContain("**Length:** 1 hop (undirected traversal)");
    expect(symbol.text).toContain("↳ `contains` (forward, weight 1)");
    expect(symbol.text).toContain("**run** (`function:a.ts:run`, function)");

    const same = await call("understand_path", { from: "b.ts", to: "file:b.ts" });
    expect(same.isError).toBe(false);
    expect(same.text).toContain("**Length:** 0 hops");
    expect(same.text).toContain("1. **b.ts** (`file:b.ts`, file)");
  });

  it("distinguishes undirected, directed, and depth-limited searches", async () => {
    const { root } = graphFixture();
    const call = await connect(root);

    const directedMiss = await call("understand_path", { from: "c.ts", to: "a.ts", directed: true });
    expect(directedMiss.isError).toBe(false);
    expect(directedMiss.text).toContain("# No path found");
    expect(directedMiss.text).toContain("within 8 hops (directed traversal)");
    expect(directedMiss.text).toContain("Every node reachable with these traversal settings was explored.");

    const undirected = await call("understand_path", { from: "c.ts", to: "a.ts" });
    expect(undirected.isError).toBe(false);
    expect(undirected.text).toContain("# Path: c.ts → a.ts");
    expect(undirected.text).toContain("traversed target → source");

    const limited = await call("understand_path", { from: "a.ts", to: "c.ts", directed: true, maxDepth: 1 });
    expect(limited.isError).toBe(false);
    expect(limited.text).toContain("# No path found");
    expect(limited.text).toContain("within 1 hop (directed traversal)");
    expect(limited.text).toContain("Search stopped at maxDepth");
  });

  it("returns ranked candidates for unresolved endpoints and errors for missing graphs", async () => {
    const { root } = graphFixture();
    const call = await connect(root);

    const unresolved = await call("understand_path", { from: "store", to: "c.ts" });
    expect(unresolved.isError).toBe(true);
    expect(unresolved.text).toContain('No unique component matches the from target "store" in PathProject.');
    expect(unresolved.text).toContain("Ranked candidates");
    expect(unresolved.text).toContain("file:b.ts");

    const unresolvedTo = await call("understand_path", { from: "a.ts", to: "nonexistent-target-xyz" });
    expect(unresolvedTo.isError).toBe(true);
    expect(unresolvedTo.text).toContain('No unique component matches the to target "nonexistent-target-xyz"');

    const emptyRoot = mkdtempSync(join(tmpdir(), "ua-mcp-path-empty-"));
    roots.push(emptyRoot);
    const missing = await call("understand_path", { projectPath: emptyRoot, from: "a.ts", to: "b.ts" });
    expect(missing.isError).toBe(true);
    expect(missing.text).toContain("knowledge-graph.json");
  });
});
