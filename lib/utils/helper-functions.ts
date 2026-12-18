import { BILLING_CYCLE_DAYS, CRITICAL_DAYS, DAY_MS, LOCATION_TYPES, WARN_DAYS } from "../constants/helper-constants";
import { CatalogueCategory, CategoryForm, StockBalanceRow, Subscription, SubState, SystemInvoice } from "../types/helper.type";

export function nameInitialLetters(text: string) {
    return text.split(" ").map((w:string) => w[0]).join("");
}

export function replaceUnderscoresWithSpaces(role: string){
    return role.replace("_", " ");
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-LK", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}

export function formatLabel(value: string) {
  return value
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");
}

export const formatMoney = (value?: number | null) =>
  typeof value === "number"
    ? new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "LKR",
        currencyDisplay: "code",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      })
        .format(value)
        .replace("LKR", "Rs.")
    : "—";

export const getInitials = (name?: string | null) =>
  (name ?? "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "U";

export const daysUntil = (date?: string | Date | null) => {
  if (!date) return null;
  const diff = new Date(date).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
};

export function generatePassword(length = 16) {
  const charset =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*";
  const values = new Uint32Array(length);
  crypto.getRandomValues(values);
  return Array.from(values, (v) => charset[v % charset.length]).join("");
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "";
  return (first + last).toUpperCase();
}

export function isValidUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export function formatAmount(value: number | string, currency: string) {
  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(Number(value) || 0);
}

export function userRoleToLabel(role: string) {
  switch (role) {
    case "SHOP_ADMIN":
      return "Shop Admin";
    case "SHOP_USER":
      return "Shop User";
    default:
      return role;
  }
}

export function toCategoryForm(category: CatalogueCategory): CategoryForm {
  return {
    name: category.name,
    description: category.description ?? "",
    parent_id: category.parent_id,
  };
}

export function toCategoryPayload(form: CategoryForm) {
  return {
    name: form.name.trim(),
    description: form.description.trim() || null,
    parent_id: form.parent_id,
  };
}

export function getSelectableParents(
  categories: CatalogueCategory[],
  editingId?: string
) {
  return categories.filter(
    (category) => category.status === "ACTIVE" && category.id !== editingId
  );
}

export function createParentLabelResolver(categories: CatalogueCategory[]) {
  const byId = new Map(categories.map((category) => [category.id, category]));

  return (category: CatalogueCategory) => {
    if (!category.parent_id) return "Root category";
    return byId.get(category.parent_id)?.name ?? "Parent unavailable";
  };
}

export function handleDatabaseError(
  operation: string,
  error: unknown,
): never {
  console.error(`${operation} database error:`, error);

  throw new Error(`Database error during ${operation}`);
}

export function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function isShopAdmin(role: string) {
  return role === "SHOP_ADMIN";
}

export function parsePositiveInteger(
  value: string | null,
  fallback: number,
): number | null {
  if (value === null) {
    return fallback;
  }

  if (!/^\d+$/.test(value)) {
    return null;
  }

  const parsed = Number(value);

  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    return null;
  }

  return parsed;
}

export function getSubscriptionState(sub: Subscription, now: Date | null): SubState {
  if (!sub) {
    return {
      tone: "neutral",
      label: "No plan",
      message: "No active subscription found for this shop.",
      daysLeft: null,
      progress: 0,
    };
  }

  const status = (sub.status ?? "").toLowerCase();
  const inactive = [
    "canceled",
    "cancelled",
    "expired",
    "suspended",
    "inactive",
  ].includes(status);

  if (inactive) {
    return {
      tone: "danger",
      label: replaceUnderscoresWithSpaces(status),
      message: `Your subscription is ${replaceUnderscoresWithSpaces(status)}. Renew to restore full access.`,
      daysLeft: null,
      progress: 100,
    };
  }

  const endRaw = sub.currentPeriodEnd ?? sub.nextBillingDate;
  const end = endRaw ? new Date(endRaw) : null;

  // Before mount (no clock yet) or no date at all
  if (!now || !end) {
    return {
      tone: status === "past_due" ? "danger" : "neutral",
      label: replaceUnderscoresWithSpaces(status) || "Plan",
      message: "Billing dates are not available.",
      daysLeft: null,
      progress: 0,
    };
  }

  const diffDays = Math.ceil((end.getTime() - now.getTime()) / DAY_MS);
  const progress = Math.min(
    100,
    Math.max(
      0,
      ((BILLING_CYCLE_DAYS - Math.max(diffDays, 0)) / BILLING_CYCLE_DAYS) * 100,
    ),
  );

  // Overdue / past due -> grace period logic
  if (diffDays < 0 || status === "past_due") {
    const overdue = Math.max(0, -diffDays);
    const graceLeft = Math.max(0, (sub.gracePeriodDays ?? 0) - overdue);

    if (graceLeft > 0) {
      return {
        tone: "danger",
        label: `Grace · ${graceLeft}d`,
        message: `Payment is overdue. Access continues for ${graceLeft} more ${graceLeft === 1 ? "day" : "days"}.`,
        daysLeft: 0,
        progress: 100,
      };
    }

    return {
      tone: "danger",
      label: "Expired",
      message: "Your subscription has expired. Renew to restore full access.",
      daysLeft: 0,
      progress: 100,
    };
  }

  if (diffDays <= CRITICAL_DAYS) {
    return {
      tone: "danger",
      label: diffDays === 0 ? "Due today" : `${diffDays}d left`,
      message:
        diffDays === 0
          ? "Your plan renews today. Make sure billing is up to date."
          : `Your plan renews in ${diffDays} ${diffDays === 1 ? "day" : "days"}. Make sure billing is up to date.`,
      daysLeft: diffDays,
      progress,
    };
  }

  if (diffDays <= WARN_DAYS) {
    return {
      tone: "warn",
      label: `${diffDays}d left`,
      message: `Your plan renews in ${diffDays} days.`,
      daysLeft: diffDays,
      progress,
    };
  }

  return {
    tone: "ok",
    label: `${diffDays}d left`,
    message: `Your subscription is in good standing. Renews in ${diffDays} days.`,
    daysLeft: diffDays,
    progress,
  };
}

export const safeFormatDate = (date: string | null | undefined) => {
  return date ? formatDate(date) : "—";
};

export function formatInvoiceType(type: SystemInvoice["invoice_type"]) {
  const labels: Record<SystemInvoice["invoice_type"], string> = {
    SUBSCRIPTION: "Subscription",
    ADDITIONAL_USERS: "Additional Users",
    ADJUSTMENT: "Adjustment",
    ADD_ON_PURCHASE: "Add-on Purchase",
  };

  return labels[type];
}

export function getStatusClass(status: string) {
  switch (status) {
    // Success
    case "ACTIVE":
    case "PAID":
    case "CONFIRMED":
    case "COMPLETED":
      return "bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400";

    // Pending / waiting
    case "PENDING":
    case "UNPAID":
      return "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/10 dark:text-yellow-400";

    // Draft / not finalized
    case "DRAFT":
      return "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400";

    // Partially completed
    case "PARTIALLY_PAID":
      return "bg-orange-100 text-orange-700 dark:bg-orange-500/10 dark:text-orange-400";

    // In progress
    case "IN_TRANSIT":
      return "bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400";

    // Posted / finalized
    case "POSTED":
      return "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400";

    // Warning
    case "OVERDUE":
      return "bg-orange-100 text-orange-700 dark:bg-orange-500/10 dark:text-orange-400";

    // Cancelled / neutral
    case "CANCELLED":
      return "bg-muted text-muted-foreground";

    // Failed / rejected / invalid
    case "FAILED":
    case "REJECTED":
    case "VOID":
      return "bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400";

    default:
      return "bg-muted text-muted-foreground";
  }
}

export function isValidQuantityDelta(value: string) {
  if (!/^-?\d{1,14}(\.\d{1,4})?$/.test(value.trim())) {
    return false;
  }

  const quantity = Number(value);

  return Number.isFinite(quantity) && quantity !== 0;
}

export function formatNumber(value: number) {
  if (!Number.isFinite(value)) return "0";

  return value.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  });
}

export function typeLabel(type: string): string {
  return LOCATION_TYPES.find((item) => item.value === type)?.label ?? type;
}

export function formatPrice(
  amount: number | string,
  currency: string,
): string {
  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount)) return "—";

  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
    }).format(numericAmount);
  } catch {
    return `${currency} ${numericAmount.toFixed(2)}`;
  }
}

export function formatQuantity(value: number | string | null | undefined) {
  const quantity = Number(value ?? 0);

  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 4,
  }).format(quantity);
}


export function getProductName(row: {
  product: StockBalanceRow["product"];
  variant: StockBalanceRow["variant"];
}) {
  return [
    row.product?.name ?? "Unknown product",
    row.variant?.variant_name && row.variant.variant_name !== "Default"
      ? row.variant.variant_name
      : null,
  ]
    .filter(Boolean)
    .join(" - ");
}

export function getUnitLabel(row: { unit: StockBalanceRow["unit"] }) {
  return row.unit?.symbol || row.unit?.code || "";
}

/**
 * Shared validation functions for inventory services
 * Accept custom error factories to maintain service-specific error types
 */

export const QUANTITY_REGEX = /^\d{1,14}(\.\d{1,4})?$/;
export const QUANTITY_REGEX_SIGNED = /^-?\d{1,14}(\.\d{1,4})?$/;
const MAX_NOTES_LENGTH = 1000;
const MAX_REFERENCE_TYPE_LENGTH = 100;
const MAX_DECIMAL_PLACES = 4;
const MAX_INTEGER_DIGITS = 14;

export function validateQuantity(
  value: string | number,
  makeError: (message: string) => Error,
): string {
  const quantity = String(value).trim();

  if (!QUANTITY_REGEX.test(quantity)) {
    throw makeError(
      "Quantity must have up to 14 integer digits and 4 decimal places.",
    );
  }

  if (!/[1-9]/.test(quantity)) {
    throw makeError("Quantity must be greater than zero.");
  }

  return quantity;
}

export function validateQuantitySigned(
  value: string | number,
  makeError: (message: string) => Error,
): string {
  const quantity = String(value).trim();

  if (!QUANTITY_REGEX_SIGNED.test(quantity)) {
    throw makeError("Enter a valid signed quantity.");
  }

  const unsigned = quantity.replace(/^-/, "");
  const [integer = "0", fraction = ""] = unsigned.split(".");

  if (!/[1-9]/.test(unsigned)) {
    throw makeError("Quantity cannot be zero.");
  }

  if (fraction.length > MAX_DECIMAL_PLACES) {
    throw makeError(
      `Quantity cannot have more than ${MAX_DECIMAL_PLACES} decimal places.`,
    );
  }

  if (integer.replace(/^0+/, "").length > MAX_INTEGER_DIGITS) {
    throw makeError("Quantity is too large.");
  }

  return quantity;
}

export function validateNotes(
  notes?: string | null,
  makeError?: (message: string) => Error,
): string | null {
  if (notes === undefined || notes === null) {
    return null;
  }

  if (typeof notes !== "string") {
    throw makeError?.("Notes must be a string.") ?? new Error("Notes must be a string.");
  }

  if (notes.length > MAX_NOTES_LENGTH) {
    throw makeError?.(`Notes cannot exceed ${MAX_NOTES_LENGTH} characters.`) ??
      new Error(`Notes cannot exceed ${MAX_NOTES_LENGTH} characters.`);
  }

  return notes.trim() || null;
}

export function validateReferenceType(
  value?: string | null,
  makeError?: (message: string) => Error,
): string | null {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value !== "string" || value.trim().length > MAX_REFERENCE_TYPE_LENGTH) {
    throw makeError?.(`Reference type cannot exceed ${MAX_REFERENCE_TYPE_LENGTH} characters.`) ??
      new Error(`Reference type cannot exceed ${MAX_REFERENCE_TYPE_LENGTH} characters.`);
  }

  return value.trim() || null;
}

export function validateReferenceId(
  value?: string | null,
  makeError?: (message: string) => Error,
): string | null {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  if (typeof value !== "string") {
    throw makeError?.("Invalid reference ID.") ?? new Error("Invalid reference ID.");
  }

  const trimmed = value.trim();

  if (!trimmed) {
    return null;
  }

  if (!isValidUuid(trimmed)) {
    throw makeError?.("Invalid reference ID format.") ?? new Error("Invalid reference ID format.");
  }

  return trimmed;
}

export function validateConversionFactor(
  value: unknown,
  makeError: (message: string) => Error,
): string {
  const factor = String(value).trim();

  if (!QUANTITY_REGEX.test(factor) || !/[1-9]/.test(factor)) {
    throw makeError("Invalid conversion factor.");
  }

  return factor;
}

export function validateDate(
  value: string,
  field: string,
  makeError: (message: string, code: string) => Error,
): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw makeError(`Invalid ${field}. Use YYYY-MM-DD.`, "INVALID_DATE");
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw makeError(`Invalid ${field}.`, "INVALID_DATE");
  }
}

export function validateLocationIds(
  sourceLocationId: string,
  destinationLocationId: string,
  makeError: (message: string) => Error,
): void {
  if (!isValidUuid(sourceLocationId) || !isValidUuid(destinationLocationId)) {
    throw makeError("Invalid source or destination inventory location.");
  }

  if (sourceLocationId === destinationLocationId) {
    throw makeError("Source and destination locations must be different.");
  }
}

export function validateUuid(
  value: string,
  field: string,
  makeError: (message: string, code: string) => Error,
): void {
  if (!isValidUuid(value)) {
    throw makeError(`Invalid ${field}.`, "INVALID_FILTER");
  }
}

/**
 * Multiplies two non-negative decimal strings without floating-point
 * arithmetic. Preserves precision of PostgreSQL numeric values.
 */
export function multiplyDecimals(first: string, second: string): string {
  const parseDecimal = (value: string) => {
    const [integerPart, fractionPart = ""] = value.split(".");

    return {
      digits: BigInt(`${integerPart}${fractionPart}`.replace(/^0+(?=\d)/, "") || "0"),
      scale: fractionPart.length,
    };
  };

  const a = parseDecimal(first);
  const b = parseDecimal(second);

  const product = a.digits * b.digits;
  const scale = a.scale + b.scale;

  if (scale === 0) return product.toString();

  const padded = product.toString().padStart(scale + 1, "0");
  const integerPart = padded.slice(0, -scale);
  const fractionPart = padded.slice(-scale).replace(/0+$/, "");

  return fractionPart ? `${integerPart}.${fractionPart}` : integerPart;
}

export function formatStock(value: string | number) {
  const parsed = Number(value);

  if (!Number.isFinite(parsed)) {
    return "0";
  }

  return parsed.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  });
}

export function getConvertedQuantity(
  quantity: string,
  conversionFactor: string | number,
) {
  try {
    return multiplyDecimals(
      quantity,
      String(conversionFactor),
    );
  } catch {
    return null;
  }
}