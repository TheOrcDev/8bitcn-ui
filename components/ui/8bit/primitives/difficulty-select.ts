/**
 * difficulty-select: the choice primitive behind the DifficultySelect block.
 * Same api as game-menu (`setValue` on a closed list of entries, `pressItem`
 * for presses), under its own name so agents read it as a difficulty picker.
 * See `game-menu.ts` for options, state and slots.
 */
import { defineChoicePrimitive } from "@/components/ui/8bit/primitives/game-menu";

export const difficultySelect = defineChoicePrimitive("difficulty-select");
