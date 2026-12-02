import { CatalogueCategory, CategoryForm } from "../types/helper.type";

export function nameInitialLetters(text:any) {
    return text.split(" ").map((w:string) => w[0]).join("");
}

export function replaceUnderscoresWithSpaces(role:String){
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
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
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

export function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}