
"use client";

import { IconSVG } from "@/components/widgets/layouts/page-kit";
import { Direction } from "@/lib/types/helper.type";

type Props = {
  value: Direction;
  onChange: (value: Direction) => void;
  disabled?: boolean;
};

const OPTIONS: {
  value: Direction;
  label: string;
  path: string;
}[] = [
  {
    value: "increase",
    label: "Add stock",
    path: "M12 19V5M6 11l6-6 6 6",
  },
  {
    value: "decrease",
    label: "Remove",
    path: "M12 5v14M6 13l6 6 6-6",
  },
];

export default function DirectionToggle({
  value,
  onChange,
  disabled,
}: Props) {
  return (
    <div
      role="radiogroup"
      aria-label="Stock direction"
      className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1"
    >
      {OPTIONS.map((option) => {
        const active = value === option.value;

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-md text-sm font-medium transition disabled:opacity-50 ${
              active
                ? `bg-background shadow-sm ${
                    option.value === "increase"
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-destructive"
                  }`
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <IconSVG className="size-4">
              <path d={option.path} />
            </IconSVG>

            {option.label}
          </button>
        );
      })}
    </div>
  );
}
