// Tiny pixel-art helpers for the 404 scenes. A sprite is drawn as rows of
// characters, one per pixel ("." is empty), and becomes one SVG path per
// character, so a scene paints a handful of paths instead of hundreds of nodes.

export interface Sprite {
  height: number;
  /** Path data per palette character, in sprite pixels. */
  paths: [string, string][];
  width: number;
}

/** A blank canvas of `width` x `height` pixels. */
export function canvas(width: number, height: number): string[] {
  return Array.from({ length: height }, () => ".".repeat(width));
}

/** Draws `art` onto `rows` with its top-left pixel at (x, y); "." stays see-through. */
export function stamp(
  rows: string[],
  art: readonly string[],
  x: number,
  y: number
): string[] {
  return rows.map((row, rowIndex) => {
    const line = art[rowIndex - y];
    if (line === undefined) {
      return row;
    }
    const pixels = row.split("");
    for (let i = 0; i < line.length; i++) {
      const column = x + i;
      if (line[i] !== "." && column >= 0 && column < pixels.length) {
        pixels[column] = line[i];
      }
    }
    return pixels.join("");
  });
}

/** Turns pixel rows into one path per character, merging horizontal runs. */
export function sprite(rows: readonly string[]): Sprite {
  const paths = new Map<string, string>();
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    let x = 0;
    while (x < row.length) {
      const pixel = row[x];
      let end = x + 1;
      while (end < row.length && row[end] === pixel) {
        end++;
      }
      if (pixel !== ".") {
        const run = `M${x} ${y}h${end - x}v1h${x - end}z`;
        paths.set(pixel, (paths.get(pixel) ?? "") + run);
      }
      x = end;
    }
  }
  return {
    height: rows.length,
    paths: [...paths.entries()],
    width: Math.max(...rows.map((row) => row.length)),
  };
}
