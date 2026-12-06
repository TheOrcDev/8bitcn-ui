"use client";

import { useStoredChoice } from "@/hooks/use-stored-choice";
import { UI_LIBRARY_KEY } from "@/lib/install-command";
import { DEFAULT_UI_LIBRARY, UI_LIBRARIES } from "@/lib/registry-variants";

/** The reader's "UI SDK | Radix UI" pick, shared by every install command. */
export function useUiLibrary() {
  return useStoredChoice(UI_LIBRARY_KEY, UI_LIBRARIES, DEFAULT_UI_LIBRARY);
}
