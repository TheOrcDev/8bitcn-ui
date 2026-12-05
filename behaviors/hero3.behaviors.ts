import { defineBehaviors } from "@/lib/behaviors/define";

const ACTIONS = "Hero 3 — With Actions";

// Hero 3 has two local states: without actions it shows a blinking PRESS
// START prompt (its own visible/hidden timer); with actions the buttons take
// the prompt's place.
export default defineBehaviors({
  item: "hero3",
  behaviors: [
    {
      id: "renders",
      title: "Renders the title screen",
      intent: "See the game title, its badge and the three stats",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "8BITCN" } },
        { dom: { text: "COMPONENTS" } },
        { dom: { text: "CONTRIBUTORS" } },
        { dom: { text: "100+" } },
      ],
    },
    {
      id: "press-start",
      title: "Shows the blinking PRESS START",
      intent: "Without actions, the title screen waits on a blinking prompt",
      steps: [],
      expect: [
        {
          dom: {
            selector: "span.opacity-100, span.opacity-0",
            text: "PRESS START",
          },
        },
      ],
    },
    {
      id: "actions",
      title: "Buttons replace the prompt",
      intent: "With actions, NEW GAME and CONTINUE show instead of PRESS START",
      previewTitle: ACTIONS,
      steps: [],
      expect: [
        { dom: { role: "heading", name: "DUNGEON QUEST" } },
        { ref: "NEW GAME", state: { actions: ["press"] } },
        { ref: "CONTINUE", state: { actions: ["press"] } },
      ],
    },
    {
      id: "new-game",
      title: "Press NEW GAME",
      intent: "Start a new game from the title screen",
      previewTitle: ACTIONS,
      steps: [{ ref: "NEW GAME", action: "press" }],
      expect: [{ ref: "NEW GAME", state: { actions: ["press"] } }],
    },
    {
      id: "continue",
      title: "Press CONTINUE",
      intent: "Continue a saved game from the title screen",
      previewTitle: ACTIONS,
      steps: [{ ref: "CONTINUE", action: "press" }],
      expect: [{ ref: "CONTINUE", state: { actions: ["press"] } }],
    },
  ],
});
