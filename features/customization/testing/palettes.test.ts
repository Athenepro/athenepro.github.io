import { luminance } from "@mantine/core";
import { expect, it } from "vitest";
import { paletteOptions } from "@/styles/palettes";

it.each(paletteOptions)(
  "keeps $name text readable on actions, panels and fields",
  ({ colors: c }) => {
    for (const [foreground, background] of [
      [c.nord[0], c.nord[8]],
      [c.dark[9], c.nord[5]],
      [c.gray[7], c.gray[0]],
      [c.red[6], c.gray[0]],
      [c.red[4], c.dark[7]],
      [c.dark[2], c.dark[6]],
    ]) {
      const [low, high] = [luminance(foreground), luminance(background)].sort(
        (a, b) => a - b,
      );
      expect(
        (high + 0.05) / (low + 0.05),
        foreground + " on " + background,
      ).toBeGreaterThanOrEqual(4.5);
    }
  },
);
