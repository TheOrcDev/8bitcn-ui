"use client";

import { type ComponentType, useEffect, useState } from "react";

import { cn } from "@/lib/utils";

import { ACTION_CLASS, Frame } from "./frame";
import { SCENES } from "./scenes";
import { onWakeInput } from "./wake-input";
import type { WakePanelProps } from "./wake-panel";

type ScreensaverProps = Omit<WakePanelProps, "startAwake">;

// Next.js ships the root not-found boundary's client code with every page,
// so this loader stays tiny: it renders the same frame as the server, notes
// any early input, and imports the wake panel (search, scene host, motion
// rules) only once it is running on an actual 404.
export function Screensaver(props: ScreensaverProps) {
  const [Panel, setPanel] = useState<ComponentType<WakePanelProps> | null>(
    null
  );
  const [startAwake, setStartAwake] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const stopListening = onWakeInput(() => setStartAwake(true));
    import("./wake-panel").then(
      (module) => {
        if (!cancelled) {
          stopListening();
          setPanel(() => module.WakePanel);
        }
      },
      () => {
        // The links already work; keep the static frame.
      }
    );
    return () => {
      cancelled = true;
      stopListening();
    };
  }, []);

  if (Panel) {
    return <Panel {...props} startAwake={startAwake} />;
  }
  return (
    <Frame
      {...props}
      line={SCENES[0].line}
      search={
        // Holds the search button's place (same box) until it can work.
        <span
          aria-hidden="true"
          className={cn(
            ACTION_CLASS,
            "invisible inline-flex items-center justify-center gap-1.5 px-3 font-medium text-sm"
          )}
        >
          <span className="size-4" />
          Search
        </span>
      }
    />
  );
}
