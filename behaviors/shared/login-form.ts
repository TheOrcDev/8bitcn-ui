import { defineBehaviors } from "@/lib/behaviors/define";

export function loginFormBehaviors(item: string) {
  return defineBehaviors({
    item,
    behaviors: [
      {
        id: "empty-sign-in",
        title: "Refuse an empty sign-in",
        intent: "Learn which fields the form needs before it signs in",
        steps: [{ ref: "Sign in", action: "press" }],
        expect: [
          {
            ref: "Email",
            state: {
              component: "field",
              errors: ["Enter your email to start."],
            },
          },
          {
            ref: "Password",
            state: { component: "field", errors: ["[redacted]"] },
          },
        ],
      },
      {
        id: "bad-email",
        title: "Refuse an email without @",
        intent: "Learn the email format the form takes",
        steps: [
          { ref: "Email", action: "setValue", args: ["link"] },
          { ref: "Sign in", action: "press" },
        ],
        expect: [
          {
            ref: "Email",
            state: {
              component: "field",
              errors: ["Enter an email like m@example.com."],
            },
          },
        ],
      },
      {
        id: "fill-email",
        title: "Fill in the email",
        intent: "Enter the player's account email",
        inputs: { email: { type: "string", default: "link@hyrule.com" } },
        steps: [{ ref: "Email", action: "setValue", args: ["{{email}}"] }],
        expect: [
          { ref: "Email", state: { component: "input", value: "{{email}}" } },
          { change: { key: "value", ref: "Email", value: "{{email}}" } },
        ],
      },
      {
        id: "fill-password",
        title: "Fill in the password (secret)",
        intent: "Enter the password; agents never read it back",
        inputs: { password: { type: "string", default: "triforce" } },
        steps: [
          { ref: "Password", action: "setValue", args: ["{{password}}"] },
        ],
        expect: [
          {
            ref: "Password",
            state: { component: "input", value: "[redacted]" },
          },
        ],
      },
      {
        id: "sign-in",
        title: "Sign in with the email",
        intent: "Submit the form; it reports the email, never the password",
        inputs: { email: { type: "string", default: "link@hyrule.com" } },
        steps: [{ ref: "Sign in", action: "press" }],
        expect: [
          { dom: { selector: "output", text: "Logged in as {{email}}" } },
          { ref: "Password", state: { value: "[redacted]" } },
        ],
      },
    ],
  });
}
