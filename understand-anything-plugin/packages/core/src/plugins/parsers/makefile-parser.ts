import type { AnalyzerPlugin, StructuralAnalysis, StepInfo } from "../../types.js";

/** Lines starting with these are not rules, even with a colon in them (`include a:b`). */
const MAKE_DIRECTIVES = new Set([
  "define", "else", "export", "ifdef", "ifeq", "ifndef", "ifneq", "include", "-include", "sinclude",
  "override", "undefine", "unexport", "vpath",
]);

/**
 * Parses Makefiles to extract build targets and their line ranges.
 * Filters out special Make targets (e.g., .PHONY, .DEFAULT, .SUFFIXES) and variable assignments.
 * Does not parse target dependencies or recipe commands.
 */
export class MakefileParser implements AnalyzerPlugin {
  name = "makefile-parser";
  languages = ["makefile"];

  analyzeFile(_filePath: string, content: string): StructuralAnalysis {
    const steps = this.extractTargets(content);
    return {
      functions: [],
      classes: [],
      imports: [],
      exports: [],
      steps,
    };
  }

  private extractTargets(content: string): StepInfo[] {
    const targets: StepInfo[] = [];
    const lines = content.split("\n");
    for (let i = 0; i < lines.length; i++) {
      const names = this.ruleTargets(lines[i]);
      // An `=` before the first `:` makes the line an assignment whose value holds a colon
      // (`OBJ = $(SRC:.c=.o)`, `URL = https://...`), not a rule.
      const equals = lines[i].indexOf("=");
      const isAssignment = equals !== -1 && equals < lines[i].indexOf(":");
      if (names.length > 0 && !isAssignment && !lines[i].includes(":=") && !lines[i].includes("?=")) {
        // Find end of target (next non-indented non-empty line or EOF)
        let endLine = i + 1;
        while (endLine < lines.length) {
          const nextLine = lines[endLine];
          if (nextLine === "" || nextLine.startsWith("\t") || nextLine.startsWith("  ")) {
            endLine++;
          } else {
            break;
          }
        }
        for (const name of names) targets.push({ name, lineRange: [i + 1, endLine] });
      }
    }
    return targets;
  }

  /**
   * Names before the first `:` of a rule line, e.g. `bin/app` or `build test`.
   * Special targets (.PHONY, .DEFAULT), pattern rules (`%.o`) and names built from
   * variables (`$(BIN)`) are left out: none of them is a target name as written.
   */
  private ruleTargets(line: string): string[] {
    const colon = line.indexOf(":");
    if (colon <= 0 || /^[\s#]/.test(line)) return [];
    const words = line.slice(0, colon).replace(/&$/, "").trim().split(/\s+/);
    if (MAKE_DIRECTIVES.has(words[0])) return [];
    return words.filter(word => /^[\w./+@-]+$/.test(word) && (!word.startsWith(".") || word.includes("/")));
  }
}
