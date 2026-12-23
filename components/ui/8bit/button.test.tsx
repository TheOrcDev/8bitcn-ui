import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Button, buttonVariants } from "@/components/ui/8bit/button";
import { Calendar as LegacyCalendar } from "@/components/ui/8bit/legacy/calendar";
import {
  Button as LegacyButton,
  buttonVariants as legacyButtonVariants,
} from "@/components/ui/8bit/legacy/button";

afterEach(cleanup);

const classes = (element: HTMLElement) => element.className.split(/\s+/);

describe("8bit Button variants", () => {
  it("defaults buttonVariants to the retro font without bg-foreground", () => {
    for (const variant of ["default", "destructive", "outline"] as const) {
      const result = buttonVariants({ variant }).split(/\s+/);
      expect(result).toContain("retro");
      expect(result).not.toContain("bg-foreground");
    }
    expect(buttonVariants().split(/\s+/)).toContain("retro");
    expect(
      buttonVariants({ font: "normal", variant: "secondary" }).split(/\s+/)
    ).toContain("bg-secondary");
    expect(
      buttonVariants({ font: "normal", variant: "secondary" }).split(/\s+/)
    ).not.toContain("retro");
  });

  it("applies buttonVariants in Button and keeps the base variant colors", () => {
    render(
      <>
        <Button>Default</Button>
        <Button variant="outline">Outline</Button>
        <Button font="normal" variant="secondary">
          Secondary
        </Button>
      </>
    );

    const defaultButton = screen.getByRole("button", { name: "Default" });
    expect(classes(defaultButton)).toContain("retro");
    expect(classes(defaultButton)).toContain("bg-primary");
    expect(classes(defaultButton)).not.toContain("bg-foreground");

    const outlineButton = screen.getByRole("button", { name: "Outline" });
    expect(classes(outlineButton)).toContain("retro");
    expect(classes(outlineButton)).toContain("bg-background");
    expect(classes(outlineButton)).not.toContain("bg-foreground");

    const secondaryButton = screen.getByRole("button", { name: "Secondary" });
    expect(classes(secondaryButton)).toContain("bg-secondary");
    expect(classes(secondaryButton)).not.toContain("retro");
  });

  it("applies the same fix to the legacy button", () => {
    expect(legacyButtonVariants({ variant: "outline" }).split(/\s+/)).toContain(
      "retro"
    );
    expect(
      legacyButtonVariants({ variant: "outline" }).split(/\s+/)
    ).not.toContain("bg-foreground");

    render(<LegacyButton variant="outline">Legacy outline</LegacyButton>);
    const button = screen.getByRole("button", { name: "Legacy outline" });
    expect(classes(button)).toContain("retro");
    expect(classes(button)).toContain("bg-background");
    expect(classes(button)).not.toContain("bg-foreground");
  });

  it("does not add the retro default to legacy calendar buttons", () => {
    const { container } = render(
      <LegacyCalendar defaultMonth={new Date(2026, 0, 1)} mode="single" />
    );

    const buttons = Array.from(container.querySelectorAll("button"));
    expect(buttons.length).toBeGreaterThan(0);
    for (const button of buttons) {
      expect(classes(button)).not.toContain("retro");
      expect(classes(button)).not.toContain("bg-foreground");
    }
  });
});
