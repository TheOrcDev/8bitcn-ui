import { defineBehaviors } from "@/lib/behaviors/define";

// Portal Transition: the portal image is the portal-transition primitive
// (components/ui/8bit/primitives/portal-transition.ts), named "Fast travel".
// `enter` moves its phase from "idle" to "transition", and 800 ms later to
// "arrived". The "Enter Portal" button is a link to /docs, so no behavior
// presses it.
export default defineBehaviors({
  item: "portal-transition",
  behaviors: [
    {
      id: "read",
      title: "Read the portal's phase",
      intent: "See that the portal is idle and ready",
      steps: [],
      expect: [{ ref: "Fast travel", state: { phase: "idle" } }],
    },
    {
      id: "enter",
      title: "Enter the portal",
      intent: "Start the trip; the phase becomes transition",
      steps: [{ ref: "Fast travel", action: "enter" }],
      expect: [
        { ref: "Fast travel", state: { phase: "transition" } },
        { change: { key: "phase", value: "transition", source: "agent" } },
        { dom: { selector: "[data-slot='badge']", text: "Traveling..." } },
      ],
    },
    {
      id: "arrive",
      title: "Arrive in the next realm",
      intent: "Wait for the trip to land; the phase becomes arrived",
      steps: [],
      expect: [
        { ref: "Fast travel", state: { phase: "arrived" } },
        { dom: { text: "No cooldown required." } },
      ],
    },
    {
      id: "travel-again",
      title: "Travel again and land",
      intent: "Enter once more; there is no cooldown",
      steps: [{ ref: "Fast travel", action: "enter" }],
      expect: [
        { change: { key: "phase", value: "transition" } },
        { ref: "Fast travel", state: { phase: "arrived" } },
      ],
    },
  ],
});
