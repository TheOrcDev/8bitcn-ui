import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "label",
  behaviors: [
    {
      id: "names-control",
      title: "Label names its checkbox",
      intent: "Find a control by the text of its label",
      steps: [],
      expect: [
        {
          ref: "Accept terms and conditions",
          state: { component: "checkbox", checked: false },
        },
        {
          dom: {
            selector: "label[for='terms']",
            text: "Accept terms and conditions",
          },
        },
      ],
    },
    {
      id: "use-by-label",
      title: "Check the box through its label",
      intent: "Act on a control by its label text",
      steps: [
        {
          ref: "Accept terms and conditions",
          action: "setChecked",
          args: [true],
        },
      ],
      expect: [
        { ref: "Accept terms and conditions", state: { checked: true } },
      ],
    },
  ],
});
