import { defineBehaviors } from "@/lib/behaviors/define";

// Avatar is a read-only display: the bridge lists it by its image's alt text,
// and the DOM tells whether the image loaded or the fallback shows.
export default defineBehaviors({
  item: "avatar",
  behaviors: [
    {
      id: "image-loaded",
      title: "Mascot image loads",
      intent: "See the pixel avatar's image once it has loaded",
      steps: [],
      expect: [
        { ref: "8bitcn mascot", state: { component: "avatar" } },
        {
          dom: {
            selector:
              "[data-slot='avatar-image'][data-loading-status='loaded']",
            role: "img",
            name: "8bitcn mascot",
          },
        },
      ],
    },
    {
      id: "square-loaded",
      title: "Square avatar image loads",
      intent: "See the square-framed avatar's image once it has loaded",
      steps: [],
      expect: [
        {
          dom: {
            selector:
              "[data-slot='avatar-image'][data-loading-status='loaded']",
            role: "img",
            name: "Orc portrait",
          },
        },
      ],
    },
    {
      id: "fallback",
      title: "No image shows initials",
      intent: "See the 8B initials on the avatar that has no image",
      steps: [],
      expect: [
        {
          dom: {
            selector:
              "[data-slot='avatar-fallback'][data-loading-status='idle']",
            text: "8B",
          },
        },
      ],
    },
  ],
});
