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
import { Can } from "../widgets/auth/access-control";

type CategoryStatusModalProps = {
  open: boolean;
  isArchiving: boolean;
  targetName?: string;
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  canUpdateStatusPermission: string;
};

export default function CategoryStatusModal({
  open,
  isArchiving,
  targetName,
  isSubmitting,
  onOpenChange,
  onConfirm,
  canUpdateStatusPermission,
}: CategoryStatusModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>
            {isArchiving ? "Archive Category" : "Reactivate Category"}
          </DialogTitle>
          <DialogDescription>
            Are you sure you want to {isArchiving ? "archive" : "reactivate"}{" "}
            &ldquo;{targetName}&rdquo;?
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Can permissions={canUpdateStatusPermission}>
            <Button
              variant={isArchiving ? "destructive" : "default"}
              onClick={onConfirm}
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="animate-spin" />}
              {isArchiving ? "Confirm Archive" : "Confirm Reactivation"}
            </Button>
          </Can>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
