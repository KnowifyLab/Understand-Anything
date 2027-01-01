import { describe, expect, it } from "vitest";
import { EDGE_STROKE, EDGE_LABEL_FILL, CONTAINER_BORDER } from "../utils/edgeTheme.ts";
import { deriveThemeVariables } from "../themes/theme-engine.ts";
import { PRESETS } from "../themes/presets.ts";

// Every colour the graph paints on an edge, edge label or container outline.
const STYLE_VALUES: string[] = [
  ...Object.values(EDGE_STROKE),
  ...Object.values(EDGE_LABEL_FILL),
  ...Object.values(CONTAINER_BORDER),
];

const EDGE_VARIABLES = [
  "--color-edge",
  "--color-edge-soft",
  "--color-edge-medium",
  "--color-edge-strong",
  "--color-edge-dim",
  "--color-edge-dot",
];

function referencedVariables(value: string): string[] {
  return [...value.matchAll(/var\((--color-[a-z0-9-]+)\)/g)].map((match) => match[1]);
}

function alphaOf(rgba: string): number {
  const match = /^rgba\([^)]*,\s*([0-9.]+)\)$/.exec(rgba);
  if (!match) throw new Error(`expected an rgba() colour, got: ${rgba}`);
  return Number(match[1]);
}

describe("theme-aware edge styling", () => {
  it("references theme variables instead of hardcoded colours", () => {
    for (const value of STYLE_VALUES) {
      expect(value, value).not.toMatch(/#[0-9a-f]{3,8}\b/i);
      expect(value, value).not.toMatch(/\brgba?\(/i);
      expect(referencedVariables(value).length, value).toBeGreaterThan(0);
    }
  });

  it("defines every referenced variable for every preset and accent", () => {
    for (const preset of PRESETS) {
      for (const accent of preset.accentSwatches) {
        const variables = deriveThemeVariables({ presetId: preset.id, accentId: accent.id });
        for (const value of STYLE_VALUES) {
          for (const name of referencedVariables(value)) {
            expect(variables[name], `${preset.id}/${accent.id} ${name}`).toBeTruthy();
          }
        }
        for (const name of EDGE_VARIABLES) {
          expect(variables[name], `${preset.id}/${accent.id} ${name}`).toMatch(/^rgba\(/);
        }
      }
    }
  });

  it("derives edge colours from the active accent", () => {
    const gold = deriveThemeVariables({ presetId: "dark-gold", accentId: "gold" });
    const ocean = deriveThemeVariables({ presetId: "dark-gold", accentId: "ocean" });

    expect(gold["--color-edge"]).toContain("212, 165, 116");
    expect(ocean["--color-edge"]).toContain("91, 164, 207");
    expect(gold["--color-edge"]).not.toBe(ocean["--color-edge"]);
    expect(gold["--color-edge-strong"]).not.toBe(ocean["--color-edge-strong"]);
  });

  it("uses stronger edge opacity on light presets so lines stay visible", () => {
    const dark = deriveThemeVariables({ presetId: "dark-gold", accentId: "gold" });
    const light = deriveThemeVariables({ presetId: "light-minimal", accentId: "indigo" });

    for (const name of EDGE_VARIABLES) {
      expect(alphaOf(light[name]), name).toBeGreaterThan(alphaOf(dark[name]));
    }
  });

  it("keeps the dark-gold default edge strengths", () => {
    const gold = deriveThemeVariables({ presetId: "dark-gold", accentId: "gold" });

    expect(alphaOf(gold["--color-edge"])).toBeCloseTo(0.4);
    expect(alphaOf(gold["--color-edge-soft"])).toBeCloseTo(0.25);
    expect(alphaOf(gold["--color-edge-medium"])).toBeCloseTo(0.5);
    expect(alphaOf(gold["--color-edge-strong"])).toBeCloseTo(0.8);
    expect(alphaOf(gold["--color-edge-dim"])).toBeCloseTo(0.08);
    expect(alphaOf(gold["--color-edge-dot"])).toBeCloseTo(0.15);
  });
});
