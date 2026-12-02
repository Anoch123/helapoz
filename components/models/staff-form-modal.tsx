"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { Can } from "../widgets/auth/access-control";

type StaffFormValues = {
  displayName: string;
  email: string;
  phone: string;
  password: string;
};

type StaffFormErrors = Partial<Record<keyof StaffFormValues, string>>;

type StaffFormModalProps = {
  open: boolean;
  form: StaffFormValues;
  errors: StaffFormErrors;
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onFieldChange: <K extends keyof StaffFormValues>(
    field: K,
    value: StaffFormValues[K],
  ) => void;
  onSubmit: () => void;
  canAddPermission: string;
};

export default function StaffFormModal({
  open,
  form,
  errors,
  isSubmitting,
  onOpenChange,
  onFieldChange,
  onSubmit,
  canAddPermission,
}: StaffFormModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Add Staff Member</DialogTitle>
          <DialogDescription>
            Create a new staff account for your shop. An available purchased
            seat will be assigned automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="staff-display-name">Full name</Label>
            <Input
              id="staff-display-name"
              value={form.displayName}
              onChange={(event) =>
                onFieldChange("displayName", event.target.value)
              }
              placeholder="Enter staff member's name"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.displayName)}
            />
            {errors.displayName && (
              <p className="text-sm text-destructive">{errors.displayName}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="staff-email">Email address</Label>
            <Input
              id="staff-email"
              type="email"
              value={form.email}
              onChange={(event) => onFieldChange("email", event.target.value)}
              placeholder="staff@example.com"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.email)}
            />
            {errors.email && (
              <p className="text-sm text-destructive">{errors.email}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="staff-phone">Phone number</Label>
            <Input
              id="staff-phone"
              type="tel"
              value={form.phone}
              onChange={(event) => onFieldChange("phone", event.target.value)}
              placeholder="Enter phone number (optional)"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.phone)}
            />
            {errors.phone && (
              <p className="text-sm text-destructive">{errors.phone}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="staff-password">Temporary password</Label>
            <Input
              id="staff-password"
              type="password"
              value={form.password}
              onChange={(event) =>
                onFieldChange("password", event.target.value)
              }
              placeholder="Minimum 8 characters"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.password)}
            />
            {errors.password && (
              <p className="text-sm text-destructive">{errors.password}</p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>

          <Can permissions={canAddPermission}>
            <Button type="button" onClick={onSubmit} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
              Create Staff
            </Button>
          </Can>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
