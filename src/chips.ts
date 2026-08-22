export type Chip = {
  id: string;
  label: string;
  key: string;
};

export type ChipBox = Chip & {
  x: number;
  y: number;
  width: number;
};

export const DEFAULT_CHIPS: Chip[] = [
  { id: "retry", label: "retry", key: "1" },
  { id: "shorter", label: "shorter", key: "2" },
  { id: "quit", label: "quit", key: "q" },
];

export function formatChip(chip: Chip): string {
  return `[${chip.key}] ${chip.label}`;
}

export function layoutChips(chips: Chip[], originX = 1, originY = 1, gap = 2): ChipBox[] {
  let x = originX;
  return chips.map((chip) => {
    const text = formatChip(chip);
    const box: ChipBox = { ...chip, x, y: originY, width: text.length };
    x += text.length + gap;
    return box;
  });
}

export function renderChipRow(boxes: ChipBox[]): string {
  return boxes.map((box) => formatChip(box)).join("  ");
}

export function hitTest(boxes: ChipBox[], x: number, y: number): ChipBox | null {
  for (const box of boxes) {
    if (y === box.y && x >= box.x && x < box.x + box.width) return box;
  }
  return null;
}

export function keyMatch(chips: Chip[], key: string): Chip | null {
  const k = key.toLowerCase();
  return chips.find((chip) => chip.key.toLowerCase() === k) ?? null;
}

/** Parse xterm SGR mouse: ESC [ < btn ; x ; y M/m */
export function parseSgrMouse(seq: string): { button: number; x: number; y: number; press: boolean } | null {
  const match = seq.match(/\u001b\[<(\d+);(\d+);(\d+)([Mm])/);
  if (!match) return null;
  return {
    button: Number(match[1]),
    x: Number(match[2]),
    y: Number(match[3]),
    press: match[4] === "M",
  };
}

export function actionFromInput(chips: Chip[], boxes: ChipBox[], input: string): string | null {
  const mouse = parseSgrMouse(input);
  if (mouse?.press && mouse.button === 0) {
    return hitTest(boxes, mouse.x, mouse.y)?.id ?? null;
  }
  if (input.length === 1) {
    return keyMatch(chips, input)?.id ?? null;
  }
  return null;
}
