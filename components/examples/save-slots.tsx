"use client";

import { useState } from "react";

import {
  type SaveSlot,
  SaveSlots,
} from "@/components/ui/8bit/blocks/save-slots";

const exampleSlots: SaveSlot[] = [
  {
    id: "save-1",
    isEmpty: false,
    name: "Crystal Caves Adventure",
    timestamp: new Date("2025-12-01T14:30:00"),
    preview: "/images/save-preview-1.webp",
    description: "Level 15 - Crystal Caves, 3 hearts remaining",
  },
  {
    id: "save-2",
    isEmpty: false,
    name: "Dragon's Lair",
    timestamp: new Date("2025-11-28T10:15:00"),
    preview: "/images/save-preview-1.webp",
    description: "Level 42 - Final Boss Area",
  },
  {
    id: "save-3",
    isEmpty: true,
  },
  {
    id: "save-4",
    isEmpty: false,
    name: "Tutorial Complete",
    timestamp: new Date("2025-11-25T16:45:00"),
    preview: "/images/save-preview-1.webp",
    description: "Level 1 - Village Square",
  },
];

const NEW_SAVE_NAME = "Haunted Forest";

/** Save Slots with every action wired up: select, load, delete and save. */
export function SaveSlotsExample() {
  const [slots, setSlots] = useState(exampleSlots);
  const [status, setStatus] = useState("Pick a save file.");

  const nameOf = (slot: SaveSlot) => slot.name ?? slot.id;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <SaveSlots
        className="w-full"
        layout="vertical"
        onSlotClick={(slot) =>
          setStatus(
            slot.isEmpty ? "Empty slot selected." : `Selected ${nameOf(slot)}.`
          )
        }
        onSlotDelete={(slot) => {
          setSlots((current) =>
            current.map((entry) =>
              entry.id === slot.id ? { id: entry.id, isEmpty: true } : entry
            )
          );
          setStatus(`Deleted ${nameOf(slot)}.`);
        }}
        onSlotLoad={(slot) => setStatus(`Loaded ${nameOf(slot)}.`)}
        onSlotSave={(slot) => {
          setSlots((current) =>
            current.map((entry) =>
              entry.id === slot.id
                ? {
                    id: entry.id,
                    isEmpty: false,
                    name: NEW_SAVE_NAME,
                    timestamp: new Date(),
                    preview: "/images/save-preview-1.webp",
                    description: "Level 7 - Haunted Forest",
                  }
                : entry
            )
          );
          setStatus(`Saved ${NEW_SAVE_NAME}.`);
        }}
        slots={slots}
      />
      <p
        className="retro text-center text-muted-foreground text-xs"
        role="status"
      >
        {status}
      </p>
    </div>
  );
}
