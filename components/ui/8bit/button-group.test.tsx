import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Button } from "@/components/ui/8bit/button";
import {
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
} from "@/components/ui/8bit/button-group";

afterEach(cleanup);

describe("ButtonGroup", () => {
  it("is a named toolbar with one tab stop across its 8bit buttons", () => {
    render(
      <ButtonGroup aria-label="Game actions">
        <Button>Save</Button>
        <ButtonGroupSeparator />
        <Button>Load</Button>
      </ButtonGroup>
    );

    const toolbar = screen.getByRole("toolbar", { name: "Game actions" });
    expect(toolbar.getAttribute("aria-orientation")).toBe("horizontal");

    const save = screen.getByRole("button", { name: "Save" });
    const load = screen.getByRole("button", { name: "Load" });
    expect(save.dataset.slot).toBe("toolbar-button");
    expect(save.getAttribute("tabindex")).toBe("0");
    expect(load.getAttribute("tabindex")).toBe("-1");
    // The 8bit look stays on the toolbar item.
    expect(save.dataset.variant).toBe("default");
  });

  it("keeps a Button that renders another element as it is", () => {
    render(
      <ButtonGroup aria-label="Links">
        <Button asChild>
          <a href="#start">Start</a>
        </Button>
      </ButtonGroup>
    );

    expect(screen.getByRole("link", { name: "Start" })).toBeTruthy();
  });

  it("runs vertically", () => {
    render(
      <ButtonGroup aria-label="Battle actions" orientation="vertical">
        <Button>Attack</Button>
      </ButtonGroup>
    );

    expect(
      screen
        .getByRole("toolbar", { name: "Battle actions" })
        .getAttribute("aria-orientation")
    ).toBe("vertical");
  });

  it("renders ButtonGroupText as its asChild element", () => {
    render(
      <ButtonGroupText asChild>
        <span>Mode</span>
      </ButtonGroupText>
    );

    const text = screen.getByText("Mode");
    expect(text.tagName).toBe("SPAN");
    expect(text.className).toContain("retro");
  });
});
