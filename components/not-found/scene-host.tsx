"use client";

import { type ComponentType, useEffect, useState } from "react";

import { whenPageIdle } from "@/lib/page-activity";

import type { Scene, SceneProps } from "./scenes";

interface SceneHostProps {
  /** Called once, in the same render that first paints the scene. */
  onReady: () => void;
  running: boolean;
  scene: Scene;
  tabVisible: boolean;
}

/**
 * Loads the scene's art after hydration, once the tab is visible and the
 * page is idle. A failed import leaves the stage empty and the recovery
 * links visible. The art is decorative: hidden from assistive technology
 * and from the pointer.
 */
export function SceneHost({
  onReady,
  running,
  scene,
  tabVisible,
}: SceneHostProps) {
  const [Art, setArt] = useState<ComponentType<SceneProps> | null>(null);
  const loaded = Art !== null;

  useEffect(() => {
    if (loaded || !tabVisible) {
      return;
    }
    let cancelled = false;
    const cancelIdle = whenPageIdle(() => {
      scene.load().then(
        (component) => {
          if (!cancelled) {
            setArt(() => component);
            onReady();
          }
        },
        () => {
          // Keep the recovery panel; there is nothing to show.
        }
      );
    });
    return () => {
      cancelled = true;
      cancelIdle();
    };
  }, [loaded, onReady, scene, tabVisible]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
      data-scene-state={loaded ? "ready" : "loading"}
    >
      {Art ? <Art running={running} /> : null}
    </div>
  );
}
