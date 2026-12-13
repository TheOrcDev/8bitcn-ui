/**
 * What the ▶ Test player shows a person while a step runs: where the step
 * acts, the control's own pressed look, and the field it types into.
 *
 * Agent steps call a component's action without pointer events, so `:active`,
 * `:hover` and `:focus-visible` never match. `mirrorInteractionCss` copies
 * every page rule that uses them onto data attributes the player sets for a
 * moment, so each component shows exactly the look its own styles give it,
 * with no per-component code. Player only: `run()` and CI never load this.
 */

import { normalize } from "@/components/ui/8bit/lib/agent-runtime";
import { accessibleName, namesMatch } from "./match";
import type { AgentStep } from "./types";

/** Set on the pressed control and its ancestors: mirrors `:active`. */
export const PRESS_ATTR = "data-agent-press";
/** Set on the control under the pointer and its ancestors: mirrors `:hover`. */
export const HOVER_ATTR = "data-agent-hover";
/** Set on the field being typed into: mirrors `:focus-visible` and `:focus`. */
export const FOCUS_ATTR = "data-agent-focus";

const VISUAL_ATTRS = [PRESS_ATTR, HOVER_ATTR, FOCUS_ATTR] as const;
/** Marks the player's own `<style>`, so a rebuild never copies a copy. */
const MIRROR_MARK = "data-agent-visuals";
type VisualAttr = (typeof VISUAL_ATTRS)[number];

const PSEUDO_TO_ATTR: Record<string, VisualAttr> = {
  active: PRESS_ATTR,
  hover: HOVER_ATTR,
  "focus-visible": FOCUS_ATTR,
  focus: FOCUS_ATTR,
};

// `:active`, `:hover`, `:focus-visible` and `:focus`, but not an escaped class
// name (`.active\:translate-y-1`) or `:focus-within`.
const INTERACTION_PSEUDO =
  /(?<!\\):(focus-visible|focus|active|hover)(?![\w-])/g;
const HAS_INTERACTION_PSEUDO =
  /(?<!\\):(?:focus-visible|focus|active|hover)(?![\w-])/;

/**
 * `rule` with each interaction pseudo-class swapped for its data attribute,
 * or `null` when it has none. The copy keeps the original's specificity
 * (one attribute for one pseudo-class).
 */
export function mirrorRuleText(rule: string): string | null {
  if (!HAS_INTERACTION_PSEUDO.test(rule)) {
    return null;
  }
  return rule.replace(
    INTERACTION_PSEUDO,
    (_match, pseudo: string) => `[${PSEUDO_TO_ATTR[pseudo]}]`
  );
}

type Wrap = (css: string) => string;

function conditionalWrapper(rule: CSSRule): Wrap | null | undefined {
  if (
    typeof CSSLayerBlockRule !== "undefined" &&
    rule instanceof CSSLayerBlockRule
  ) {
    // An anonymous layer can't be named again, so its rules can't be copied
    // into it: skip them (Tailwind names every layer).
    return rule.name ? (css) => `@layer ${rule.name}{${css}}` : null;
  }
  if (rule instanceof CSSMediaRule) {
    return (css) => `@media ${rule.conditionText}{${css}}`;
  }
  if (
    typeof CSSSupportsRule !== "undefined" &&
    rule instanceof CSSSupportsRule
  ) {
    return (css) => `@supports ${rule.conditionText}{${css}}`;
  }
  return;
}

function collectRules(rules: CSSRuleList, wrap: Wrap, out: string[]) {
  for (const rule of Array.from(rules)) {
    if (rule instanceof CSSStyleRule) {
      const mirrored = mirrorRuleText(rule.cssText);
      if (mirrored) {
        out.push(wrap(mirrored));
      }
      continue;
    }
    const inner = conditionalWrapper(rule);
    if (inner && "cssRules" in rule) {
      collectRules(
        (rule as CSSGroupingRule).cssRules,
        (css) => wrap(inner(css)),
        out
      );
    }
  }
}

/** The page's interaction rules, copied onto the player's data attributes. */
export function mirrorInteractionCss(doc: Document): string {
  const out: string[] = [];
  for (const sheet of Array.from(doc.styleSheets)) {
    if ((sheet.ownerNode as Element | null)?.hasAttribute?.(MIRROR_MARK)) {
      continue;
    }
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      // A cross-origin sheet (fonts): nothing of ours in it.
      continue;
    }
    collectRules(rules, (css) => css, out);
  }
  return out.join("\n");
}

/**
 * Adds the mirrored rules to the page for one run and returns the function
 * that removes them. Appended last, so `@layer utilities` blocks join the
 * existing layer in its original place in the order.
 */
export function installInteractionMirror(doc: Document): () => void {
  const style = doc.createElement("style");
  style.setAttribute(MIRROR_MARK, "");
  style.textContent = mirrorInteractionCss(doc);
  doc.head.append(style);
  return () => style.remove();
}

/* ------------------------------------------------------------ the gestures */

export type Gesture =
  /** Point at the control and show its pressed look, like a click. */
  | { element: Element; kind: "press" }
  /** Point at the field and show its focus look while the value lands. */
  | { element: Element; kind: "focus" }
  /** Only point at it: the step changes nothing a person would click. */
  | { element: Element; kind: "point" };

const PRESSABLE = [
  "button",
  "a[href]",
  "summary",
  "select",
  "input:not([type=hidden])",
  "textarea",
  "[contenteditable=true]",
  "[role=button]",
  "[role=link]",
  "[role=switch]",
  "[role=checkbox]",
  "[role=radio]",
  "[role=tab]",
  "[role=option]",
  "[role=menuitem]",
  "[role=menuitemcheckbox]",
  "[role=menuitemradio]",
  "[role=combobox]",
  "[role=slider]",
  "[role=spinbutton]",
  "[role=treeitem]",
  "[role=textbox]",
  "[role=searchbox]",
  "[aria-haspopup]",
].join(",");

const CHOICE = [
  "[role=option]",
  "[role=tab]",
  "[role=radio]",
  "[role=menuitem]",
  "[role=menuitemcheckbox]",
  "[role=menuitemradio]",
  "[role=treeitem]",
  "[role=gridcell] button",
  "button",
  "[role=button]",
].join(",");

const TEXT_ROLES = new Set(["textbox", "searchbox", "combobox", "spinbutton"]);
const NON_TEXT_INPUTS = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "hidden",
  "image",
  "radio",
  "range",
  "reset",
  "submit",
]);

/** Steps that type into (or empty) a field when the target is one. */
const TEXT_ACTIONS = new Set(["setValue", "setQuery", "type", "fill", "clear"]);
/** Steps that pick one of the component's options by name. */
const CHOICE_ACTIONS = new Set([
  "setValue",
  "select",
  "pick",
  "run",
  "press",
  "setPage",
]);
/** Steps that check something without changing it. */
const LOOK_ACTIONS = new Set(["expect", "highlight"]);
const CLOSE_NAME = /^(close|dismiss|cancel)$/i;

export function isVisible(
  element: Element | null | undefined
): element is Element {
  if (!element?.isConnected) {
    return false;
  }
  if (element.closest("[hidden], [inert]")) {
    return false;
  }
  const box = element.getBoundingClientRect();
  return box.width > 0 && box.height > 0;
}

function isTextField(element: Element) {
  if (element instanceof HTMLTextAreaElement) {
    return true;
  }
  if (element instanceof HTMLInputElement) {
    return !NON_TEXT_INPUTS.has(element.type);
  }
  if (element.getAttribute("contenteditable") === "true") {
    return true;
  }
  const role = element.getAttribute("role");
  // A select's trigger is a combobox button, not a field.
  return role ? TEXT_ROLES.has(role) && element.tagName !== "BUTTON" : false;
}

/**
 * Controls a component wraps: its field, thumb, trigger, toggle or choices.
 * Not plain buttons and links: a block holds those for other jobs.
 */
const FIELD = [
  "[role=tab]",
  "[role=radio]",
  "[role=option]",
  "[role=menuitem]",
  "[role=menuitemcheckbox]",
  "[role=menuitemradio]",
  "[role=treeitem]",
  "select",
  "input:not([type=hidden])",
  "textarea",
  "[contenteditable=true]",
  "[role=switch]",
  "[role=checkbox]",
  "[role=combobox]",
  "[role=slider]",
  "[role=spinbutton]",
  "[role=textbox]",
  "[role=searchbox]",
  "[aria-haspopup]",
  "[aria-expanded]",
].join(",");

const CAMEL_HUMP = /([a-z])([A-Z])/g;

/** "setSnapPoint" → "set snap point", so an action reads like a button's name. */
function words(action: string) {
  return action.replace(CAMEL_HUMP, "$1 $2").toLowerCase();
}

/** A visible control inside `element` whose name says what the step does. */
function namedPart(element: Element, step: AgentStep) {
  const args = (step.args ?? [])
    .filter((arg) => typeof arg === "string" || typeof arg === "number")
    .join(" ");
  const phrases = [
    args ? `${words(step.action)} ${args}` : "",
    words(step.action),
  ].filter(Boolean);
  const parts = Array.from(element.querySelectorAll(PRESSABLE)).filter(
    isVisible
  );
  for (const phrase of phrases) {
    const part = parts.find((candidate) =>
      namesMatch(phrase, accessibleName(candidate))
    );
    if (part) {
      return part;
    }
  }
  return null;
}

/**
 * The control a person would act on for this component element: the element
 * itself when it is one, the control a `<label for>` names, the part the
 * step names ("Move left" for `move "left"`), or the field, thumb or trigger
 * it wraps. Otherwise the component itself: never an unrelated link or
 * button inside it.
 */
export function controlOf(element: Element, step?: AgentStep): Element {
  if (element instanceof HTMLLabelElement && element.control) {
    return element.control;
  }
  if (element.matches(PRESSABLE) && isVisible(element)) {
    return element;
  }
  const named = step ? namedPart(element, step) : null;
  if (named) {
    return named;
  }
  const field = Array.from(element.querySelectorAll(FIELD)).find(isVisible);
  if (field) {
    return field;
  }
  return surfaceOf(element) ?? element;
}

/** Focusable parts that can be a component's surface: not links or items. */
const SURFACE =
  "[tabindex='0'], button, canvas, [role=application], [role=grid], tbody";
const NOT_SURFACE =
  "a, [role=link], td, [role=gridcell], [role=option], [role=tab], [role=radio], [role=treeitem], [role=menuitem]";
/** Share of the component's box a part must cover to count as its surface. */
const SURFACE_SHARE = 0.25;

function area(element: Element) {
  const box = element.getBoundingClientRect();
  return box.width * box.height;
}

/**
 * The part a block takes keys or touches on (a game board, a playfield, a
 * calendar's grid): its largest focusable part, when that covers a good
 * share of it. Small buttons and links a block also holds never count.
 */
function surfaceOf(element: Element) {
  const whole = area(element);
  let best: Element | null = null;
  let bestArea = 0;
  for (const part of Array.from(element.querySelectorAll(SURFACE))) {
    if (part.matches(NOT_SURFACE) || !isVisible(part)) {
      continue;
    }
    const size = area(part);
    if (size > bestArea) {
      best = part;
      bestArea = size;
    }
  }
  return best && bestArea >= whole * SURFACE_SHARE ? best : null;
}

/** The trigger of a popup component (select, menu, dialog), if any. */
function triggerOf(element: Element, control: Element): Element | null {
  const isTrigger = (candidate: Element) =>
    candidate.hasAttribute("aria-haspopup") ||
    candidate.hasAttribute("aria-expanded");
  if (isTrigger(control)) {
    return control;
  }
  if (isTrigger(element)) {
    return element;
  }
  return (
    Array.from(
      element.querySelectorAll("[aria-haspopup], [aria-expanded]")
    ).find(isVisible) ?? null
  );
}

function isOpen(trigger: Element) {
  return (
    trigger.getAttribute("aria-expanded") === "true" ||
    trigger.hasAttribute("data-open")
  );
}

/** The popup a trigger controls, when it is on the page. */
function popupOf(trigger: Element): Element | null {
  const ids = trigger.getAttribute("aria-controls")?.split(" ") ?? [];
  for (const id of ids) {
    const popup = trigger.ownerDocument.getElementById(id);
    if (popup) {
      // The list sits inside the popup; its container holds the close parts.
      return (
        popup.closest("[popover], [role=dialog], [role=alertdialog]") ?? popup
      );
    }
  }
  return null;
}

/** A visible option, tab, item or button named `name` within `scopes`. */
export function findChoice(name: string, scopes: Element[]): Element | null {
  const wanted = normalize(name).trim();
  let partial: Element | null = null;
  for (const scope of scopes) {
    for (const candidate of Array.from(scope.querySelectorAll(CHOICE))) {
      if (!isVisible(candidate)) {
        continue;
      }
      const label = accessibleName(candidate);
      if (normalize(label).trim() === wanted) {
        return candidate;
      }
      if (!partial && namesMatch(name, label)) {
        partial = candidate;
      }
    }
  }
  return partial;
}

function closePart(trigger: Element): Element | null {
  const popup = popupOf(trigger);
  if (!popup) {
    return null;
  }
  return (
    Array.from(popup.querySelectorAll("button, [role=button]")).find(
      (button) =>
        isVisible(button) &&
        (CLOSE_NAME.test(accessibleName(button).trim()) ||
          (button.getAttribute("data-slot") ?? "").endsWith("close"))
    ) ?? null
  );
}

function isClosing(step: AgentStep) {
  return (
    step.action === "close" ||
    step.action === "closeAll" ||
    (step.action === "setOpen" && step.args?.[0] === false)
  );
}

function choiceGestures(
  step: AgentStep,
  element: Element,
  control: Element,
  root: Element
): Gesture[] | null {
  const name = step.args?.[0];
  if (typeof name !== "string" || !CHOICE_ACTIONS.has(step.action)) {
    return null;
  }
  const trigger = triggerOf(element, control);
  if (trigger && !isOpen(trigger)) {
    // The list is closed: the step picks without opening it, so show the
    // trigger being pressed and let the value land.
    return [{ kind: "press", element: trigger }];
  }
  const popup = trigger ? popupOf(trigger) : null;
  const scopes = [popup, element, root].filter(
    (scope): scope is Element => scope !== null
  );
  const choice = findChoice(name, scopes);
  if (choice) {
    return [{ kind: "press", element: choice }];
  }
  // No such option (a refusal, "Inventory"), or a value with no option to
  // click: point at the component, press nothing.
  return step.action === "press" ? null : [{ kind: "point", element: control }];
}

/** Smaller than this, a control is visually hidden (a slider's thumb input). */
const MIN_TARGET_PX = 4;

/** The element to ring and point at: a visually hidden control's box. */
export function onScreen(element: Element): Element {
  let current: Element | null = element;
  while (current) {
    const box = current.getBoundingClientRect();
    if (box.width >= MIN_TARGET_PX && box.height >= MIN_TARGET_PX) {
      return current;
    }
    current = current.parentElement;
  }
  return element;
}

/**
 * What a person would do for this step: which element to point at, and
 * whether to press it or type into it. Empty when the step's element isn't
 * on the page (the bridge found it by name).
 */
export function planStep(
  step: AgentStep,
  element: Element | null,
  root: Element,
  item?: string
): Gesture[] {
  if (!element?.isConnected) {
    return [];
  }
  return gesturesFor(step, element, root, item).map((gesture) => ({
    ...gesture,
    element: onScreen(gesture.element),
  }));
}

function isOpening(step: AgentStep) {
  return (
    step.action === "open" ||
    step.action === "openAll" ||
    (step.action === "setOpen" && step.args?.[0] !== false)
  );
}

/**
 * The step names one of the component's items ("Is it styled?" on an
 * accordion): press that item's trigger.
 */
function itemGesture(
  item: string,
  element: Element,
  control: Element
): Gesture | null {
  const trigger = triggerOf(element, control);
  const popup = trigger ? popupOf(trigger) : null;
  const choice = findChoice(
    item,
    [popup, element].filter((scope): scope is Element => scope !== null)
  );
  return choice ? { kind: "press", element: choice } : null;
}

/**
 * Any step but opening, closing or pressing, on a component whose popup is
 * open (a drawer's setSnapPoint), acts on the popup, not the trigger
 * behind it.
 */
function openPopupGesture(
  step: AgentStep,
  element: Element,
  control: Element
): Gesture | null {
  if (isOpening(step) || isClosing(step) || step.action === "press") {
    return null;
  }
  const trigger = triggerOf(element, control);
  const popup = trigger && isOpen(trigger) ? popupOf(trigger) : null;
  return popup && isVisible(popup) && popup !== element
    ? { kind: "point", element: popup }
    : null;
}

function gesturesFor(
  step: AgentStep,
  element: Element,
  root: Element,
  item?: string
): Gesture[] {
  const control = controlOf(element, step);

  const itemChoice = item ? itemGesture(item, element, control) : null;
  if (itemChoice) {
    return [itemChoice];
  }

  if (LOOK_ACTIONS.has(step.action)) {
    return [{ kind: "point", element: control }];
  }

  // Only when the component's own control is a field: a tabs root holds
  // fields in its panels, but its setValue picks a tab.
  if (TEXT_ACTIONS.has(step.action) && isTextField(control)) {
    return [{ kind: "focus", element: control }];
  }

  const choice = choiceGestures(step, element, control, root);
  if (choice) {
    return choice;
  }

  if (isClosing(step)) {
    const trigger = triggerOf(element, control);
    if (trigger && isOpen(trigger)) {
      const close = closePart(trigger);
      return [{ kind: "press", element: close ?? trigger }];
    }
  }

  const onPopup = openPopupGesture(step, element, control);
  if (onPopup) {
    return [onPopup];
  }

  const trigger =
    step.action === "setOpen" || step.action === "open"
      ? triggerOf(element, control)
      : null;
  return [{ kind: "press", element: trigger ?? control }];
}

/* ------------------------------------------------------- attribute holding */

export function isDisabled(element: Element) {
  return Boolean(
    element.closest(
      ":disabled, [aria-disabled=true], [data-disabled]:not([data-disabled=false])"
    )
  );
}

/**
 * Sets `attr` on `element` and, for press and hover, on its ancestors inside
 * `root` too, the way `:active` and `:hover` match the whole chain. Returns
 * the function that takes it off again.
 */
export function holdAttr(
  element: Element,
  attr: VisualAttr,
  root: Element
): () => void {
  const chain: Element[] = [element];
  if (attr !== FOCUS_ATTR) {
    let parent = element.parentElement;
    while (parent && parent !== root && root.contains(parent)) {
      chain.push(parent);
      parent = parent.parentElement;
    }
  }
  const added = chain.filter((node) => !node.hasAttribute(attr));
  for (const node of added) {
    node.setAttribute(attr, "");
  }
  return () => {
    for (const node of added) {
      node.removeAttribute(attr);
    }
  };
}

/** Takes every player attribute off the page (end of run, stop, unmount). */
export function clearVisualAttrs(doc: Document) {
  for (const attr of VISUAL_ATTRS) {
    for (const node of Array.from(doc.querySelectorAll(`[${attr}]`))) {
      node.removeAttribute(attr);
    }
  }
}

/**
 * Whether the player may ring and point at `element`: visible, with a box,
 * and somewhere a person can scroll to (not parked off the page, as
 * visually hidden text is).
 */
export function isPointable(
  element: Element | null | undefined
): element is Element {
  // Inert is fine: a modal makes the page behind it inert, and a step may
  // still act there (closing a drawer from its trigger).
  if (!element?.isConnected || element.closest("[hidden]")) {
    return false;
  }
  const box = element.getBoundingClientRect();
  if (box.width <= 0 || box.height <= 0) {
    return false;
  }
  // Past a scrolling container's edge (a wide table's last column) is still
  // reachable: scrolling into view scrolls the container too.
  const scroller = scrollerOf(element);
  if (scroller) {
    return inScrollArea(box, scroller) && isPointable(scroller);
  }
  const view = element.ownerDocument.defaultView;
  const page = element.ownerDocument.documentElement;
  const left = box.left + (view?.scrollX ?? 0);
  const top = box.top + (view?.scrollY ?? 0);
  const width = Math.max(page.scrollWidth, view?.innerWidth ?? 0);
  const height = Math.max(page.scrollHeight, view?.innerHeight ?? 0);
  return (
    left + box.width > 0 && top + box.height > 0 && left < width && top < height
  );
}

const SCROLLS = /auto|scroll/;

/** The nearest ancestor that scrolls its overflow, below the page itself. */
function scrollerOf(element: Element): Element | null {
  const document = element.ownerDocument;
  const view = document.defaultView;
  for (
    let node = element.parentElement;
    node && node !== document.body && node !== document.documentElement;
    node = node.parentElement
  ) {
    const style = view?.getComputedStyle(node);
    if (style && SCROLLS.test(`${style.overflowX} ${style.overflowY}`)) {
      return node;
    }
  }
  return null;
}

/** Whether `box` lies within everything `scroller` can scroll to. */
function inScrollArea(box: DOMRect, scroller: Element) {
  const area = scroller.getBoundingClientRect();
  const left = area.left - scroller.scrollLeft;
  const top = area.top - scroller.scrollTop;
  const width = Math.max(scroller.scrollWidth, area.width);
  const height = Math.max(scroller.scrollHeight, area.height);
  return (
    box.right > left &&
    box.bottom > top &&
    box.left < left + width &&
    box.top < top + height
  );
}

/** Where the pointer's tip lands on an element, in viewport pixels. */
export function pointOn(element: Element) {
  const box = element.getBoundingClientRect();
  return {
    x: box.left + Math.min(box.width / 2, box.width - 4),
    y: box.top + Math.min(box.height * 0.6, box.height - 2),
  };
}

/** Whether the element is fully on screen. */
export function inViewport(element: Element) {
  const box = element.getBoundingClientRect();
  const view = element.ownerDocument.defaultView;
  if (!view) {
    return true;
  }
  const inWindow =
    box.top >= 0 &&
    box.left >= 0 &&
    box.bottom <= view.innerHeight &&
    box.right <= view.innerWidth;
  return inWindow && !clippedByScroller(element, box);
}

/**
 * Whether a scrolling container hides part of `box` (a wide table's last
 * column, past the edge it shows): in the window isn't in view then.
 */
function clippedByScroller(element: Element, box: DOMRect) {
  for (
    let scroller = scrollerOf(element);
    scroller;
    scroller = scrollerOf(scroller)
  ) {
    const area = scroller.getBoundingClientRect();
    const outside =
      box.left < area.left ||
      box.top < area.top ||
      box.right > area.right ||
      box.bottom > area.bottom;
    if (outside) {
      return true;
    }
  }
  return false;
}
