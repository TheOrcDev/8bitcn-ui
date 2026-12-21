"use client";

import { useEffect, useRef } from "react";

// Next.js ships the root not-found boundary's client code with every page,
// so this stays tiny: the scene itself is a separate chunk, imported only
// once this canvas is on screen.
export function Screensaver() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    // The page takeover (see app/not-found.tsx) lasts only while this is
    // mounted, so a 404 kept hidden for back navigation can't hide the next page.
    const page = canvas?.closest("main");
    page?.setAttribute("data-taking-over", "");
    // The site search dialog would open invisibly under the takeover.
    const blockSearchKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
      }
    };
    window.addEventListener("keydown", blockSearchKey, true);

    let cancelled = false;
    let stop: (() => void) | undefined;
    import("./cloud-post-scene").then(
      ({ startCloudPost }) => {
        if (!cancelled && canvas) {
          stop = startCloudPost(canvas);
        }
      },
      () => {
        // The plain sky and the way home are already there.
      }
    );
    return () => {
      cancelled = true;
      stop?.();
      page?.removeAttribute("data-taking-over");
      window.removeEventListener("keydown", blockSearchKey, true);
    };
  }, []);

  return (
    <div aria-hidden="true" className="absolute inset-0">
      <canvas
        className="absolute top-0 left-0 size-full [image-rendering:pixelated]"
        data-scene="cloud-post"
        ref={canvasRef}
      />
    </div>
  );
}
