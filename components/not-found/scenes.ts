import type { ComponentType } from "react";

export interface SceneProps {
  /** False pauses every animation at its current frame. */
  running: boolean;
}

export interface Scene {
  id: string;
  /** Shown above the heading once the visitor wakes the page. */
  line: string;
  /** One explicit dynamic import per scene, so each is its own lazy chunk. */
  load: () => Promise<ComponentType<SceneProps>>;
}

// Each reviewed scene joins this list (and, later, the per-visit draw).
export const SCENES: readonly Scene[] = [
  {
    id: "cloud-post",
    line: "That address floated away.",
    load: () => import("./cloud-post").then((module) => module.CloudPost),
  },
];
