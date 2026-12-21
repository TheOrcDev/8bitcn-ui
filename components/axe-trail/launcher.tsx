"use client";

import { type ComponentType, useEffect, useState } from "react";

import { Button } from "@/components/ui/8bit/button";

// The game is its own chunk: this launcher is all /play ships up front, and
// no other page imports either of them.
const loadGame = () => import("@/components/axe-trail/game");

export function AxeTrailLauncher() {
  const [Game, setGame] = useState<ComponentType | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "failed">("idle");

  // Warm the chunk when the browser is idle, so Start feels instant.
  useEffect(() => {
    const warm = () => {
      loadGame().catch(() => {
        // Start tries again and shows the error.
      });
    };
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(warm, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(warm, 1500);
    return () => clearTimeout(id);
  }, []);

  const start = () => {
    setState("loading");
    loadGame().then(
      (mod) => setGame(() => mod.default),
      () => setState("failed")
    );
  };

  if (Game) {
    return <Game />;
  }

  return (
    <div className="flex flex-col items-center justify-center gap-4 border-4 border-foreground bg-[#1a1a2e] px-4 py-16 text-center text-white dark:border-ring">
      <p className="retro text-2xl sm:text-4xl">Axe Trail</p>
      <p className="max-w-md text-white/80 text-xs">
        Forest, bog and ash stand between the orc and the Sky Forge.
      </p>
      <Button disabled={state === "loading"} onClick={start}>
        {state === "loading" ? "Loading..." : "Start"}
      </Button>
      {state === "failed" ? (
        <p className="text-xs" role="alert">
          The game could not load. Check your connection and press Start again.
        </p>
      ) : null}
    </div>
  );
}
