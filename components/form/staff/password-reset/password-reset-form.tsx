"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { buildPasswordResetSchemas, DEFAULT_MIN_PASSWORD_LENGTH } from "@/lib/validations/staff-password-reset";
import { InlineAlert } from "@/components/widgets/layouts/page-kit";
import { Button } from "@/components/ui/button";
import { PasswordResetFormProps } from "@/lib/types/helper.type";
import { STRENGTH_LEVELS } from "@/lib/constants/helper-constants";
import { generatePassword } from "@/lib/utils/helper-functions";
import { PasswordField } from "@/components/ui/password-fields";

export default function PasswordResetForm({
  onSubmit,
  onCancel,
  onSuccess,
  isSubmitting = false,
  targetName,
  minLength = DEFAULT_MIN_PASSWORD_LENGTH,
  title = "Reset Password",
  submitLabel = "Reset Password",
}: PasswordResetFormProps) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [generated, setGenerated] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const schemas = useMemo(
    () => buildPasswordResetSchemas(minLength),
    [minLength],
  );

  const checks = useMemo(
    () => [
      {
        id: "length",
        label: `${minLength}+ chars`,
        passed: newPassword.length >= minLength,
      },
      {
        id: "case",
        label: "Aa",
        passed: /[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword),
      },
      { id: "number", label: "123", passed: /\d/.test(newPassword) },
      { id: "symbol", label: "!@#", passed: /[^A-Za-z0-9]/.test(newPassword) },
    ],
    [newPassword, minLength],
  );

  const passedCount = checks.filter((c) => c.passed).length;

  const score = useMemo(() => {
    if (!newPassword) return 0;
    let s = passedCount;
    if (newPassword.length >= 12) s += 1;
    if (newPassword.length < minLength) s = Math.min(s, 1);
    return Math.min(s, 4);
  }, [passedCount, newPassword, minLength]);

  const strength = STRENGTH_LEVELS[score];
  const hasConfirm = confirmPassword.length > 0;
  const meetsMinimum = schemas.newPassword.safeParse(newPassword).success;
  const matches =
    hasConfirm &&
    schemas.form.safeParse({ newPassword, confirmPassword }).success;
  const mismatch = hasConfirm && !matches;
  const ready = meetsMinimum && matches;

  function handleNewPasswordChange(value: string) {
    setNewPassword(value);
    setGenerated(false);
    setCopied(false);
  }

  function handleGenerate() {
    const next = generatePassword();
    setNewPassword(next);
    setConfirmPassword(next);
    setShowPassword(true);
    setShowConfirm(true);
    setGenerated(true);
    setCopied(false);
    setError(null);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(newPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Couldn't copy to the clipboard.");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = schemas.form.safeParse({ newPassword, confirmPassword });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid password.");
      return;
    }

    try {
      const result = await onSubmit(parsed.data.newPassword);

      if (result) {
        onSuccess();
      } else {
        setError("Couldn't reset the password. Please try again.");
      }
    } catch {
      setError("Couldn't reset the password. Please try again.");
    }
  }

  const linkBtn =
    "flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50";

  return (
    <form onSubmit={handleSubmit}>
      {/* Compact hero header */}
      <DialogHeader className="relative flex-row items-center gap-3.5 space-y-0 overflow-hidden border-b bg-gradient-to-r from-primary/15 via-primary/5 to-transparent px-5 py-4 text-left sm:text-left">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 text-primary/25 [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(to_right,black,transparent_80%)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -left-8 -top-8 size-28 rounded-full bg-primary/20 blur-2xl"
        />

        <div className="relative shrink-0">
          <span
            aria-hidden
            className={cn(
              "absolute -inset-1.5 animate-pulse rounded-2xl transition-colors duration-500",
              ready ? "bg-emerald-500/20" : "bg-primary/20",
            )}
          />
          <div
            className={cn(
              "relative flex size-11 items-center justify-center rounded-xl text-primary-foreground shadow-lg ring-2 transition-all duration-500",
              ready
                ? "bg-emerald-500 shadow-emerald-500/30 ring-emerald-500/25"
                : "bg-primary shadow-primary/30 ring-primary/20",
            )}
          >
            <ShieldCheck className="size-6" />
          </div>
        </div>

        <div className="relative min-w-0 space-y-0.5">
          <DialogTitle className="text-lg font-semibold leading-tight tracking-tight">
            {title}
          </DialogTitle>
          <DialogDescription className="truncate text-xs">
            {targetName ? (
              <>
                Set a new password for{" "}
                <span className="font-medium text-foreground">
                  {targetName}
                </span>
              </>
            ) : (
              "Set a new password."
            )}
          </DialogDescription>
        </div>
      </DialogHeader>

      {/* Body */}
      <div className="space-y-3 px-5 py-4">
        <PasswordField
          id="new-password"
          label="New password"
          labelRight={
            <span className="flex items-center gap-0.5">
              {generated && (
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={isSubmitting}
                  className={cn(
                    linkBtn,
                    "animate-in fade-in",
                    copied
                      ? "text-emerald-600"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {copied ? (
                    <Check className="size-3" strokeWidth={3} />
                  ) : (
                    <Copy className="size-3" />
                  )}
                  {copied ? "Copied" : "Copy"}
                </button>
              )}
              <button
                type="button"
                onClick={handleGenerate}
                disabled={isSubmitting}
                className={cn(
                  linkBtn,
                  "group text-primary hover:bg-primary/10",
                )}
              >
                <Sparkles className="size-3 transition-transform group-hover:rotate-12" />
                Generate
              </button>
            </span>
          }
          value={newPassword}
          onChange={handleNewPasswordChange}
          placeholder={`At least ${minLength} characters`}
          disabled={isSubmitting}
          visible={showPassword}
          onToggleVisible={() => setShowPassword((v) => !v)}
          autoFocus
        />

        {/* Strength + requirements, one tight row each */}
        <div className="space-y-2 rounded-lg border bg-muted/30 px-3 py-2.5">
          <div className="flex items-center gap-2.5" aria-live="polite">
            <div className="flex flex-1 items-center gap-1">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={cn(
                    "h-1.5 flex-1 rounded-full bg-muted transition-all duration-300",
                    newPassword && i < score && strength.bar,
                  )}
                />
              ))}
            </div>
            <span
              className={cn(
                "w-16 rounded-full px-2 py-0.5 text-center text-[11px] font-medium transition-colors",
                newPassword ? strength.pill : "bg-muted text-muted-foreground",
              )}
            >
              {newPassword ? strength.label : "—"}
            </span>
          </div>

          <ul className="flex flex-wrap gap-1">
            {checks.map((c) => (
              <li
                key={c.id}
                className={cn(
                  "flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] transition-all duration-300",
                  c.passed
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    : "border-border bg-background text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex size-3 items-center justify-center rounded-full transition-colors",
                    c.passed
                      ? "bg-emerald-500 text-white"
                      : "bg-muted-foreground/25",
                  )}
                >
                  {c.passed && <Check className="size-2" strokeWidth={4} />}
                </span>
                {c.label}
              </li>
            ))}
          </ul>
        </div>

        <PasswordField
          id="confirm-password"
          label="Confirm password"
          labelRight={
            mismatch ? (
              <span className="animate-in fade-in text-xs text-destructive">
                Doesn&apos;t match yet
              </span>
            ) : matches ? (
              <span className="flex animate-in fade-in items-center gap-1 text-xs text-emerald-600">
                <Check className="size-3" strokeWidth={3} />
                Passwords match
              </span>
            ) : null
          }
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder="Re-enter password"
          disabled={isSubmitting}
          visible={showConfirm}
          onToggleVisible={() => setShowConfirm((v) => !v)}
          invalid={mismatch}
          valid={matches}
        />

        {error && <InlineAlert>{error}</InlineAlert>}
      </div>

      <DialogFooter className="gap-2 border-t bg-muted/40 px-5 py-3 sm:gap-0 mb-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSubmitting}
          className="mr-2"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting || !ready}
          className="shadow-md shadow-primary/25"
        >
          {isSubmitting ? (
            <Loader2 className="animate-spin" />
          ) : (
            <KeyRound />
          )}
          {isSubmitting ? "Resetting..." : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}