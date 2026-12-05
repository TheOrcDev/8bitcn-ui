"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/8bit/button";
import { Toaster, toast } from "@/components/ui/8bit/toast";

export function ToastExample() {
  // The demo owns its region, so each ▶ Test run (which remounts the
  // preview) starts with no toasts and no pause left over from the last one.
  // In your app, toast() mounts a region by itself.
  useEffect(() => toast.dismiss(), []);

  return (
    <>
      <Button onClick={() => toast("8bitcn is an awesome project!")}>
        Show Toast
      </Button>
      <Toaster />
    </>
  );
}
