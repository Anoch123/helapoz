import { AlertCircle, LucideIcon } from "lucide-react";

export type Tone = "success" | "info" | "warning" | "danger" | "neutral";

export type TabKey = "overview" | "subscription" | "permissions";

export type SubscriptionAccessScreenProps = {
  code: string;
};

export type MessageConfig = {
  title: string;
  description: string;
  detail: string;
  icon: LucideIcon;
  status: string;
  tone: Tone;
  canRetry?: boolean;
};

export type ShopAccessScreenProps = {
  code: string;
};

export type AccessMessage = {
  title: string;
  description: string;
  action: string;
  icon: typeof AlertCircle;
};

export type StaffPermissions = {
  "staff.view": boolean;
  "staff.create": boolean;
  "staff.update": boolean;
  "staff.status.manage": boolean;
  "staff.permissions.view": boolean;
  "staff.permissions.manage": boolean;
  "staff.remove": boolean;
};

export type PasswordResetFormProps = {
  /** Called with the validated new password. Return a truthy value on success. */
  onSubmit: (password: string) => Promise<unknown> | unknown;
  onCancel: () => void;
  /** Called after onSubmit resolves truthy. */
  onSuccess: () => void;
  isSubmitting?: boolean;
  /** Shown in the description, e.g. "Set a new password for John." */
  targetName?: string;
  minLength?: number;
  title?: string;
  submitLabel?: string;
};

export type ShopUserRecord = {
  membershipId: string;
  userId: string;
  displayName: string;
  email: string;
  phone: string | null;
  status: string;
  createdAt: string;
};

export type ShopUserListResult = {
  users: ShopUserRecord[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  seatSummary: ShopSeatSummary;
};

export type CreateShopUserResult = {
  membershipId: string;
  seatId: string;
  seatAmount: number;
};

export type ShopSeatSummary = {
  availableSeats: number;
  assignedSeats: number;
  revokedSeats: number;
  totalPurchasedSeats: number;
};

export type ShopUserDetails = ShopUserRecord & {
  seatId: string | null;
  seatAmount: number | null;
};

export type RemoveShopUserResult = {
  membershipId: string;
  userId: string;
  displayName: string;
  seatId: string | null;
  seatAmount: number | null;
  seatReleased: boolean;
};