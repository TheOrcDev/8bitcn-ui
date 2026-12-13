import { act, cleanup, render, screen } from "@testing-library/react";
import type { Root } from "fumadocs-core/page-tree";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BlocksSidebar } from "@/components/blocks-sidebar";
import { DocsSidebar } from "@/components/docs-sidebar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { createRect, stubMatchMedia } from "@/lib/test-fixtures/dom";

const navigation = vi.hoisted(() => ({
  pathname: "/docs/components/radio-group",
}));

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
}));

const page = (name: string, url: string) => ({
  type: "page" as const,
  name,
  url,
});

const tree = {
  name: "Docs",
  children: [
    {
      $id: "root:components",
      type: "folder",
      name: "Components",
      children: [
        page("Accordion", "/docs/components/accordion"),
        page("Card", "/docs/components/card"),
        page("Radio Group", "/docs/components/radio-group"),
        page("XP Bar", "/docs/components/xp-bar"),
      ],
    },
  ],
} satisfies Root;

const blocksTree = {
  name: "Docs",
  children: [
    {
      $id: "root:blocks",
      type: "folder",
      name: "Blocks",
      children: [
        {
          $id: "root:blocks/gaming",
          type: "folder",
          name: "gaming",
          children: [
            page("Loading Screen", "/docs/blocks/gaming/loading-screen"),
          ],
        },
      ],
    },
  ],
} satisfies Root;

const scrollPositions = new WeakMap<HTMLElement, number>();
const itemOffsets: Record<string, number> = {
  "/docs/components": 0,
  "/docs/components/accordion": 0,
  "/docs/components/card": 300,
  "/docs/components/radio-group": 600,
  "/docs/components/xp-bar": 1000,
  "/docs/blocks/gaming/loading-screen": 600,
};
let resizeCallback: ResizeObserverCallback | undefined;
let viewportHeight = 400;

const getViewport = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]');
const linkAttr = (name: string, attr: string) =>
  screen.getByRole("link", { name }).getAttribute(attr);

function renderDocs(pathname = "/docs/components/radio-group") {
  navigation.pathname = pathname;
  const ui = () => (
    <SidebarProvider>
      <DocsSidebar tree={tree} />
    </SidebarProvider>
  );
  const view = render(ui());
  return {
    viewport: getViewport(view.container),
    navigate(nextPath: string) {
      navigation.pathname = nextPath;
      view.rerender(ui());
    },
  };
}

beforeEach(() => {
  navigation.pathname = "/docs/components/radio-group";
  resizeCallback = undefined;
  viewportHeight = 400;

  class Observer {
    constructor(callback: ResizeObserverCallback) {
      resizeCallback = callback;
    }
    disconnect = vi.fn();
    observe = vi.fn();
    unobserve = vi.fn();
  }
  vi.stubGlobal("ResizeObserver", Observer);
  stubMatchMedia();

  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function getBoundingClientRect(this: HTMLElement) {
      if (this.dataset.slot === "scroll-area-viewport") {
        return createRect(0, 100, 220, viewportHeight);
      }
      if (
        this.dataset.active === "true" &&
        this.getAttribute("href") === navigation.pathname
      ) {
        const vp = document.querySelector<HTMLElement>(
          '[data-slot="scroll-area-viewport"]'
        );
        const scrollTop = vp ? (scrollPositions.get(vp) ?? 0) : 0;
        return createRect(
          0,
          100 + itemOffsets[navigation.pathname] - scrollTop,
          220,
          30
        );
      }
      return createRect(0, 0, 220, 0);
    }
  );

  const isVp = (el: HTMLElement) => el.dataset.slot === "scroll-area-viewport";
  Object.defineProperties(HTMLElement.prototype, {
    clientHeight: {
      configurable: true,
      get(this: HTMLElement) {
        return isVp(this) ? viewportHeight : 0;
      },
    },
    scrollHeight: {
      configurable: true,
      get(this: HTMLElement) {
        return isVp(this) ? 1000 : 0;
      },
    },
    scrollTop: {
      configurable: true,
      get(this: HTMLElement) {
        return scrollPositions.get(this) ?? 0;
      },
      set(this: HTMLElement, value: number) {
        scrollPositions.set(this, value);
      },
    },
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("DocsSidebar", () => {
  it("centers the current page in the sidebar without scrolling the document", () => {
    const { viewport } = renderDocs();
    expect(screen.getByRole("link", { name: "Radio Group" })).toBeTruthy();
    expect(viewport?.scrollTop).toBe(415);
    expect(window.scrollY).toBe(0);
    expect(document.activeElement).toBe(document.body);
  });

  it("marks the current documentation page for assistive technology", () => {
    renderDocs();
    expect(linkAttr("Radio Group", "aria-current")).toBe("page");
    expect(linkAttr("Accordion", "aria-current")).toBeNull();
  });

  it.each([
    [
      "centers the newly selected page after client navigation",
      "/docs/components/card",
      "Card",
      115,
      true,
    ],
    [
      "returns to the current top-level section after leaving a component page",
      "/docs/components",
      "Components",
      0,
      false,
    ],
  ] as const)("%s", (_name, nextPath, linkName, expectedScroll, checkScrollY) => {
    const { navigate, viewport } = renderDocs();
    expect(viewport?.scrollTop).toBe(415);

    navigate(nextPath);
    expect(viewport?.scrollTop).toBe(expectedScroll);
    expect(linkAttr(linkName, "aria-current")).toBe("page");
    if (checkScrollY) {
      expect(window.scrollY).toBe(0);
    }
  });

  it("clamps the first and last pages to the sidebar scroll range", () => {
    const { navigate, viewport } = renderDocs("/docs/components/accordion");
    expect(viewport?.scrollTop).toBe(0);
    navigate("/docs/components/xp-bar");
    expect(viewport?.scrollTop).toBe(600);
  });

  it("centers the current page when a hidden sidebar becomes visible", () => {
    viewportHeight = 0;
    const { viewport } = renderDocs();
    expect(viewport?.scrollTop).toBe(0);

    viewportHeight = 400;
    act(() => resizeCallback?.([], {} as ResizeObserver));
    expect(viewport?.scrollTop).toBe(415);
  });
});

describe("BlocksSidebar", () => {
  it("centers and identifies the current block after a direct load", () => {
    navigation.pathname = "/docs/blocks/gaming/loading-screen";
    const view = render(
      <SidebarProvider>
        <BlocksSidebar tree={blocksTree} />
      </SidebarProvider>
    );
    expect(getViewport(view.container)?.scrollTop).toBe(415);
    expect(linkAttr("Loading Screen", "aria-current")).toBe("page");
    expect(window.scrollY).toBe(0);
  });
});
