import { AlertTriangle, Check, Eye, EyeOff, Lock } from "lucide-react";
import { Input } from "./input";
import { useState } from "react";
import { cn } from "@/lib/utils";

function PasswordField({
  id,
  label,
  labelRight,
  value,
  onChange,
  placeholder,
  disabled,
  visible,
  onToggleVisible,
  autoFocus,
  invalid,
  valid,
}: {
  id: string;
  label: string;
  /** Small slot on the label row (right side). */
  labelRight?: React.ReactNode;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  disabled?: boolean;
  visible: boolean;
  onToggleVisible: () => void;
  autoFocus?: boolean;
  invalid?: boolean;
  valid?: boolean;
}) {
  const [capsOn, setCapsOn] = useState(false);

  function trackCaps(e: React.KeyboardEvent<HTMLInputElement>) {
    setCapsOn(e.getModifierState?.("CapsLock") ?? false);
  }

  return (
    <div className="space-y-1">
      <div className="flex min-h-5 items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {capsOn ? (
          <span className="flex items-center gap-1 text-xs text-amber-600">
            <AlertTriangle className="size-3" />
            Caps Lock is on
          </span>
        ) : (
          labelRight
        )}
      </div>
      <div className="group relative">
        <span className="pointer-events-none absolute left-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md bg-muted text-muted-foreground transition-colors group-focus-within:bg-primary/10 group-focus-within:text-primary">
          <Lock className="size-3" />
        </span>
        <Input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          className={cn(
            "h-10 rounded-lg bg-background pl-10 pr-16 transition-shadow",
            "focus-visible:shadow-[0_0_0_4px] focus-visible:shadow-primary/10",
            invalid &&
              "border-destructive focus-visible:ring-destructive/30 focus-visible:shadow-destructive/10",
            valid &&
              "border-emerald-500 focus-visible:ring-emerald-500/30 focus-visible:shadow-emerald-500/10",
          )}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={trackCaps}
          onKeyUp={trackCaps}
          onBlur={() => setCapsOn(false)}
          placeholder={placeholder}
          disabled={disabled}
          autoFocus={autoFocus}
        />
        <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {valid && (
            <span className="flex size-4 animate-in zoom-in-50 items-center justify-center rounded-full bg-emerald-500 text-white">
              <Check className="size-2.5" strokeWidth={3} />
            </span>
          )}
          <button
            type="button"
            onClick={onToggleVisible}
            disabled={disabled}
            aria-label={visible ? "Hide password" : "Show password"}
            className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
          >
            {visible ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export { PasswordField }