import { defineBehaviors } from "@/lib/behaviors/define";

const SETTINGS = "8-bit Tabs with settings";

export default defineBehaviors({
  item: "tabs",
  behaviors: [
    {
      id: "select-password",
      title: "Select the Password tab",
      intent: "Switch the profile to its Password tab",
      steps: [{ ref: "Profile", action: "setValue", args: ["Password"] }],
      expect: [
        { ref: "Profile", state: { value: "password" } },
        { change: { key: "value", value: "password", source: "agent" } },
      ],
    },
    {
      id: "select-account",
      title: "Select the Account tab",
      intent: "Switch back to the Account tab",
      steps: [{ ref: "Profile", action: "setValue", args: ["Account"] }],
      expect: [{ ref: "Profile", state: { value: "account" } }],
    },
    {
      id: "unknown-tab",
      title: "Refuse a tab that isn't there",
      intent: "Tabs are a closed list: an unknown tab changes nothing",
      steps: [{ ref: "Profile", action: "setValue", args: ["Inventory"] }],
      expect: [
        { ref: "Profile", refused: "Inventory" },
        { ref: "Profile", state: { value: "account" } },
      ],
    },
    {
      id: "pattern",
      title: "Tabs pattern",
      intent:
        "Check tablist, tabs, panels and arrow keys against the ARIA tabs pattern",
      ciOnly: true,
      steps: [],
      expect: [],
      pattern: { name: "tabs", ref: "Profile" },
    },
    {
      id: "reveal-field",
      title: "Type a player tag on Display",
      intent:
        "Reach a text field on a tab that isn't selected: the bridge selects Display first",
      previewTitle: SETTINGS,
      steps: [{ ref: "Player tag", action: "setValue", args: ["ORC"] }],
      expect: [
        { ref: "Player tag", state: { value: "ORC" } },
        { ref: "Game options", state: { value: "display" } },
      ],
    },
    {
      id: "select-audio",
      title: "Select the Audio tab",
      intent: "Go back to the Audio tab",
      previewTitle: SETTINGS,
      steps: [{ ref: "Game options", action: "setValue", args: ["Audio"] }],
      expect: [{ ref: "Game options", state: { value: "audio" } }],
    },
  ],
});
