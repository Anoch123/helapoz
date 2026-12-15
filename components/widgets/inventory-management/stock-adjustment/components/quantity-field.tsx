
"use client";

import { Input } from "@/components/ui/input";
import { Direction } from "@/lib/types/helper.type";

import DirectionToggle from "./direction-toggle";

type Props = {
  id: string;
  direction: Direction;
  magnitude: string;
  unit?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  invalid?: boolean;
  onDirectionChange: (value: Direction) => void;
  onMagnitudeChange: (value: string) => void;
};

export function cleanMagnitude(value: string): string {
  const stripped = value.replace(/[^0-9.]/g, "");
  const [whole, ...rest] = stripped.split(".");

  return rest.length ? `${whole}.${rest.join("")}` : whole;
}

export function toSigned(
  direction: Direction,
  magnitude: string,
): string {
  const value = magnitude.trim();

  if (!value) return "";

  return direction === "decrease" ? `-${value}` : value;
}

export default function QuantityField({
  id,
  direction,
  magnitude,
  unit,
  disabled,
  autoFocus,
  invalid,
  onDirectionChange,
  onMagnitudeChange,
}: Props) {
  return (
    <div className="space-y-2">
      <DirectionToggle
        value={direction}
        onChange={onDirectionChange}
        disabled={disabled}
      />

      <div className="relative">
        <Input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={magnitude}
          onChange={(event) =>
            onMagnitudeChange(cleanMagnitude(event.target.value))
          }
          required
          autoFocus={autoFocus}
          disabled={disabled}
          placeholder="Quantity"
          aria-invalid={invalid}
          className={`text-base tabular-nums ${
            unit ? "pr-14" : ""
          }`}
        />

        {unit && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}
