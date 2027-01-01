import type { ThemeConfig } from "./types.ts";
import { getAccent, getPreset } from "./presets.ts";

export function hexToRgb(hex: string): string {
  const h = hex.replace("#", "");
  const n = parseInt(h, 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

function deriveFromAccent(accentHex: string, isDark: boolean): Record<string, string> {
  const rgb = hexToRgb(accentHex);
  return {
    "color-border-subtle": `rgba(${rgb}, ${isDark ? 0.12 : 0.1})`,
    "color-border-medium": `rgba(${rgb}, ${isDark ? 0.25 : 0.18})`,
    "glass-bg": isDark ? "rgba(20, 20, 20, 0.8)" : "rgba(255, 255, 255, 0.8)",
    "glass-bg-heavy": isDark ? "rgba(20, 20, 20, 0.95)" : "rgba(255, 255, 255, 0.95)",
    "glass-border": `rgba(${rgb}, ${isDark ? 0.1 : 0.08})`,
    "glass-border-heavy": `rgba(${rgb}, ${isDark ? 0.15 : 0.12})`,
    "scrollbar-thumb": `rgba(${rgb}, 0.2)`,
    "scrollbar-thumb-hover": `rgba(${rgb}, 0.35)`,
    "glow-accent": `rgba(${rgb}, 0.15)`,
    "glow-accent-strong": `rgba(${rgb}, 0.4)`,
    "glow-accent-pulse": `rgba(${rgb}, 0.6)`,
    // Edge strokes follow the accent. Light presets need more opacity to stay
    // visible against their pale backgrounds.
    "color-edge": `rgba(${rgb}, ${isDark ? 0.4 : 0.5})`,
    "color-edge-soft": `rgba(${rgb}, ${isDark ? 0.25 : 0.35})`,
    "color-edge-medium": `rgba(${rgb}, ${isDark ? 0.5 : 0.6})`,
    "color-edge-strong": `rgba(${rgb}, ${isDark ? 0.8 : 0.85})`,
    "color-edge-dim": `rgba(${rgb}, ${isDark ? 0.08 : 0.12})`,
    "color-edge-dot": `rgba(${rgb}, ${isDark ? 0.15 : 0.2})`,
    "color-accent-overlay-bg": `rgba(${rgb}, 0.05)`,
    "color-accent-overlay-border": `rgba(${rgb}, 0.25)`,
    "kbd-bg": `rgba(${rgb}, 0.1)`,
  };
}

/**
 * Every CSS custom property the theme engine writes to :root for `config`,
 * keyed by property name. Pure so tests can verify that components only
 * reference variables the engine actually defines.
 */
export function deriveThemeVariables(config: ThemeConfig): Record<string, string> {
  const preset = getPreset(config.presetId);
  const accent = getAccent(preset, config.accentId);
  const variables: Record<string, string> = {};

  for (const [key, value] of Object.entries(preset.colors)) {
    variables[`--color-${key}`] = value;
  }
  variables["--color-accent"] = accent.accent;
  variables["--color-accent-dim"] = accent.accentDim;
  variables["--color-accent-bright"] = accent.accentBright;
  for (const [key, value] of Object.entries(deriveFromAccent(accent.accent, preset.isDark))) {
    variables[`--${key}`] = value;
  }
  return variables;
}

export function applyTheme(config: ThemeConfig): void {
  const preset = getPreset(config.presetId);
  const style = document.documentElement.style;

  // 1-3. Apply preset colors, accent colors, and derived values.
  for (const [name, value] of Object.entries(deriveThemeVariables(config))) {
    style.setProperty(name, value);
  }

  // 4. Set data-theme for CSS-only selectors
  document.documentElement.setAttribute("data-theme", preset.isDark ? "dark" : "light");

  // 5. Apply heading font preference
  const fontMap: Record<string, string> = {
    serif: "var(--font-serif)",
    sans: "var(--font-sans)",
    mono: "var(--font-mono)",
  };
  const headingFont = config.headingFont ?? "serif";
  style.setProperty("--font-heading", fontMap[headingFont] ?? fontMap.serif);
}
