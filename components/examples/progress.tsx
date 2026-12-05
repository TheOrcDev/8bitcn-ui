"use client";

import { useState } from "react";

import { Label } from "@/components/ui/8bit/label";
import { Progress } from "@/components/ui/8bit/progress";
import { Slider } from "@/components/ui/8bit/slider";

const START_CHARGE = 20;

export function ProgressControlExample() {
  const [charge, setCharge] = useState(START_CHARGE);

  return (
    <div className="flex w-96 flex-col gap-6">
      <Progress aria-label="Charge meter" value={charge} variant="retro" />
      <div className="flex flex-col gap-3">
        <Label htmlFor="progress-boost">Boost</Label>
        <Slider
          id="progress-boost"
          max={100}
          onValueChange={(next) =>
            setCharge(Array.isArray(next) ? next[0] : next)
          }
          step={10}
          value={[charge]}
        />
      </div>
    </div>
  );
}
