import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "input-otp",
  behaviors: [
    {
      id: "fill",
      title: "Enter the 6-digit unlock code",
      intent: "Fill every slot of a one-time code",
      inputs: { code: { type: "string", default: "424242" } },
      steps: [{ ref: "Unlock code", action: "setValue", args: ["{{code}}"] }],
      // The code is a secret: agents read "[redacted]", never the digits.
      expect: [
        { ref: "Unlock code", state: { value: "[redacted]" } },
        { dom: { selector: "[data-slot='otp-input'][data-complete]" } },
        {
          dom: {
            selector: "[data-slot='otp-input-slot'][data-filled]",
            count: 6,
          },
        },
      ],
    },
    {
      id: "clear",
      title: "Clear the code",
      intent: "Empty every slot",
      steps: [{ ref: "Unlock code", action: "clear" }],
      expect: [
        { ref: "Unlock code", state: { value: "" } },
        // Change events redact the code even when it empties.
        { change: { key: "value", ref: "Unlock code" } },
      ],
    },
    {
      id: "partial",
      title: "Enter part of the code",
      intent: "Fill only the first slots",
      steps: [{ ref: "Unlock code", action: "setValue", args: ["123"] }],
      expect: [
        { ref: "Unlock code", state: { value: "[redacted]" } },
        {
          dom: {
            selector: "[data-slot='otp-input-slot'][data-filled]",
            count: 3,
          },
        },
      ],
    },
  ],
});
