import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/8bit/tabs";

afterEach(cleanup);

// jsdom has no Web Animations API; UI SDK waits on it when a panel leaves.
if (!Element.prototype.getAnimations) {
  Element.prototype.getAnimations = () => [];
}

describe("Tabs compat", () => {
  it("selects tabs and reports the value as a string", async () => {
    const onValueChange = vi.fn();
    render(
      <Tabs defaultValue="account" onValueChange={onValueChange}>
        <TabsList aria-label="Profile">
          <TabsTrigger value="account">Account</TabsTrigger>
          <TabsTrigger value="password">Password</TabsTrigger>
        </TabsList>
        <TabsContent value="account">Account panel</TabsContent>
        <TabsContent value="password">Password panel</TabsContent>
      </Tabs>
    );

    expect(screen.getByText("Account panel")).toBeTruthy();
    await userEvent.click(screen.getByRole("tab", { name: "Password" }));
    expect(onValueChange).toHaveBeenLastCalledWith(
      "password",
      expect.anything()
    );
    expect(await screen.findByText("Password panel")).toBeTruthy();
    expect(
      screen.getByRole("tab", { name: "Password" }).getAttribute("aria-selected")
    ).toBe("true");
  });
});
