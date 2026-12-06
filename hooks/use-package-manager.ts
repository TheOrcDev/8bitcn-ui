"use client";

import { useStoredChoice } from "@/hooks/use-stored-choice";
import {
  DEFAULT_PACKAGE_MANAGER,
  PACKAGE_MANAGER_KEY,
  PACKAGE_MANAGERS,
} from "@/lib/install-command";

/** The reader's package manager pick, shared by every install command. */
export function usePackageManager() {
  return useStoredChoice(
    PACKAGE_MANAGER_KEY,
    PACKAGE_MANAGERS,
    DEFAULT_PACKAGE_MANAGER
  );
}
