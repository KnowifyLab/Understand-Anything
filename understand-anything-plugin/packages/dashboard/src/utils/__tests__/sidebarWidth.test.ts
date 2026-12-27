import { describe, expect, it } from "vitest";
import {
  SIDEBAR_DEFAULT_WIDTH,
  SIDEBAR_KEYBOARD_STEP,
  SIDEBAR_MIN_WIDTH,
  SIDEBAR_STORAGE_KEY,
  clampSidebarWidth,
  readStoredSidebarWidth,
  sidebarMaxWidth,
  stepSidebarWidth,
  widthFromPointer,
  writeStoredSidebarWidth,
} from "../sidebarWidth";

describe("sidebarWidth", () => {
  it("derives the maximum width from 75% of the viewport", () => {
    expect(sidebarMaxWidth(1280)).toBe(960);
    expect(sidebarMaxWidth(1024)).toBe(768);
    expect(sidebarMaxWidth(2000)).toBe(1500);
  });

  it("never lets the maximum fall below the minimum width", () => {
    expect(sidebarMaxWidth(300)).toBe(SIDEBAR_MIN_WIDTH);
    expect(sidebarMaxWidth(0)).toBe(SIDEBAR_MIN_WIDTH);
    expect(sidebarMaxWidth(Number.NaN)).toBe(SIDEBAR_MIN_WIDTH);
  });

  it("clamps widths to the supported range", () => {
    expect(clampSidebarWidth(500, 1280)).toBe(500);
    expect(clampSidebarWidth(2000, 1280)).toBe(960);
    expect(clampSidebarWidth(100, 1280)).toBe(SIDEBAR_MIN_WIDTH);
    expect(clampSidebarWidth(520.6, 1280)).toBe(521);
  });

  it("falls back to the default width for non-finite input", () => {
    expect(clampSidebarWidth(Number.NaN, 1280)).toBe(SIDEBAR_DEFAULT_WIDTH);
    expect(clampSidebarWidth(Number.POSITIVE_INFINITY, 900)).toBe(SIDEBAR_DEFAULT_WIDTH);
    expect(clampSidebarWidth(Number.NaN, 320)).toBe(SIDEBAR_MIN_WIDTH);
  });

  it("converts a pointer x-position on the left handle into a clamped width", () => {
    // Sidebar occupies the right side of a 1200px viewport.
    expect(widthFromPointer(700, 1200)).toBe(500);
    // Dragging past the left limit clamps to 75% of the viewport.
    expect(widthFromPointer(100, 1200)).toBe(900);
    // Dragging past the right limit clamps to the minimum width.
    expect(widthFromPointer(1190, 1200)).toBe(SIDEBAR_MIN_WIDTH);
  });

  it("steps width with arrow keys: left widens, right narrows", () => {
    expect(stepSidebarWidth(360, "left", 1280)).toBe(360 + SIDEBAR_KEYBOARD_STEP);
    expect(stepSidebarWidth(360, "right", 1280)).toBe(360 - SIDEBAR_KEYBOARD_STEP);
    expect(stepSidebarWidth(960, "left", 1280)).toBe(960);
    expect(stepSidebarWidth(SIDEBAR_MIN_WIDTH, "right", 1280)).toBe(SIDEBAR_MIN_WIDTH);
    expect(stepSidebarWidth(280, "right", 1280)).toBe(SIDEBAR_MIN_WIDTH);
  });

  it("reads persisted widths and ignores malformed or unavailable storage", () => {
    expect(readStoredSidebarWidth({ getItem: () => "480" })).toBe(480);
    expect(readStoredSidebarWidth({ getItem: () => "480.4" })).toBe(480);
    expect(readStoredSidebarWidth({ getItem: () => null })).toBeNull();
    expect(readStoredSidebarWidth({ getItem: () => "wide" })).toBeNull();
    expect(readStoredSidebarWidth({ getItem: () => "" })).toBeNull();
    expect(readStoredSidebarWidth(null)).toBeNull();
    expect(
      readStoredSidebarWidth({
        getItem: () => {
          throw new Error("storage disabled");
        },
      }),
    ).toBeNull();
  });

  it("writes rounded widths and swallows storage errors", () => {
    let writtenKey: string | null = null;
    let writtenValue: string | null = null;
    writeStoredSidebarWidth(
      {
        setItem: (key: string, value: string) => {
          writtenKey = key;
          writtenValue = value;
        },
      },
      431.7,
    );
    expect(writtenKey).toBe(SIDEBAR_STORAGE_KEY);
    expect(writtenValue).toBe("432");

    expect(() =>
      writeStoredSidebarWidth(
        {
          setItem: () => {
            throw new Error("quota exceeded");
          },
        },
        400,
      ),
    ).not.toThrow();
    expect(() => writeStoredSidebarWidth(null, 400)).not.toThrow();
  });
});
