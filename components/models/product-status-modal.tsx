
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Can } from "@/components/widgets/auth/access-control";

type ProductStatusModalProps = {
  open: boolean;
  isArchiving: boolean;
  targetName?: string;
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  canUpdateStatusPermission: string;
};

export default function ProductStatusModal({
  open,
  isArchiving,
  targetName,
  isSubmitting,
  onOpenChange,
  onConfirm,
  canUpdateStatusPermission,
}: ProductStatusModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>
            {isArchiving ? "Archive Product" : "Reactivate Product"}
          </DialogTitle>

          <DialogDescription>
            Are you sure you want to{" "}
            {isArchiving ? "archive" : "reactivate"}{" "}
            &ldquo;{targetName}&rdquo;?
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>

          <Can permissions={canUpdateStatusPermission}>
            <Button
              type="button"
              variant={isArchiving ? "destructive" : "default"}
              onClick={onConfirm}
              disabled={isSubmitting}
            >
              {isSubmitting && (
                <Loader2 className="animate-spin" />
              )}

              {isArchiving
                ? "Confirm Archive"
                : "Confirm Reactivation"}
            </Button>
          </Can>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
