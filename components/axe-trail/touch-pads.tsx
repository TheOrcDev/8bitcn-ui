import type { ReactNode, PointerEvent as ReactPointerEvent } from "react";

import { cn } from "@/lib/utils";

export type PadAction = "left" | "right" | "jump" | "attack" | "dash";

interface TouchPadsProps {
  dash: boolean;
  onPress: (action: PadAction, down: boolean) => void;
}

function Arrow({ flip }: { flip?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={cn("size-5", flip && "-scale-x-100")}
      shapeRendering="crispEdges"
      viewBox="0 0 8 8"
    >
      <path d="M5 1h1v6H5zM4 2h1v4H4zM3 3h1v2H3z" fill="currentColor" />
    </svg>
  );
}

function Pad({
  action,
  children,
  label,
  onPress,
}: {
  action: PadAction;
  children: ReactNode;
  label: string;
  onPress: TouchPadsProps["onPress"];
}) {
  const down = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    onPress(action, true);
  };
  const up = () => onPress(action, false);
  return (
    <button
      aria-label={label}
      className="retro grid size-14 touch-none select-none place-items-center border-4 border-foreground bg-card text-[10px] text-card-foreground active:translate-y-0.5 active:bg-muted dark:border-ring"
      onContextMenu={(event) => event.preventDefault()}
      onLostPointerCapture={up}
      onPointerCancel={up}
      onPointerDown={down}
      onPointerUp={up}
      type="button"
    >
      {children}
    </button>
  );
}

/** On-screen pads for touch: move on the left, actions on the right. */
export function TouchPads({ dash, onPress }: TouchPadsProps) {
  return (
    <div
      className="flex items-end justify-between gap-4 pt-3"
      data-touch-pads=""
    >
      <div className="flex gap-3">
        <Pad action="left" label="Move left" onPress={onPress}>
          <Arrow />
        </Pad>
        <Pad action="right" label="Move right" onPress={onPress}>
          <Arrow flip />
        </Pad>
      </div>
      <div className="flex items-end gap-3">
        {dash ? (
          <Pad action="dash" label="Chop-dash" onPress={onPress}>
            DASH
          </Pad>
        ) : null}
        <Pad action="attack" label="Swing axe" onPress={onPress}>
          AXE
        </Pad>
        <Pad action="jump" label="Jump" onPress={onPress}>
          JUMP
        </Pad>
      </div>
    </div>
  );
}
