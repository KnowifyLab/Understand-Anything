import { describe, it, expect, beforeAll } from "vitest";
import { createRequire } from "node:module";
import { TypeScriptExtractor } from "../typescript-extractor.js";

const require = createRequire(import.meta.url);

// Load tree-sitter + TypeScript grammar once
let Parser: any;
let Language: any;
let tsLang: any;

beforeAll(async () => {
  const mod = await import("web-tree-sitter");
  Parser = mod.Parser;
  Language = mod.Language;
  await Parser.init();
  const wasmPath = require.resolve(
    "tree-sitter-typescript/tree-sitter-typescript.wasm",
  );
  tsLang = await Language.load(wasmPath);
});

function parse(code: string) {
  const parser = new Parser();
  parser.setLanguage(tsLang);
  const tree = parser.parse(code);
  const root = tree.rootNode;
  return { tree, parser, root };
}

describe("TypeScriptExtractor", () => {
  const extractor = new TypeScriptExtractor();

  // Regression guard: a plain class is still extracted.
  it("extracts a plain class declaration", () => {
    const { tree, parser, root } = parse(`class Widget {
  run(): void {
    console.log("x");
  }
}
`);
    const result = extractor.extractStructure(root);
    expect(result.classes.some((c) => c.name === "Widget")).toBe(true);
    tree.delete();
    parser.delete();
  });

  // ---- Abstract classes ----

  describe("extractStructure - abstract classes", () => {
    it("extracts an abstract class as a class node with its concrete methods", () => {
      const { tree, parser, root } = parse(`abstract class Repository {
  abstract find(id: string): Promise<string>;
  save(value: string): void {
    this.items.push(value);
  }
  private items: string[] = [];
}
`);
      const result = extractor.extractStructure(root);

      const repo = result.classes.find((c) => c.name === "Repository");
      expect(repo).toBeDefined();
      expect(repo!.methods).toContain("save");
      // abstract method signatures (no body) are captured too
      expect(repo!.methods).toContain("find");

      tree.delete();
      parser.delete();
    });

    it("records an exported abstract class in exports", () => {
      const { tree, parser, root } = parse(`export abstract class Base {
  abstract run(): void;
}
`);
      const result = extractor.extractStructure(root);

      expect(result.classes.some((c) => c.name === "Base")).toBe(true);
      const baseExport = result.exports.find((e) => e.name === "Base");
      expect(baseExport).toBeDefined();
      expect(baseExport!.isDefault).toBe(false);

      tree.delete();
      parser.delete();
    });
  });

  // ---- Re-exports ----

  describe("extractStructure - re-exports", () => {
    it("records every re-export form as an import of its source module", () => {
      const { tree, parser, root } = parse(`export * from "./all";
export * as ns from "./namespaced";
export { a, b as c } from "./named";
export type { T } from "./types";
`);
      const result = extractor.extractStructure(root);

      expect(result.imports).toEqual([
        { source: "./all", specifiers: ["*"], lineNumber: 1 },
        { source: "./namespaced", specifiers: ["* as ns"], lineNumber: 2 },
        { source: "./named", specifiers: ["a", "c"], lineNumber: 3 },
        { source: "./types", specifiers: ["T"], lineNumber: 4 },
      ]);
      // Named re-exports stay visible as exports of the barrel.
      expect(result.exports.map((e) => e.name)).toEqual(["a", "c", "T"]);
      tree.delete();
      parser.delete();
    });

    it("does not treat local exports as imports", () => {
      const { tree, parser, root } = parse(`const local = 1;
export { local };
export const value = "./not-a-module";
export default "./also-not-a-module";
`);
      expect(extractor.extractStructure(root).imports).toEqual([]);
      tree.delete();
      parser.delete();
    });
  });

  // ---- Generator functions (#746) ----

  describe("generator functions", () => {
    it("extracts sync and async generator declarations alongside plain functions", () => {
      const { tree, parser, root } = parse(`function* syncGen(n: number): Generator<number> { yield n; }
async function* asyncGen(): AsyncGenerator<number> { yield 4; }
function plain(): number { return 1; }
`);
      const result = extractor.extractStructure(root);

      expect(result.functions.map((f) => f.name)).toEqual([
        "syncGen",
        "asyncGen",
        "plain",
      ]);
      const syncGen = result.functions.find((f) => f.name === "syncGen")!;
      expect(syncGen.params).toEqual(["n"]);
      expect(syncGen.returnType).toBe("Generator<number>");
      expect(syncGen.lineRange).toEqual([1, 1]);

      tree.delete();
      parser.delete();
    });

    it("extracts and exports exported generator declarations", () => {
      const { tree, parser, root } = parse(`export function* syncGen(): Generator<number> { yield 3; }
export async function* asyncGen(): AsyncGenerator<number> { yield 4; }
`);
      const result = extractor.extractStructure(root);

      expect(result.functions.map((f) => f.name)).toEqual([
        "syncGen",
        "asyncGen",
      ]);
      expect(result.exports).toEqual([
        { name: "syncGen", lineNumber: 1, isDefault: false },
        { name: "asyncGen", lineNumber: 2, isDefault: false },
      ]);

      tree.delete();
      parser.delete();
    });

    it("extracts generator function expressions assigned to variables", () => {
      const { tree, parser, root } = parse(`const gen = function* (): Generator<number> { yield 1; };
export const exportedGen = async function* () { yield 2; };
`);
      const result = extractor.extractStructure(root);

      expect(result.functions.map((f) => f.name)).toEqual([
        "gen",
        "exportedGen",
      ]);
      expect(result.exports.map((e) => e.name)).toEqual(["exportedGen"]);

      tree.delete();
      parser.delete();
    });

    it("attributes calls inside generators to the generator in the call graph", () => {
      const { tree, parser, root } = parse(`function* fromDecl() {
  yield helperA();
}
const fromExpr = async function* () {
  yield await helperB();
};
`);
      const entries = extractor.extractCallGraph(root);

      expect(entries).toEqual([
        { caller: "fromDecl", callee: "helperA", lineNumber: 2 },
        { caller: "fromExpr", callee: "helperB", lineNumber: 5 },
      ]);

      tree.delete();
      parser.delete();
    });
  });

  // ---- Function values wrapped in a call, array or object ----
  //
  // A declarator whose value is a call was previously skipped outright, so the
  // dominant idioms of modern React/TypeScript produced no symbol at all and
  // their files dropped out of the graph: forwardRef and memo components, cva
  // variants, Redux createSlice, TanStack column tables.

  describe("extractStructure - wrapped function values", () => {
    const names = (code: string): string[] => {
      const { tree, parser, root } = parse(code);
      const result = extractor.extractStructure(root);
      const out = result.functions.map((f) => f.name);
      tree.delete();
      parser.delete();
      return out;
    };

    it("extracts a component wrapped in forwardRef", () => {
      expect(
        names(`const Button = forwardRef((props, ref) => { return null; });`),
      ).toContain("Button");
    });

    it("extracts a component wrapped in memo", () => {
      expect(
        names(`const Card = memo(function Inner() { return null; });`),
      ).toContain("Card");
    });

    it("extracts through a member-call wrapper such as React.forwardRef", () => {
      expect(
        names(`const Input = React.forwardRef((p, ref) => { return null; });`),
      ).toContain("Input");
    });

    it("extracts a slice whose handlers sit inside an object argument", () => {
      expect(
        names(`const slice = createSlice({
  reducers: { setX: (state, action) => { state.x = action.payload; } },
});`),
      ).toEqual(["slice.reducers.setX"]);
    });

    it("extracts a table whose cell renderers sit inside an array", () => {
      expect(
        names(`const columns = [{ accessorKey: "id", cell: (row) => row.id }];`),
      ).toEqual(["columns[0].cell"]);
    });

    it("extracts a constructed value carrying a callback", () => {
      expect(
        names(`const client = new QueryClient({ retry: () => false });`),
      ).toEqual(["client.retry"]);
    });

    // Guard against the obvious over-correction: a const bound to a plain
    // value is not a function and must not become one.
    it("does not invent a symbol for a plain literal", () => {
      const out = names(`const answer = 42;
const label = "hello";
const config = { retries: 3, verbose: true };
const list = [1, 2, 3];`);
      expect(out).not.toContain("answer");
      expect(out).not.toContain("label");
      expect(out).not.toContain("config");
      expect(out).not.toContain("list");
    });

    // Regression guards: the direct forms must keep working.
    it("still extracts a direct arrow function", () => {
      expect(names(`const add = (a: number, b: number) => a + b;`)).toContain(
        "add",
      );
    });

    it("still extracts a direct function expression", () => {
      expect(names(`const run = function () { return 1; };`)).toContain("run");
    });
  });
});

describe("TypeScriptExtractor - file-scope calls", () => {
  const extractor = new TypeScriptExtractor();
  const calls = (code: string) => {
    const { tree, parser, root } = parse(code);
    const result = extractor.extractCallGraph(root);
    tree.delete();
    parser.delete();
    return result;
  };

  it("attributes a top-level main() call to <file>", () => {
    const result = calls(`function main() {}\nmain();\n`);
    expect(result).toContainEqual({ caller: "<file>", callee: "main", lineNumber: 2 });
  });

  it("captures app.use at module scope", () => {
    const result = calls(`const app = express();\napp.use(router);\n`);
    expect(result).toContainEqual({ caller: "<file>", callee: "express", lineNumber: 1 });
    expect(result).toContainEqual({ caller: "<file>", callee: "app.use", lineNumber: 2 });
  });

  it("captures calls inside a top-level IIFE", () => {
    const result = calls(`(function () {\n  boot();\n})();\n`);
    expect(result).toContainEqual({ caller: "<anonymous@1:2>", callee: "boot", lineNumber: 2 });
  });

  it("captures calls inside an anonymous forEach callback at file scope", () => {
    const result = calls(`items.forEach((x) => {\n  register(x);\n});\n`);
    expect(result).toContainEqual({ caller: "<file>", callee: "items.forEach", lineNumber: 1 });
    expect(result).toContainEqual({ caller: "<anonymous@1:15>", callee: "register", lineNumber: 2 });
  });

  it("keeps attributing calls inside named functions to the function", () => {
    const result = calls(`function a() {\n  b();\n  [1].forEach(() => c());\n}\n`);
    expect(result.find(entry => entry.callee === "b")?.caller).toBe("a");
    expect(result.find(entry => entry.callee === "[1].forEach")?.caller).toBe("a");
    expect(result.find(entry => entry.callee === "c")?.caller).toMatch(/^<anonymous@/);
    expect(result.some((e) => e.caller === "<file>")).toBe(false);
  });
});

describe("TypeScriptExtractor - interfaces, enums, type aliases and namespaces", () => {
  const extractor = new TypeScriptExtractor();

  function analyze(code: string) {
    const { tree, parser, root } = parse(code);
    const result = extractor.extractStructure(root);
    tree.delete();
    parser.delete();
    return result;
  }

  it("extracts an interface with its properties and methods", () => {
    const result = analyze(`interface User { id: string; save(): void }`);
    const user = result.classes.find((c) => c.name === "User");
    expect(user).toBeDefined();
    expect(user!.kind).toBe("interface");
    expect(user!.properties).toContain("id");
    expect(user!.methods).toContain("save");
  });

  it("extracts an exported interface and records it in exports", () => {
    const result = analyze(`export interface User { id: string; save(): void }`);
    const user = result.classes.find((c) => c.name === "User");
    expect(user).toBeDefined();
    expect(user!.kind).toBe("interface");
    expect(user!.properties).toContain("id");
    expect(user!.methods).toContain("save");
    expect(result.exports.map((e) => e.name)).toContain("User");
  });

  it("extracts an enum and records its members as properties", () => {
    const result = analyze(`export enum Role { Admin }`);
    const role = result.classes.find((c) => c.name === "Role");
    expect(role).toBeDefined();
    expect(role!.kind).toBe("enum");
    expect(role!.properties).toContain("Admin");
    expect(result.exports.map((e) => e.name)).toContain("Role");
  });

  it("records an exported type alias in exports", () => {
    const result = analyze(`export type Id = string;`);
    expect(result.exports.map((e) => e.name)).toContain("Id");
    expect(result.classes.some((c) => c.name === "Id")).toBe(false);
  });

  it("records an exported namespace in exports", () => {
    const result = analyze(`export namespace NS { export function inner(): void {} }`);
    expect(result.exports.map((e) => e.name)).toContain("NS");
  });

  it("extracts an interface that is exported separately", () => {
    const result = analyze(`interface A {}\nexport { A };`);
    const a = result.classes.find((c) => c.name === "A");
    expect(a).toBeDefined();
    expect(a!.kind).toBe("interface");
    expect(result.exports.map((e) => e.name)).toContain("A");
  });

  it("extracts an exported const enum", () => {
    const result = analyze(`export const enum Flags { A, B = 2 }`);
    const flags = result.classes.find((c) => c.name === "Flags");
    expect(flags).toBeDefined();
    expect(flags!.kind).toBe("enum");
    expect(flags!.properties).toContain("A");
    expect(flags!.properties).toContain("B");
    expect(result.exports.map((e) => e.name)).toContain("Flags");
  });

  it("extracts interfaces, enums, type aliases and namespaces from one file", () => {
    const result = analyze(`export interface User { id: string; save(): void }
export type Id = string;
export enum Role { Admin }
export namespace NS { export function inner(): void {} }
export function f(): void {}
`);
    expect(result.classes.map((c) => c.name)).toEqual(["User", "Role"]);
    const user = result.classes.find((c) => c.name === "User");
    expect(user!.methods).toContain("save");
    expect(user!.properties).toContain("id");
    const role = result.classes.find((c) => c.name === "Role");
    expect(role!.properties).toContain("Admin");
    expect(result.exports.map((e) => e.name)).toEqual(["User", "Id", "Role", "NS", "f"]);
  });
});
