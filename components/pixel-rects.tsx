/**
 * A pixel-art icon's pixels on a 256 grid, as "x,y x,y …": one 14 px <rect>
 * (rx 1) each, the same elements as writing them out.
 */
export function PixelRects({ pixels }: { pixels: string }) {
  return pixels.split(" ").map((pixel, index) => {
    const [x, y] = pixel.split(",");
    // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list, and an icon may repeat a pixel
    return <rect height="14" key={index} rx="1" width="14" x={x} y={y} />;
  });
}
