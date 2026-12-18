import {
  AlertCircle,
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Building2,
  CalendarX,
  ChartNoAxesCombined,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FolderTreeIcon,
  KeyRound,
  LayoutDashboard,
  LogIn,
  LucideIcon,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  PackageMinus,
  PackagePlus,
  Phone,
  Receipt,
  ReceiptText,
  Settings,
  ShieldAlert,
  ShieldQuestion,
  ShoppingCart,
  SlidersHorizontal,
  Store,
  UserCircle,
  UserRoundX,
  Users,
  UserX,
  Warehouse,
  XCircle,
} from "lucide-react";
import {
  CategoryForm,
  CategoryStatusFilter,
  BrandStatusFilter,
  MenuAction,
  NavigationGroup,
  SubTone,
  StockAdjustmentStatus,
  LocationType,
  SystemInvoiceFilters,
} from "../types/helper.type";
import { AccessMessage, Tone } from "../types/helper.type";
import { Tags } from "lucide-react";

export const BASICSYSTEMDATA = {
  appTitle: "Helapoz - Pos System",
  appName: "HELAPOZ",
  appNameCapitalize: "Helapoz",
  appDescription:
    "HELAPOZ is a modern and efficient point-of-sale (POS) system designed to streamline business operations and enhance customer experiences. With its user-friendly interface and powerful features, HELAPOZ empowers businesses to manage sales, inventory, and customer interactions seamlessly.",
  appKeywords:
    "HELAPOZ, POS, point-of-sale, business management, inventory control, customer engagement, sales tracking, modern POS system, efficient business operations, user-friendly interface",
  email: "support@helapoz.com",
  phone: "+94 76 344 3826",
  whatsapp: "94770000000",
  hours: "Mon–Fri, 9:00 AM – 6:00 PM (GMT+5:30)",
};

export const navigationItems = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Staff Management",
    href: "/manage-staff",
    icon: Users,
  },
  {
    title: "All Products",
    href: "/catalogue/manage-products",
    icon: Package,
  },
  {
    title: "Categories",
    href: "/catalogue/manage-categories",
    icon: FolderTreeIcon,
  },
  {
    title: "Brands",
    href: "/catalogue/manage-brands",
    icon: Tags,
  },
  {
    title: "Sales",
    href: "/sales",
    icon: ShoppingCart,
  },
];

export const navigationGroups: NavigationGroup[] = [
  {
    title: "Overview",
    key: "overview",
    collapsible: false,
    items: [
      {
        title: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "Business Management",
    key: "business",
    collapsible: false,
    items: [
      {
        title: "Staff Management",
        href: "/manage-staff",
        icon: Users,
      },
    ],
  },
  {
    title: "Manage Products",
    key: "products",
    collapsible: true,
    icon: Package,
    items: [
      {
        title: "All Products",
        href: "/catalogue/manage-products",
        icon: Package,
      },
      {
        title: "Categories",
        href: "/catalogue/manage-categories",
        icon: FolderTreeIcon,
      },
      {
        title: "Brands",
        href: "/catalogue/manage-brands",
        icon: Tags,
      },
    ],
  },
  {
    title: "Inventory Management",
    key: "inventory",
    collapsible: true,
    icon: Warehouse,
    items: [
      {
        title: "Inventory Locations",
        href: "/manage-inventory/inventory-locations",
        icon: MapPin,
      },
      {
        title: "Opening Stock",
        href: "/manage-inventory/inventory-opening-stock",
        icon: ClipboardList,
      },
      {
        title: "Stock Receipts",
        href: "/manage-inventory/inventory-receipts",
        icon: PackagePlus,
      },
      {
        title: "Stock Issues",
        href: "/manage-inventory/inventory-issues",
        icon: PackageMinus,
      },
      {
        title: "Stock Adjustments",
        href: "/manage-inventory/inventory-adjustments",
        icon: SlidersHorizontal,
      },
      {
        title: "Stock Transfers",
        href: "/manage-inventory/inventory-transfers",
        icon: ArrowLeftRight,
      },
      {
        title: "Inventory Reports",
        href: "/manage-inventory/inventory-reports",
        icon: ChartNoAxesCombined,
      },
    ],
  },
  {
    title: "Transactions and Reports",
    key: "reports",
    collapsible: true,
    icon: ShoppingCart,
    items: [
      {
        title: "System Invoices",
        href: "/reports/system-invoices",
        icon: ReceiptText,
      },
    ],
  },
];

export const channels = [
  {
    icon: Mail,
    title: "Email",
    value: BASICSYSTEMDATA.email,
    hint: "We reply within one business day",
    href: `mailto:${BASICSYSTEMDATA.email}?subject=Sign-in%20help`,
  },
  {
    icon: Phone,
    title: "Phone",
    value: BASICSYSTEMDATA.phone,
    hint: "Fastest for urgent access issues",
    href: `tel:${BASICSYSTEMDATA.phone.replace(/\s/g, "")}`,
  },
  {
    icon: MessageCircle,
    title: "WhatsApp",
    value: "Chat with us",
    hint: "Quick answers, screenshots welcome",
    href: `https://wa.me/${BASICSYSTEMDATA.whatsapp}`,
  },
];

export const tips = [
  {
    icon: Store,
    title: "Forgot your shop code?",
    body: "Ask your shop administrator, or contact us with your shop name.",
  },
  {
    icon: KeyRound,
    title: "Can't sign in?",
    body: "Double-check all three fields. If it still fails, your account may be locked.",
  },
];

export const features = [
  { label: "Fast billing", icon: Receipt },
  { label: "Staff management", icon: Users },
  { label: "Business insights", icon: BarChart3 },
];

export const issues = [
  {
    icon: Store,
    title: "I forgot my shop code",
    body: "Your shop code was sent when your shop was registered. Ask your shop administrator, or contact us with your shop name and registered email.",
  },
  {
    icon: KeyRound,
    title: "I can't sign in",
    body: "Check that your shop code, email and password are correct. If it still fails, your account may be locked. Contact your shop administrator to reset it.",
  },
  {
    icon: ShieldQuestion,
    title: "My account was disabled",
    body: "Only your shop administrator can re-enable accounts. If you are the administrator, reach out to us and we'll verify and restore access.",
  },
];

export const notifications = [
  // { id: 1, title: "Low stock: Milk packet 1L", meta: "4 left · 5 min ago", tone: "bg-amber-500" },
  // { id: 2, title: "Order #1044 refunded", meta: "Approved by manager · 41 min ago", tone: "bg-red-500" },
  // { id: 3, title: "Card terminal reconnected", meta: "Terminal 2 · 1 hr ago", tone: "bg-emerald-500" },
];

export const accountActions: MenuAction[] = [
  { label: "My profile", icon: UserCircle, href: "/helapoz-profile" },
  { label: "Settings", icon: Settings, href: "/helapoz-settings" },
];

export const toneClasses: Record<Tone, string> = {
  success:
    "bg-emerald-500/10 text-emerald-400 ring-emerald-500/25 dark:text-emerald-400",
  info: "bg-indigo-500/10 text-indigo-700 ring-indigo-500/25 dark:text-indigo-300",
  warning:
    "bg-amber-500/10 text-amber-700 ring-amber-500/25 dark:text-amber-400",
  danger: "bg-red-500/10 text-red-700 ring-red-500/25 dark:text-red-400",
  neutral: "bg-muted text-muted-foreground ring-border",
};

export const dotClasses: Record<Tone, string> = {
  success: "bg-emerald-500",
  info: "bg-indigo-500",
  warning: "bg-amber-500",
  danger: "bg-red-500",
  neutral: "bg-muted-foreground",
};

export const statusTone = (status?: string | null): Tone => {
  switch ((status ?? "").toLowerCase()) {
    case "active":
      return "success";
    case "trialing":
    case "trial":
      return "info";
    case "past_due":
    case "pending":
    case "invited":
      return "warning";
    case "canceled":
    case "cancelled":
    case "expired":
    case "suspended":
    case "inactive":
      return "danger";
    default:
      return "neutral";
  }
};

export const accessMessages: Record<string, AccessMessage> = {
  SHOP_SESSION_CHECK_FAILED: {
    title: "Unable to Verify Your Session",
    description: "We couldn't verify your shop session right now.",
    action:
      "Please try logging in again. If this continues, contact Helapoz support.",
    icon: ShieldAlert,
  },

  SHOP_UNAVAILABLE: {
    title: "Shop Unavailable",
    description:
      "Your shop is currently unavailable. Access to the POS system has been restricted.",
    action: "Please contact Helapoz support for assistance.",
    icon: Building2,
  },

  SHOP_LOOKUP_FAILED: {
    title: "Unable to Verify Shop",
    description: "We couldn't verify your shop information right now.",
    action:
      "Please try again later. Contact Helapoz support if the issue continues.",
    icon: AlertCircle,
  },

  MEMBERSHIP_INACTIVE: {
    title: "Account Access Restricted",
    description: "Your membership in this shop is inactive or unavailable.",
    action: "Please contact your Shop Admin or Helapoz support.",
    icon: UserRoundX,
  },

  MEMBERSHIP_LOOKUP_FAILED: {
    title: "Unable to Verify Membership",
    description: "We couldn't verify your shop membership right now.",
    action:
      "Please try again later. Contact Helapoz support if the issue continues.",
    icon: AlertCircle,
  },

  INVALID_MEMBERSHIP_ROLE: {
    title: "Account Configuration Error",
    description: "Your account has an invalid shop membership role.",
    action: "Please contact Helapoz support to resolve this issue.",
    icon: ShieldAlert,
  },

  EXPIRED: {
    title: "Subscription Expired",
    description:
      "Your shop subscription has expired. Access to Helapoz POS is currently unavailable.",
    action: "Please contact Helapoz support to renew your subscription.",
    icon: CalendarX,
  },

  PAYMENT_REQUIRED: {
    title: "Payment Required",
    description:
      "Your shop subscription is awaiting its initial payment confirmation.",
    action:
      "Please complete your subscription payment and contact Helapoz support.",
    icon: CreditCard,
  },

  SUSPENDED: {
    title: "Subscription Suspended",
    description:
      "Your shop subscription has been suspended. POS access is temporarily unavailable.",
    action: "Please contact Helapoz support for assistance.",
    icon: ShieldAlert,
  },

  CANCELLED: {
    title: "Subscription Cancelled",
    description:
      "Your shop subscription has been cancelled. You currently cannot access the POS system.",
    action:
      "Please contact Helapoz support if you would like to reactivate your subscription.",
    icon: CalendarX,
  },

  NO_SUBSCRIPTION: {
    title: "No Active Subscription",
    description: "We couldn't find a subscription associated with your shop.",
    action: "Please contact Helapoz support to set up your subscription.",
    icon: CreditCard,
  },

  SUBSCRIPTION_CHECK_FAILED: {
    title: "Unable to Verify Subscription",
    description: "We couldn't verify your subscription status right now.",
    action:
      "Please try again later. Contact Helapoz support if the issue continues.",
    icon: AlertCircle,
  },

  // login required codes
  UNAUTHENTICATED: {
    title: "Sign In to Continue",
    description: "You're not signed in, or your session has expired.",
    action:
      "Please sign in again to open your shop. Contact Helapoz support if you keep being signed out.",
    icon: LogIn,
  },

  SHOP_SESSION_MISSING: {
    title: "No Shop Selected",
    description: "We couldn't find an active shop session for your account.",
    action:
      "Please sign in again and choose your shop. Contact Helapoz support if the shop doesn't appear.",
    icon: Store,
  },

  INVALID_SHOP_SESSION: {
    title: "Session No Longer Valid",
    description:
      "Your shop session is invalid or has expired for security reasons.",
    action:
      "Please sign in again to start a new session. Contact Helapoz support if this keeps happening.",
    icon: ShieldAlert,
  },

  SESSION_USER_MISMATCH: {
    title: "Account Mismatch",
    description:
      "This shop session belongs to a different account than the one you're signed in with.",
    action:
      "Please sign out, then sign in with the account that owns this shop. Contact Helapoz support if you need help.",
    icon: UserX,
  },
};

export const fallbackMessage: AccessMessage = {
  title: "Access Restricted",
  description: "Your account cannot currently access the Helapoz POS system.",
  action: "Please contact Helapoz support for assistance.",
  icon: ShieldAlert,
};

export const VARIANTS = {
  login: {
    badge: "Sign in required",
    panel: "from-indigo-600 via-indigo-700 to-indigo-900",
    iconWrap: "bg-indigo-500/10 text-indigo-600",
    badgeStyle: "bg-indigo-500/10 text-indigo-600",
    dot: "bg-indigo-600",
    tip: "bg-indigo-500/10 text-indigo-600",
    panelTitle: "Pick up where you left off",
    panelText:
      "Your session needs to be verified before we can open your shop.",
  },
  restricted: {
    badge: "Access restricted",
    panel: "from-rose-600 via-red-700 to-red-900",
    iconWrap: "bg-destructive/10 text-destructive",
    badgeStyle: "bg-destructive/10 text-destructive",
    dot: "bg-destructive",
    tip: "bg-destructive/10 text-destructive",
    panelTitle: "Your shop is temporarily unavailable",
    panelText:
      "Access to this shop is paused. Your data is safe and nothing has been deleted.",
  },
} as const;

// Authentication or session problems -> send the user to the login page.
export const LOGIN_REQUIRED_CODES = [
  "UNAUTHENTICATED",
  "SHOP_SESSION_MISSING",
  "INVALID_SHOP_SESSION",
  "SESSION_USER_MISMATCH",
];

// Shop, membership, and subscription restrictions -> show the access screen.
export const ACCESS_RESTRICTED_CODES = [
  "SHOP_SESSION_CHECK_FAILED",
  "SHOP_UNAVAILABLE",
  "SHOP_LOOKUP_FAILED",
  "MEMBERSHIP_INACTIVE",
  "MEMBERSHIP_LOOKUP_FAILED",
  "INVALID_MEMBERSHIP_ROLE",
  "EXPIRED",
  "PAYMENT_REQUIRED",
  "SUSPENDED",
  "CANCELLED",
  "NO_SUBSCRIPTION",
  "SUBSCRIPTION_CHECK_FAILED",
];

export const STRENGTH_LEVELS = [
  {
    label: "Too weak",
    bar: "bg-destructive",
    pill: "bg-destructive/10 text-destructive",
  },
  {
    label: "Weak",
    bar: "bg-destructive",
    pill: "bg-destructive/10 text-destructive",
  },
  {
    label: "Fair",
    bar: "bg-amber-500",
    pill: "bg-amber-500/10 text-amber-600",
  },
  { label: "Good", bar: "bg-lime-500", pill: "bg-lime-500/10 text-lime-600" },
  {
    label: "Strong",
    bar: "bg-emerald-500",
    pill: "bg-emerald-500/10 text-emerald-600",
  },
] as const;

export const EMPTY_CATEGORY_FORM: CategoryForm = {
  name: "",
  description: "",
  parent_id: null,
};

export const CATEGORY_STATUS_FILTERS: {
  value: CategoryStatusFilter;
  label: string;
}[] = [
  { value: "ALL", label: "All categories" },
  { value: "ACTIVE", label: "Active" },
  { value: "ARCHIVED", label: "Archived" },
];

export const BRAND_STATUS_FILTERS: {
  value: BrandStatusFilter;
  label: string;
}[] = [
  { value: "ALL", label: "All brands" },
  { value: "ACTIVE", label: "Active" },
  { value: "ARCHIVED", label: "Archived" },
];

export const TONE_STYLES: Record<Tone, string> = {
  success: "bg-green-500/10 text-green-700 dark:text-green-400",
  neutral: "bg-muted text-muted-foreground",
  warning: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  danger: "bg-destructive/10 text-destructive",
  info: "bg-primary/10 text-primary",
};

export const TONE_DOTS: Record<Tone, string> = {
  success: "bg-green-500",
  neutral: "bg-muted-foreground/60",
  warning: "bg-amber-500",
  danger: "bg-destructive",
  info: "bg-primary",
};

export const DEFAULT_FILTERS: SystemInvoiceFilters = {
  search: "",
  status: "ALL",
  type: "ALL",
  dateFrom: "",
  dateTo: "",
};

// Extend with your own status values.
export const STATUS_TONES: Record<string, Tone> = {
  ACTIVE: "success",
  PAID: "success",
  CONFIRMED: "success",
  COMPLETED: "success",
  POSTED: "success",
  PENDING: "warning",
  UNPAID: "warning",
  TRIAL: "info",
  DRAFT: "warning",
  PARTIALLY_PAID: "warning",
  OVERDUE: "warning",
  IN_TRANSIT: "info",
  INACTIVE: "neutral",
  DISABLED: "neutral",
  CANCELLED: "neutral",
  SUSPENDED: "danger",
  EXPIRED: "danger",
  FAILED: "danger",
  REJECTED: "danger",
  VOID: "danger",
  ARCHIVED: "danger",
};

export const WIDTHS = {
  md: "max-w-3xl",
  lg: "max-w-5xl",
  xl: "max-w-6xl",
  "2xl": "max-w-7xl",
  full: "max-w-none",
} as const;

export const subStyles: Record<
  SubTone,
  { chip: string; dot: string; banner: string; bar: string; icon: LucideIcon }
> = {
  ok: {
    chip: "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
    dot: "bg-emerald-500",
    banner: "border-emerald-200 bg-emerald-50 text-emerald-800",
    bar: "bg-emerald-500",
    icon: CheckCircle2,
  },
  warn: {
    chip: "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100",
    dot: "bg-amber-500",
    banner: "border-amber-200 bg-amber-50 text-amber-800",
    bar: "bg-amber-500",
    icon: AlertTriangle,
  },
  danger: {
    chip: "border-red-200 bg-red-50 text-red-700 hover:bg-red-100",
    dot: "bg-red-500",
    banner: "border-red-200 bg-red-50 text-red-800",
    bar: "bg-red-500",
    icon: XCircle,
  },
  neutral: {
    chip: "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100",
    dot: "bg-slate-400",
    banner: "border-slate-200 bg-slate-50 text-slate-700",
    bar: "bg-slate-400",
    icon: CreditCard,
  },
};

// STYLES
export const inputClass =
  "h-12 rounded-xl px-4 focus-visible:border-indigo-500 focus-visible:ring-4 focus-visible:ring-indigo-500/15";

export const inputGroupClass =
  "h-12 rounded-xl has-[[data-slot=input-group-control]:focus-visible]:border-indigo-500 has-[[data-slot=input-group-control]:focus-visible]:ring-4 has-[[data-slot=input-group-control]:focus-visible]:ring-indigo-500/15";

export const iconBtn =
  "relative flex size-10 items-center justify-center rounded-xl border bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground";

export const panelCls =
  "absolute right-0 top-full z-40 mt-2 overflow-hidden rounded-xl border bg-white shadow-lg shadow-slate-900/10";

export const menuItemCls =
  "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500";

export const sectionLabelCls = "px-3 pb-1 pt-2 text-xs font-medium text-slate-400";

export const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50";

export const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

export const emeraldButton =
  "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 focus-visible:ring-emerald-600";

export const pagerClass =
  "inline-flex size-9 items-center justify-center rounded-full border bg-card transition hover:bg-muted disabled:pointer-events-none disabled:opacity-40";

// VARIABLES
export const BILLING_CYCLE_DAYS = 30; // used for the cycle progress bar
export const WARN_DAYS = 10; // amber at or below this many days left
export const CRITICAL_DAYS = 3; // red at or below this many days left
export const DAY_MS = 1000 * 60 * 60 * 24;
export const CATEGORY_NAME_MAX_LENGTH = 100;
export const CATEGORY_DESCRIPTION_MAX_LENGTH = 500;
export const BRAND_NAME_MAX_LENGTH = 100;
export const BRAND_DESCRIPTION_MAX_LENGTH = 500;
/** Select items can't use an empty value, so this stands in for "no parent". */
export const NO_PARENT_VALUE = "none";
export const MAX_VISIBLE_VARIANTS = 50;

export const PAGE_SIZE = 20;

export const MAX_VISIBLE_PRODUCTS = 50;

export const STATUS_FILTERS: { value: StockAdjustmentStatus | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "DRAFT", label: "Draft" },
  { value: "POSTED", label: "Posted" },
  { value: "CANCELLED", label: "Cancelled" },
];

export const LOCATION_TYPES: { value: LocationType; label: string }[] = [
  { value: "STORE", label: "Store" },
  { value: "WAREHOUSE", label: "Warehouse" },
  { value: "BRANCH", label: "Branch" },
  { value: "OTHER", label: "Other" },
];

export const HELAPOZ_PERMISSIONS = {
  // Dashboard
  DASHBOARD_VIEW: "dashboard.view",

  // Staff - Completed
  STAFF_VIEW: "staff.view",
  STAFF_CREATE: "staff.create",
  STAFF_STATUS_MANAGE: "staff.status.manage",
  STAFF_PERMISSIONS_VIEW: "staff.permissions.view",
  STAFF_PERMISSIONS_MANAGE: "staff.permissions.manage",
  STAFF_REMOVE: "staff.remove",
  STAFF_PASSWORD_RESET: "staff.password.reset",

  // Products - Completed
  PRODUCTS_VIEW: "products.view",
  PRODUCTS_CREATE: "products.create",
  PRODUCTS_UPDATE: "products.update",
  PRODUCTS_STATUS_UPDATE: "product.status.update",

  // Product Categories - Completed
  PRODUCTS_CATEGORIES_VIEW: "products.categories.view",
  PRODUCTS_CATEGORIES_ADD: "products.categories.add",
  PRODUCTS_CATEGORIES_UPDATE: "products.categories.update",
  PRODUCTS_CATEGORIES_UPDATE_STATUS: "products.categories.update.status",

  // Product Brands - Completed
  PRODUCTS_BRANDS_VIEW: "products.brands.view",
  PRODUCTS_BRANDS_ADD: "products.brands.add",
  PRODUCTS_BRANDS_UPDATE: "products.brands.update",
  PRODUCTS_BRANDS_UPDATE_STATUS: "products.brands.update.status",

  // Inventory - Completed
  INVENTORY_VIEW: "inventory.view",

    // Inventory Locations - Done
    INVENTORY_LOCATIONS_VIEW: "inventory.locations.view",
    INVENTORY_LOCATIONS_STATUS: "inventory.locations.status",
    INVENTORY_LOCATIONS_CREATE: "inventory.locations.create",
    INVENTORY_LOCATIONS_PURCHASE_HISTORY_VIEW: "inventory.locations.view.purchase.history",
    INVENTORY_LOCATIONS_UPDATE: "inventory.locations.update",
    INVENTORY_LOCATIONS_MAKE_DEFAULT_SHOP: "inventory.locations.make.default.shop",

    // Open Stock - Completed
    INVENTORY_OPENING_VIEW: "inventory.opening.view",
    INVENTORY_OPENING_MANAGE: "inventory.opening.manage",

    // Stock Receipts - Completed
    INVENTORY_RECEIPTS_VIEW: "inventory.receipts.view",
    INVENTORY_RECEIPTS_ADD: "inventory.receipts.add",

    // Stock Issues - Completed
    INVENTORY_ISSUE_VIEW: "inventory.issue.view",
    INVENTORY_ISSUE_MANAGE: "inventory.issue.manage",

    // Stock Adjustments - Completed
    INVENTORY_ADJUSTMENTS_VIEW: "inventory.adjustments.view",
    INVENTORY_ADJUSTMENTS_MANAGE: "inventory.adjustments.manage",
    INVENTORY_ADJUSTMENTS_POST: "inventory.adjustments.post",
    INVENTORY_ADJUSTMENTS_CANCEL: "inventory.adjustments.cancel",

    // Stock Transfer - Completed
    INVENTORY_TRANSFERS_VIEW: "inventory.transfers.view",
    INVENTORY_TRANSFERS_CREATE: "inventory.transfers.create",
    INVENTORY_TRANSFERS_ADD_PRODUCT: "inventory.transfers.add_product",
    INVENTORY_TRANSFERS_SHIP: "inventory.transfers.ship",
    INVENTORY_TRANSFERS_CANCEL: "inventory.transfers.cancel",
    INVENTORY_TRANSFERS_RECEIVE: "inventory.transfers.receive",
    INVENTORY_TRANSFERS_ITEMS_UPDATE: "inventory.transfers.products.update",
    INVENTORY_TRANSFERS_ITEMS_DELETE: "inventory.transfers.products.delete",

    // Inventory Reports - Completed
    INVENTORY_REPORTS_VIEW: "inventory.reports.view",

  // Reports - Completed
  REPORTS_VIEW: "reports.view",

  // Staff Profile
  STAFF_PROFILE_UPDATE: "staff.profile.update",

  // System Invoices - Completed
  SYSTEM_INVOICES_VIEW: "system.invoices.view",
} as const;