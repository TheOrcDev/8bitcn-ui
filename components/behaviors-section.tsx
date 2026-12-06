import { behaviorItems, behaviorLoaders, behaviorPages } from "@/behaviors";
import { Badge } from "@/components/ui/badge";
import type { Behavior } from "@/lib/behaviors/types";
import {
  behaviorFlags,
  describeExpectation,
  describeInput,
  describeStep,
} from "@/lib/behaviors-describe";

/**
 * The behaviors item a docs page documents. `scripts/behaviors-index.mjs`
 * maps each components or blocks page to the item it previews, so a page
 * whose slug differs from the item name still gets its section.
 */
export function behaviorsItemForSlug(slug: string[] | undefined) {
  return slug ? behaviorPages[slug.join("/")] : undefined;
}

function code(text: string) {
  return (
    <code className="relative break-words rounded-md bg-muted px-[0.3rem] py-[0.2rem] font-mono text-xs outline-none">
      {text}
    </code>
  );
}

function Detail({ label, lines }: { label: string; lines: string[] }) {
  if (lines.length === 0) {
    return null;
  }
  // A step can repeat ("Show Toast · press()" twice), so a line's key counts
  // the copies before it.
  const seen = new Map<string, number>();
  const keyed = lines.map((line) => {
    const copy = seen.get(line) ?? 0;
    seen.set(line, copy + 1);
    return { key: `${line}#${copy}`, line };
  });
  return (
    <div className="flex flex-col gap-1.5">
      <dt className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
        {label}
      </dt>
      {keyed.map(({ key, line }) => (
        <dd className="text-xs leading-relaxed" key={key}>
          {code(line)}
        </dd>
      ))}
    </div>
  );
}

function BehaviorRow({ behavior }: { behavior: Behavior }) {
  const inputs = Object.entries(behavior.inputs ?? {}).map(([name, input]) =>
    describeInput(name, input)
  );
  const steps = behavior.steps.map(describeStep);
  const expected = behavior.expect.map(describeExpectation);
  const flags = behaviorFlags(behavior);

  return (
    <li
      className="flex flex-col gap-3 rounded-lg border p-4"
      data-behavior-id={behavior.id}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-heading font-medium text-base tracking-tight">
          {behavior.title}
        </h3>
        {flags.map((flag) => (
          <Badge key={flag} variant="secondary">
            {flag}
          </Badge>
        ))}
      </div>
      <p className="text-muted-foreground text-xs">
        {behavior.intent} {code(behavior.id)}
      </p>
      <dl className="flex flex-col gap-3">
        <Detail label="Inputs" lines={inputs} />
        <Detail
          label="Steps"
          lines={
            steps.length > 0 ? steps : ["(none: checks the page as it renders)"]
          }
        />
        <Detail label="Expected" lines={expected} />
      </dl>
    </li>
  );
}

/**
 * The "Behaviors" section of a component or block docs page, rendered from
 * `behaviors/<item>.behaviors.ts`: what a person or an agent can do with the
 * item, with its inputs and expected results. Renders nothing for an item
 * without behaviors, so a page template can mount it unconditionally.
 *
 * `name` is the registry item (`"badge"`) or its ComponentPreview name.
 */
export async function BehaviorsSection({ name }: { name: string }) {
  const preview = behaviorItems[name] ?? name;
  const load = behaviorLoaders[preview];
  if (!load) {
    return null;
  }
  const { default: spec } = await load();
  const runCall = `await window.__8bitcn.behaviors.run(${JSON.stringify(preview)})`;

  return (
    <section
      aria-labelledby="behaviors"
      className="mt-10 flex flex-col gap-4 lg:mt-16"
      data-behaviors-section={spec.item}
    >
      <h2
        className="scroll-m-28 font-heading font-medium text-xl tracking-tight"
        id="behaviors"
      >
        Behaviors
      </h2>
      <p className="text-muted-foreground text-xs leading-relaxed">
        What a player (or an agent) can do with this {spec.item}. Press Test on
        the preview to play them live. Agents can fetch them as JSON from{" "}
        <a
          className="font-medium underline underline-offset-4"
          href={`/r/behaviors/${spec.item}.json`}
        >
          {`/r/behaviors/${spec.item}.json`}
        </a>{" "}
        or run them on this page with {code(runCall)}.
      </p>
      <ol className="flex flex-col gap-3">
        {spec.behaviors.map((behavior) => (
          <BehaviorRow behavior={behavior} key={behavior.id} />
        ))}
      </ol>
    </section>
  );
}
