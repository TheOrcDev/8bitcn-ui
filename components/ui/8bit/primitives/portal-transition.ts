/**
 * portal-transition: the UI SDK primitive behind the PortalTransition block's
 * portal image. Pressing it (or an agent's `enter`) starts the trip: the phase
 * goes "idle" → "transition", and after `duration` to "arrived".
 *
 * Options
 * - `phase` + `onPhaseChange(phase, details)`: controlled. `details.reason` is
 *   "trigger-press" when the trip starts and "timeout" when it lands.
 * - `defaultPhase`: uncontrolled start (default "idle").
 * - `duration`: how long the transition lasts, in ms (default 800).
 * - `onEnter()`: called once the trip lands.
 *
 * State (in the agent snapshot): `phase`.
 *
 * Api, and the agent's action
 * - `enter()`: starts the trip. Refused while one is under way.
 *
 * Slots
 * - `root`: the portal button. Name it with `aria-label`. It's disabled while
 *   the trip is under way and carries `data-phase`.
 */
import {
  type ChangeDetails,
  createChange,
  definePrimitive,
} from "@ui-sdk/core";

export type PortalPhase = "idle" | "transition" | "arrived";

export type PortalReason = "trigger-press" | "timeout";

export interface PortalTransitionOptions {
  defaultPhase?: PortalPhase;
  /** How long the transition lasts, in ms. Defaults to 800. */
  duration?: number;
  onEnter?: () => void;
  onPhaseChange?: (
    phase: PortalPhase,
    details: ChangeDetails<PortalReason>
  ) => void;
  phase?: PortalPhase;
}

export interface PortalTransitionState {
  phase: PortalPhase;
}

export const PORTAL_DEFAULT_DURATION = 800;

function durationOf(options: PortalTransitionOptions) {
  const { duration } = options;
  return typeof duration === "number" && Number.isFinite(duration) && duration >= 0
    ? duration
    : PORTAL_DEFAULT_DURATION;
}

export const portalTransition = definePrimitive({
  name: "portal-transition",
  options: {
    phase: "string",
    defaultPhase: "string",
    duration: "number",
    onPhaseChange: "callback",
    onEnter: "callback",
  },
  controlled: ["phase"],
  state: (options: PortalTransitionOptions): PortalTransitionState => ({
    phase: options.phase ?? options.defaultPhase ?? "idle",
  }),
  sync: (options) => (options.phase === undefined ? {} : { phase: options.phase }),
  api: (context) => {
    const change = createChange(context);
    let timer: ReturnType<typeof setTimeout> | undefined;
    context.onDestroy(() => clearTimeout(timer));

    return {
      /** Starts the trip through the portal. */
      enter(event?: Event) {
        if (context.store.get().phase === "transition") {
          throw new Error("The portal is already open: wait until the trip lands.");
        }
        if (!change("phase", "transition", { reason: "trigger-press", event })) {
          return false;
        }
        clearTimeout(timer);
        timer = setTimeout(() => {
          timer = undefined;
          change("phase", "arrived", { reason: "timeout" });
          context.options().onEnter?.();
        }, durationOf(context.options()));
        return true;
      },
    };
  },
  slots: (slot) => ({
    root: slot<Record<never, never>, PortalTransitionState>({
      role: "button",
      focus: "native",
      press: ({ api }, event) => {
        api.enter(event);
      },
      state: (state) => ({ phase: state.phase }),
      attrs: (state) => ({
        "data-phase": state.phase,
        disabled: state.phase === "transition" ? "" : undefined,
      }),
    }),
  }),
  agent: { actions: ["enter"] },
});
