import type { AnalyzerPlugin, StructuralAnalysis, SectionInfo } from "../../types.js";

/**
 * Parses TOML files to extract section headers ([section] and [[array-of-tables]]).
 * Computes section nesting level from dotted key paths (e.g., [tool.poetry] = level 2).
 * Does not parse individual key-value pairs within sections.
 */
export class TOMLParser implements AnalyzerPlugin {
  name = "toml-parser";
  languages = ["toml"];

  analyzeFile(_filePath: string, content: string): StructuralAnalysis {
    const sections = this.extractSections(content);
    return {
      functions: [],
      classes: [],
      imports: [],
      exports: [],
      sections,
    };
  }

  private extractSections(content: string): SectionInfo[] {
    const sections: SectionInfo[] = [];
    const lines = content.split("\n");
    // A multi-line array or string keeps going on the next lines, so a line inside it that
    // starts with `[` (tox's `commands = [ ["pytest"], ]`) is part of the value, not a header.
    let state: ValueState = { depth: 0, openString: null };
    for (let i = 0; i < lines.length; i++) {
      if (state.depth > 0 || state.openString) {
        state = scanValueLine(lines[i], state);
        continue;
      }
      // Match [section] and [[array-of-tables]] headers
      const match = lines[i].match(/^\s*\[(\[?)([^\]]+)\]?\]/);
      if (match) {
        const isArray = match[1] === "[";
        const name = match[2].trim();
        sections.push({
          name: isArray ? `[[${name}]]` : name,
          level: name.split(".").length,
          lineRange: [i + 1, i + 1],
        });
      } else {
        state = scanValueLine(lines[i], state);
      }
    }
    // Fix lineRange end
    for (let i = 0; i < sections.length; i++) {
      const next = sections[i + 1];
      sections[i].lineRange[1] = next ? next.lineRange[0] - 1 : lines.length;
    }
    return sections;
  }
}

interface ValueState {
  depth: number;
  openString: string | null;
}

/** Tracks open brackets and multi-line strings across one line, skipping strings and comments. */
function scanValueLine(line: string, { depth, openString }: ValueState): ValueState {
  for (let j = 0; j < line.length; j++) {
    if (openString) {
      if (line.startsWith(openString, j)) {
        openString = null;
        j += 2;
      } else if (openString === '"""' && line[j] === "\\") j++;
      continue;
    }
    const c = line[j];
    if (c === "#") break;
    if (line.startsWith('"""', j) || line.startsWith("'''", j)) {
      openString = line.slice(j, j + 3);
      j += 2;
    } else if (c === '"' || c === "'") {
      for (j++; j < line.length && line[j] !== c; j++) if (c === '"' && line[j] === "\\") j++;
    } else if (c === "[" || c === "{") depth++;
    else if (c === "]" || c === "}") depth--;
  }
  return { depth: Math.max(depth, 0), openString };
}
