"use client";

import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { Badge } from "@/components/ui/8bit/badge";
import { Button } from "@/components/ui/8bit/button";
import { Kbd } from "@/components/ui/8bit/kbd";
import { useSceneMotion } from "@/hooks/use-scene-motion";

import { ACTION_CLASS, Frame } from "./frame";
import { SceneHost } from "./scene-host";
import { SCENES } from "./scenes";
import { SearchAction } from "./search-action";
import { onWakeInput } from "./wake-input";

// A tap that wakes the page must not also press a link it just revealed.
const ARM_DELAY_MS = 400;
const ACTION_SELECTOR = "a[href], button:not([disabled])";

export interface WakePanelProps {
  /** Links that work without JavaScript, rendered on the server. */
  actions: ReactNode;
  heading: ReactNode;
  /** The visitor already moved before this panel loaded. */
  startAwake?: boolean;
}

/**
 * The 404 screensaver. The recovery panel is visible on the server and the
 * first client render. Once the scene's art is ready, and only if nobody
 * has moved yet, the panel tucks away (still in the accessibility tree and
 * the tab order) while the scene plays. Any key, pointer move, press, touch,
 * wheel or focus wakes it for good: the loop stops and the panel returns.
 */
export function WakePanel({
  actions,
  heading,
  startAwake = false,
}: WakePanelProps) {
  const scene = SCENES[0];
  const { reducedMotion, tabVisible } = useSceneMotion();
  const [ready, setReady] = useState(false);
  const [awake, setAwake] = useState(startAwake);
  const [armed, setArmed] = useState(true);
  const hintRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const sleeping = ready && !awake && !reducedMotion;
  const running = sleeping && tabVisible;

  const markReady = useCallback(() => setReady(true), []);

  const wake = useCallback(() => {
    setAwake(true);
    // The hint goes inert; don't drop keyboard focus with it.
    if (hintRef.current?.contains(document.activeElement)) {
      panelRef.current?.querySelector<HTMLElement>(ACTION_SELECTOR)?.focus();
    }
  }, []);

  // Input before the art is ready also counts: the panel then stays in view.
  useEffect(() => (awake ? undefined : onWakeInput(wake)), [awake, wake]);

  // Hidden actions stay unpressable for a moment after they reappear.
  useEffect(() => {
    if (sleeping) {
      setArmed(false);
      return;
    }
    const timer = setTimeout(() => setArmed(true), ARM_DELAY_MS);
    return () => clearTimeout(timer);
  }, [sleeping]);

  return (
    <Frame
      actions={actions}
      armed={armed}
      heading={heading}
      hint={
        <>
          <Badge variant="secondary">404</Badge>
          <p className="text-muted-foreground text-xs">
            Move, press <Kbd>any key</Kbd> or tap
          </p>
          <Button onClick={wake} size="sm" type="button" variant="outline">
            Show links
          </Button>
        </>
      }
      hintRef={hintRef}
      line={scene.line}
      panelRef={panelRef}
      search={<SearchAction className={ACTION_CLASS} />}
      sleeping={sleeping}
      stage={
        <SceneHost
          onReady={markReady}
          running={running}
          scene={scene}
          tabVisible={tabVisible}
        />
      }
    />
  );
}
