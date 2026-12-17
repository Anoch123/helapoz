import type { useCurrentUser } from "@/hooks/use-current-user";
import {
  useStockAdjustmentDetail,
  useStockAdjustmentOptions,
} from "@/hooks/use-stock-adjustments";
import { useSystemInvoiceDetails } from "@/hooks/use-system-invoice-details";
import type { LucideIcon } from "lucide-react";
import type { AlertCircle } from "lucide-react";

// =====================================================
// GENERAL
// =====================================================

export type Tone = "success" | "info" | "warning" | "danger" | "neutral";

export type TabKey = "overview" | "subscription" | "permissions";

export type ViewMode = "grid" | "list";

export type MenuAction = {
  label: string;
  icon: LucideIcon;
  href?: string;
  onSelect?: () => void;
};

export interface ProductListData {
  products: CatalogueProducts[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ProductResponseData {
  product: CatalogueProducts;
}

export interface UseProductsOptions {
  search?: string;
  status?: CatalogueProductsStatus | "ALL";
  category_id?: string | null;
  brand_id?: string | null;
  page?: number;
  pageSize?: number;
}

// =====================================================
// ACCESS SCREENS
// =====================================================

export type SubscriptionAccessScreenProps = {
  code: string;
};

export type ShopAccessScreenProps = {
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

export type AccessMessage = {
  title: string;
  description: string;
  action: string;
  icon: typeof AlertCircle;
};

// =====================================================
// PASSWORD RESET
// =====================================================

export type PasswordResetFormProps = {
  onSubmit: (password: string) => Promise<unknown> | unknown;
  onCancel: () => void;
  onSuccess: () => void;
  isSubmitting?: boolean;
  targetName?: string;
  minLength?: number;
  title?: string;
  submitLabel?: string;
};

// =====================================================
// SHOP USERS
// =====================================================

export type ShopUserRecord = {
  membershipId: string;
  userId: string;
  displayName: string;
  email: string;
  phone: string | null;
  status: string;
  role: string;
  createdAt: string;
  updatedAt: string;
  isPaidUser: boolean;
  seatId: string | null;
  seatAmount: number | null;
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

export type ShopUserDetails = ShopUserRecord;

export type ShopUser = {
  membershipId: string;
  userId: string;
  displayName: string;
  email: string;
  phone: string | null;
  status: string;
  isPaidUser: boolean;
  seatId: string | null;
  seatAmount: number | null;
  createdAt: string;
};

export type RemoveShopUserResult = {
  membershipId: string;
  userId: string;
  displayName: string;
  seatId: string | null;
  seatAmount: number | null;
  seatReleased: boolean;
};

// =====================================================
// CATEGORIES
// =====================================================

export type CatalogueStatus = "ACTIVE" | "ARCHIVED";

export type CatalogueCategoryStatus = CatalogueStatus;

export type CatalogueCategory = {
  id: string;
  shop_id: string;
  parent_id: string | null;
  name: string;
  description: string | null;
  image_path: string | null;
  status: CatalogueStatus;
  created_at: string;
  updated_at: string;
};

export interface CatalogueCategoryWithChildren extends CatalogueCategory {
  children: CatalogueCategoryWithChildren[];
}

export interface ApiResponse<T> {
  success?: boolean;
  data?: T;
  message?: string;
  code?: string;
  error?: {
    code?: string;
    message?: string;
  };
}

export interface CreateCatalogueCategoryInput {
  name: string;
  description?: string | null;
  parent_id?: string | null;
  image_path?: string | null;
}

export type CatalogueCategoryInput = {
  name: string;
  description?: string | null;
  parentId?: string | null;
  imagePath?: string | null;
};

export type CatalogueCategoryUpdateInput = Partial<CatalogueCategoryInput>;

export interface UpdateCatalogueCategoryInput {
  name?: string;
  description?: string | null;
  parent_id?: string | null;
  image_path?: string | null;
}

export interface CatalogueCategoryListParams {
  search?: string;
  status?: CatalogueCategoryStatus | "ALL";
  parent_id?: string | null;
  page?: number;
  pageSize?: number;
}

export type CatalogueCategoryFilters = {
  search?: string;
  status?: CatalogueStatus | "ALL";
  parentId?: string | null;
};

export type UpdateCatalogueCategoryStatusInput = {
  status: CatalogueCategoryStatus;
};

export interface CatalogueCategoryListResponse {
  categories: CatalogueCategory[];
  total: number;
}

export interface CatalogueCategoryResponse {
  category: CatalogueCategory;
}

export type CategoryStatusFilter = CatalogueCategoryStatus | "ALL";

export type CategoryForm = {
  name: string;
  description: string;
  parent_id: string | null;
};

export type CategoryRowHandlers = {
  processingId: string | null;
  onEdit: (category: CatalogueCategory) => void;
  onToggleStatus: (category: CatalogueCategory) => void;
};

export type CategoryViewProps = CategoryRowHandlers & {
  categories: CatalogueCategory[];
  getParentLabel: (category: CatalogueCategory) => string;
};

export type CategoryFormMutations = {
  createCategory: (
    input: CreateCatalogueCategoryInput,
  ) => Promise<CatalogueCategory>;

  updateCategory: (
    id: string,
    input: UpdateCatalogueCategoryInput,
  ) => Promise<CatalogueCategory>;
};

export type CategoryStatusMutations = {
  updateCategoryStatus: (
    id: string,
    input: UpdateCatalogueCategoryStatusInput,
  ) => Promise<CatalogueCategory>;
};

// =====================================================
// BRANDS
// =====================================================

export type CatalogueBrandStatus = "ACTIVE" | "ARCHIVED";

export interface CatalogueBrand {
  id: string;
  shop_id: string;
  name: string;
  description: string | null;
  status: CatalogueBrandStatus;
  created_at: string;
  updated_at: string;
}

export interface CreateCatalogueBrandInput {
  name: string;
  description?: string | null;
}

export interface UpdateCatalogueBrandInput {
  name?: string;
  description?: string | null;
}

export interface CatalogueBrandListParams {
  search?: string;
  status?: CatalogueBrandStatus | "ALL";
  page?: number;
  pageSize?: number;
}

export interface UpdateCatalogueBrandStatusInput {
  status: CatalogueBrandStatus;
}

export interface CatalogueBrandListResponse {
  brands: CatalogueBrand[];
  total: number;
}

export interface BrandRowHandlers {
  processingId: string | null;
  onEdit: (brand: CatalogueBrand) => void;
  onToggleStatus: (brand: CatalogueBrand) => void;
}

export interface BrandViewProps extends BrandRowHandlers {
  brands: CatalogueBrand[];
}

export type BrandStatusFilter = CatalogueBrandStatus | "ALL";

export type BrandForm = {
  name: string;
  description: string;
};

export type BrandFormMutations = {
  createBrand: (input: CreateCatalogueBrandInput) => Promise<CatalogueBrand>;

  updateBrand: (
    id: string,
    input: UpdateCatalogueBrandInput,
  ) => Promise<CatalogueBrand>;
};

export type BrandStatusMutations = {
  updateBrandStatus: (
    id: string,
    input: UpdateCatalogueBrandStatusInput,
  ) => Promise<CatalogueBrand>;
};

// =====================================================
// CURRENT USER & SHOP
// =====================================================

export type ShopRole = "SHOP_ADMIN" | "SHOP_USER";

export type ShopMembershipStatus = "ACTIVE" | "SUSPENDED";

export type ShopStatus =
  | "PROVISIONING"
  | "ACTIVE"
  | "PAST_DUE"
  | "SUSPENDED"
  | "PENDING_PAYMENT"
  | "CANCELLED"
  | "ARCHIVED";

export type ShopBusinessType =
  | "RETAIL"
  | "RESTAURANT"
  | "HARDWARE"
  | "CLOTHING"
  | "PHARMACY"
  | "ELECTRONICS"
  | "OTHER";

export type SubscriptionStatus =
  | "PENDING_PAYMENT"
  | "ACTIVE"
  | "PAST_DUE"
  | "SUSPENDED"
  | "CANCELLED";

export type SystemInvoiceStatus =
  | "DRAFT"
  | "PENDING"
  | "PARTIALLY_PAID"
  | "PAID"
  | "OVERDUE"
  | "VOID";

export const SYSTEM_INVOICE_STATUSES: SystemInvoiceStatus[] = [
  "DRAFT",
  "PENDING",
  "PARTIALLY_PAID",
  "PAID",
  "OVERDUE",
  "VOID",
];

export const SYSTEM_INVOICE_TYPES: SystemInvoiceType[] = [
  "SUBSCRIPTION",
  "ADDITIONAL_USERS",
  "ADJUSTMENT",
  "ADD_ON_PURCHASE",
];

export type SystemInvoiceType =
  | "SUBSCRIPTION"
  | "ADDITIONAL_USERS"
  | "ADJUSTMENT"
  | "ADD_ON_PURCHASE";

export interface SystemInvoices {
  id: string;
  invoice_number: string;
  shop_id: string;
  subscription_id: string | null;
  invoice_type: SystemInvoiceType;
  status: SystemInvoiceStatus;
  billing_period_start: string | null;
  billing_period_end: string | null;
  subtotal: number;
  discount: number;
  total: number;
  currency: string;
  issued_at: string | null;
  due_at: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SystemInvoiceFilters {
  search: string;
  status: SystemInvoiceStatus | "ALL";
  type: SystemInvoiceType | "ALL";
  dateFrom: string;
  dateTo: string;
}

export interface SystemInvoiceListData {
  invoices: SystemInvoice[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface UseSystemInvoicesOptions {
  initialPage?: number;
  pageSize?: number;
  initialFilters?: Partial<SystemInvoiceFilters>;
}

export type SubscriptionAccessType = "ACTIVE" | "GRACE_PERIOD";

export type ShopPermissionDetails = {
  permissionKey: string;
  name: string;
  description: string | null;
  category: string;
};

export type InventoryLocation = {
  id: string;
  locationCode: string;
  name: string;
  description: string | null;
  locationType: "WAREHOUSE" | "STORE" | "BRANCH" | "OTHER";
  status: "ACTIVE";
  isDefault: boolean;
  allowNegativeStock: boolean;
};

export type CurrentUser = {
  id: string;
  email: string;
  displayName: string;
  phone: string | null;

  role: ShopRole;
  membershipId: string;
  membershipStatus: ShopMembershipStatus;
  membershipCreatedAt: string;
  membershipUpdatedAt: string;
  activeInventoryLocation: InventoryLocation | null;

  isShopAdmin: boolean;
  isShopUser: boolean;

  shop: {
    id: string;
    shopCode: string;
    name: string;
    legalName: string | null;
    businessRegistrationNo: string | null;
    contactEmail: string | null;
    contactPhone: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    district: string | null;
    province: string | null;
    postalCode: string | null;
    country: string;
    status: ShopStatus;
    businessType: ShopBusinessType;
    createdAt: string;
    updatedAt: string;
  };

  permissions: string[];
  permissionDetails: ShopPermissionDetails[];

  subscription: {
    id: string;
    status: SubscriptionStatus;
    accessType: SubscriptionAccessType;
    currentPeriodStart: string | null;
    currentPeriodEnd: string | null;
    nextBillingDate: string | null;
    gracePeriodDays: number;
    cancelledAt: string | null;
    suspendedAt: string | null;
    createdAt: string;
    updatedAt: string;

    plan: {
      id: string;
      code: string;
      name: string;
      description: string | null;
      monthlyPrice: number;
      additionalUserPrice: number;
      includedAdminUsers: number;
      includedShopUsers: number;
      currency: string;
    };
  };
};

// =====================================================
// NAVIGATION
// =====================================================

export type NavigationItem = {
  title: string;
  href: string;
  icon: LucideIcon;
};

export type NavigationGroup = {
  title: string;
  key: string;
  collapsible: boolean;
  icon?: LucideIcon;
  items: NavigationItem[];
};

// =====================================================
// SUBSCRIPTION UI
// =====================================================

export type Subscription = ReturnType<typeof useCurrentUser>["subscription"];

export type SubTone = "ok" | "warn" | "danger" | "neutral";

export type Panel = "notifications" | "subscription" | "user" | null;

export type SubState = {
  tone: SubTone;
  label: string;
  message: string;
  daysLeft: number | null;
  progress: number;
};

// =====================================================
// PRODUCTS
// =====================================================

export type CatalogueProductsStatus = "ACTIVE" | "ARCHIVED";

export type ProductDiscountType = "PERCENTAGE" | "FIXED";

export interface CatalogueProducts {
  id: string;
  shop_id: string;

  category_id: string | null;
  brand_id: string | null;

  name: string;
  description: string | null;

  product_code: string | null;
  sku: string | null;
  barcode: string | null;
  manufacturer: string | null;
  model: string | null;

  purchase_price: number | null;
  selling_price: number | null;
  wholesale_price: number | null;

  discount_type: ProductDiscountType | null;
  discount_value: number | null;

  tax_rate: number | null;
  tax_inclusive: boolean;

  specifications: Record<string, string>;
  weight: number | null;

  dimensions: {
    length?: number;
    width?: number;
    height?: number;
  };

  warranty_period: number | null;
  expiry_date: string | null;
  notes: string | null;

  variants?: CatalogueProductVariant[];

  status: CatalogueProductsStatus;
  created_at: string;
  updated_at: string;
}

export interface CatalogueItemImage {
  id: string;
  shop_id: string;
  item_id: string;
  storage_path: string;
  alt_text: string | null;
  is_primary: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface CreateCatalogueProductsInput {
  name: string;
  description?: string | null;

  category_id?: string | null;
  brand_id?: string | null;

  product_code?: string | null;
  sku?: string | null;
  barcode?: string | null;
  manufacturer?: string | null;
  model?: string | null;

  purchase_price?: number | null;
  selling_price?: number | null;
  wholesale_price?: number | null;

  discount_type?: ProductDiscountType | null;
  discount_value?: number | null;

  tax_rate?: number | null;
  tax_inclusive?: boolean;

  specifications?: Record<string, string>;
  weight?: number | null;

  dimensions?: {
    length?: number;
    width?: number;
    height?: number;
  };

  warranty_period?: number | null;
  expiry_date?: string | null;
  notes?: string | null;

  variants: CatalogueProductVariantInput[];
}

export type UpdateCatalogueProductsInput =
  Partial<CreateCatalogueProductsInput>;

export interface CatalogueProductsListParams {
  search?: string;
  status?: CatalogueProductsStatus | "ALL";
  category_id?: string;
  brand_id?: string;
  page?: number;
  pageSize?: number;
}

export interface CatalogueProductsListResponse {
  products: CatalogueProducts[];
  total: number;
}

export interface CatalogueProductsResponse {
  products: CatalogueProducts;
}

export interface UpdateCatalogueProductsStatusInput {
  status: CatalogueProductsStatus;
}

export type ProductForm = {
  name: string;
  description: string;
  category_id: string;
  brand_id: string;

  product_code: string;
  sku: string;
  barcode: string;
  manufacturer: string;
  model: string;

  purchase_price: string;
  selling_price: string;
  wholesale_price: string;

  discount_type: ProductDiscountType | "";
  discount_value: string;

  tax_rate: string;
  tax_inclusive: boolean;

  specifications: string;
  weight: string;

  length: string;
  width: string;
  height: string;

  warranty_period: string;
  expiry_date: string;
  notes: string;
};

export type ProductRowHandlers = {
  processingId: string | null;
  onEdit: (product: CatalogueProducts) => void;
  onToggleStatus: (product: CatalogueProducts) => void;
};

export type ProductViewProps = ProductRowHandlers & {
  products: CatalogueProducts[];
};

export type ProductStatusFilter = CatalogueProductsStatus | "ALL";

export type ProductStatusMutations = {
  updateProductStatus: (
    id: string,
    input: UpdateCatalogueProductsStatusInput,
  ) => Promise<CatalogueProducts>;
};

export interface CatalogueMeasurementUnit {
  id: string;
  shop_id: string | null;
  code: string;
  name: string;
  symbol: string;
  dimension: string;
  is_active: boolean;
}

export interface CatalogueVariantUnitInput {
  unit_id: string;
  conversion_factor: number;
  is_sellable: boolean;
  is_purchasable: boolean;
}

export interface CatalogueVariantAttributeInput {
  attribute_name: string;
  attribute_value: string;
}

export interface CatalogueProductVariantInput {
  id?: string;
  variant_name: string;
  sku?: string | null;
  barcode?: string | null;
  cost_price?: number | null;
  unit_id: string;
  attributes: CatalogueVariantAttributeInput[];
  additional_units: CatalogueVariantUnitInput[];
}

export interface CatalogueProductVariant {
  id: string;
  shop_id: string;
  item_id: string;
  unit_id: string;
  variant_name: string;
  sku: string | null;
  barcode: string | null;
  cost_price: number | null;
  is_default: boolean;
  status: CatalogueProductsStatus;
  attributes: CatalogueVariantAttributeInput[];
  units: Array<{
    id: string;
    unit_id: string;
    unit: CatalogueMeasurementUnit;
    conversion_factor: number;
    is_base: boolean;
    is_sellable: boolean;
    is_purchasable: boolean;
  }>;
}

export interface CatalogueProductConfiguration {
  variants: CatalogueProductVariantInput[];
}

export type StockAdjustmentStatus = "DRAFT" | "POSTED" | "CANCELLED";

export type StockAdjustmentLocation = {
  id: string;
  name: string;
  location_code: string;
};

export type StockAdjustmentUnit = {
  id: string;
  name: string;
  symbol: string;
};

export type StockAdjustmentVariant = {
  id: string;
  itemId: string;
  itemName: string;
  variantName: string;
  sku: string | null;
  baseUnit: StockAdjustmentUnit | null;
  canAdjust: boolean;
  unavailableReason: string | null;
};

export type StockAdjustmentOptions = {
  location: StockAdjustmentLocation;
  variants: StockAdjustmentVariant[];
};

export type CreateStockAdjustmentInput = {
  reason: string;
  notes?: string | null;
};

export type AddStockAdjustmentItemInput = {
  variantId: string;
  quantityDelta: string | number;
  notes?: string | null;
};

export type UpdateStockAdjustmentItemInput = {
  quantityDelta: string | number;
  notes?: string | null;
};

export type StockAdjustmentListItem = {
  id: string;
  shop_id: string;
  location_id: string;
  adjustment_number: string;
  reason: string;
  notes: string | null;
  status: StockAdjustmentStatus;
  created_by: string | null;
  posted_by: string | null;
  posted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type StockAdjustmentDetail = {
  id: string;
  shop_id: string;
  location_id: string;
  adjustment_number: string;
  reason: string;
  notes: string | null;
  status: StockAdjustmentStatus;
  created_by: string | null;
  posted_by: string | null;
  posted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type StockAdjustmentDetailItem = {
  id: string;
  variant_id: string;
  quantity_delta: number;
  notes: string | null;
  created_at: string;
  variant: {
    id: string;
    item_id: string;
    variant_name: string;
    sku: string | null;
    unit_id: string;
    itemName: string;
  } | null;
};

export type StockAdjustmentListFilters = {
  status?: StockAdjustmentStatus;
  locationId?: string;
  search?: string;
  limit?: number;
  offset?: number;
};

export type StockAdjustmentListResponse = {
  adjustments: StockAdjustmentListItem[];
  total: number;
  limit: number;
  offset: number;
};

export type StockAdjustmentDetailResponse = {
  adjustment: StockAdjustmentDetail;
  items: StockAdjustmentDetailItem[];
};

export type CreateStockAdjustmentResponse = {
  adjustment: unknown;
  location: StockAdjustmentLocation;
};

export type AdjustmentHook = ReturnType<typeof useStockAdjustmentDetail>;
export type OptionsHook = ReturnType<typeof useStockAdjustmentOptions>;

export type AdjustmentItem = AdjustmentHook["items"][number];

export type Direction = "increase" | "decrease";
export type Variant = OptionsHook["variants"][number];

export type ManagedInventoryLocation = {
  id: string;
  locationCode: string;
  name: string;
  description: string | null;
  locationType: "STORE" | "WAREHOUSE" | "BRANCH" | "OTHER";
  status: "ACTIVE" | "ARCHIVED";
  isDefault: boolean;
  allowNegativeStock: boolean;
  createdAt: string;
  updatedAt: string;
};

export type InventoryLocationPurchase = {
  id: string;
  locationId: string | null;
  invoiceId: string | null;
  locationCode: string;
  name: string;
  description: string | null;
  locationType: "STORE" | "WAREHOUSE" | "BRANCH" | "OTHER";
  allowNegativeStock: boolean;
  oneTimePrice: number | string;
  monthlyPrice: number | string;
  currency: string;
  status: string;
  purchasedAt: string | null;
  activatedAt: string | null;
  archivedAt: string | null;
  createdAt: string;
  invoice: {
    id: string;
    invoice_number: string;
    status: string;
    total: number | string;
    currency: string;
  } | null;
};

export type CreateInventoryLocationInput = {
  locationCode: string;
  name: string;
  description?: string | null;
  locationType?: "STORE" | "WAREHOUSE" | "BRANCH" | "OTHER";
  allowNegativeStock?: boolean;
};

export type UpdateInventoryLocationInput = {
  name: string;
  description?: string | null;
  locationType: "STORE" | "WAREHOUSE" | "BRANCH" | "OTHER";
  allowNegativeStock: boolean;
};

export type ManagementData = {
  locations: ManagedInventoryLocation[];
  purchases: InventoryLocationPurchase[];
};

export type LocationSubmitResult = {
  success: boolean;
  purchase?: Record<string, unknown>;
};

export type LocationType = "STORE" | "WAREHOUSE" | "BRANCH" | "OTHER";

export type StockIssueUnit = {
  id: string;
  name: string;
  symbol: string;
  conversionFactor: string;
  isBase: boolean;
};

export type StockIssueVariant = {
  id: string;
  itemId: string;
  itemName: string;
  variantName: string;
  sku: string | null;
  baseUnitId: string;
  units: StockIssueUnit[];
  canIssue: boolean;
  issueUnavailableReason: string | null;
};

export type StockIssueLocation = {
  id: string;
  name: string;
  location_code: string;
};

export type StockIssueOptions = {
  location: StockIssueLocation;
  variants: StockIssueVariant[];
};

export type CreateStockIssueInput = {
  variantId: string;
  unitId: string;
  quantity: string;
  referenceType?: string | null;
  referenceId?: string | null;
  notes?: string | null;
};

export type OpeningStockUnit = {
  id: string;
  name: string;
  symbol: string;
  conversionFactor: string;
  isBase: boolean;
};

export type OpeningStockVariant = {
  id: string;
  itemId: string;
  itemName: string;
  variantName: string;
  sku: string | null;
  baseUnitId: string;
  units: OpeningStockUnit[];
  hasBaseUnit: boolean;
  canSetOpeningStock: boolean;
  openingStockUnavailableReason: string | null;
};

export type OpeningStockLocation = {
  id: string;
  name: string;
  location_code: string;
};

export type OpeningStockOptions = {
  location: OpeningStockLocation;
  variants: OpeningStockVariant[];
};

export type CreateOpeningStockInput = {
  variantId: string;
  unitId: string;
  quantity: string;
  notes?: string;
};

export type LoadOptionsConfig = {
  silent?: boolean;
};

export type StockReceiptUnit = {
  id: string;
  name: string;
  symbol: string;
  conversionFactor: string;
  isBase: boolean;
};

export type StockReceiptVariant = {
  id: string;
  itemId: string;
  itemName: string;
  variantName: string;
  sku: string | null;
  baseUnitId: string;
  units: StockReceiptUnit[];
  canReceive: boolean;
  receiptUnavailableReason: string | null;
  currentStock: string;
};

export type StockReceiptLocation = {
  id: string;
  name: string;
  location_code: string;
};

export type StockReceiptOptions = {
  location: StockReceiptLocation;
  variants: StockReceiptVariant[];
};

export type CreateStockReceiptInput = {
  variantId: string;
  unitId: string;
  quantity: string;
  referenceType?: string | null;
  referenceId?: string | null;
  notes?: string | null;
};

export type FetchOptionsConfig = {
  silent?: boolean;
};

export type ReportTab = "BALANCES" | "MOVEMENTS";

export const MOVEMENT_LABELS: Record<InventoryMovementType, string> = {
  OPENING: "Opening Stock",
  RECEIPT: "Stock Receipt",
  ISSUE: "Stock Issue",
  SALE: "Sale",
  RETURN_IN: "Return In",
  RETURN_OUT: "Return Out",
  ADJUSTMENT_IN: "Adjustment In",
  ADJUSTMENT_OUT: "Adjustment Out",
  TRANSFER_IN: "Transfer In",
  TRANSFER_OUT: "Transfer Out",
};

export const INCOMING_TYPES: InventoryMovementType[] = [
  "OPENING",
  "RECEIPT",
  "RETURN_IN",
  "ADJUSTMENT_IN",
  "TRANSFER_IN",
];

export const STATUS_LABELS: Record<StockTransferStatus, string> = {
  DRAFT: "Draft",
  IN_TRANSIT: "In Transit",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const STATUS_OPTIONS = Object.keys(
  STATUS_LABELS,
) as StockTransferStatus[];

export const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

export type StockTransferStatus =
  | "DRAFT"
  | "IN_TRANSIT"
  | "COMPLETED"
  | "CANCELLED";

export type StockTransferLocation = {
  id: string;
  name: string;
  location_code: string | null;
  is_default?: boolean;
};

export type StockTransferUnit = {
  id: string;
  name: string;
  symbol: string;
};

export type StockTransferVariant = {
  id: string;
  itemId: string;
  itemName: string;
  variantName: string;
  sku: string | null;
  baseUnit: StockTransferUnit | null;
  canTransfer: boolean;
  unavailableReason: string | null;
};

export type StockTransferOptions = {
  locations: StockTransferLocation[];
  variants: StockTransferVariant[];
};

export type CreateStockTransferInput = {
  sourceLocationId?: string;
  destinationLocationId: string;
  notes?: string | null;
};

export type AddStockTransferItemInput = {
  variantId: string;
  quantity: string | number;
};

export type UpdateStockTransferItemInput = {
  quantity: string | number;
};

export type StockTransfer = {
  id: string;
  shop_id: string;
  transfer_number: string;
  source_location_id: string;
  destination_location_id: string;
  status: StockTransferStatus;
  notes: string | null;
  created_by: string | null;
  shipped_by: string | null;
  received_by: string | null;
  shipped_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  sourceLocation?: StockTransferLocation | null;
  destinationLocation?: StockTransferLocation | null;
};

export type StockTransferListItem = StockTransfer;

export type StockTransferListResponse = {
  transfers: StockTransferListItem[];
  total: number;
  limit: number;
  offset: number;
};

export type StockTransferDetailItem = {
  id: string;
  variant_id: string;
  quantity: number | string;
  created_at: string;
  variant: {
    id: string;
    item_id: string;
    variant_name: string;
    sku: string | null;
    unit_id: string;
    itemName: string;
    baseUnit: StockTransferUnit | null;
  } | null;
};

export type StockTransferDetailResponse = {
  transfer: StockTransfer;
  items: StockTransferDetailItem[];
};

export type StockTransferFilters = {
  locationId?: string;
  status?: StockTransferStatus;
  sourceLocationId?: string;
  destinationLocationId?: string;
  search?: string;
  limit?: number;
  offset?: number;
};

export type MutationResult<T = unknown> = {
  success: boolean;
  data?: T;
  error?: string;
};

export type ActionInput = {
  path: string;
  method: "POST" | "PATCH" | "DELETE";
  body?: unknown;
};

export interface SystemInvoiceDetailsManagementProps {
  invoiceId: string;
  /** Shown at the top of the printed invoice. Optional. */
  companyName?: string;
}

export type SystemInvoice = NonNullable<
  ReturnType<typeof useSystemInvoiceDetails>["invoice"]
>;

export interface SystemInvoiceListParams {
  search?: string;
  status?: SystemInvoiceStatus | "ALL";
  type?: SystemInvoiceType | "ALL";
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}

export interface SystemInvoiceListItem {
  id: string;
  invoice_number: string;
  shop_id: string;
  subscription_id: string | null;
  invoice_type: SystemInvoiceType;
  status: SystemInvoiceStatus;
  billing_period_start: string | null;
  billing_period_end: string | null;
  subtotal: number;
  discount: number;
  total: number;
  currency: string;
  issued_at: string | null;
  due_at: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SystemInvoiceItem {
  id: string;
  invoice_id: string;
  item_type: string;
  description: string;
  quantity: number;
  unit_price: number;
  line_total: number | null;
  created_at: string;
}

export interface SystemInvoicePayment {
  id: string;
  invoice_id: string;
  shop_id: string;
  amount: number;
  payment_method: "BANK_TRANSFER" | "CASH" | "OTHER";
  status: "PENDING" | "CONFIRMED" | "REJECTED" | "REFUNDED";
  transaction_reference: string | null;
  payment_date: string | null;
  notes: string | null;
  confirmed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface InvoiceDetailItem {
  id: string;
  invoice_id: string;
  item_type: string;
  description: string;
  quantity: number;
  unit_price: number;
  line_total: number | null;
  created_at: string;
}

export interface InvoiceDetailPayment {
  id: string;
  invoice_id: string;
  shop_id: string;
  amount: number;
  payment_method: "BANK_TRANSFER" | "CASH" | "OTHER";
  status: "PENDING" | "CONFIRMED" | "REJECTED" | "REFUNDED";
  transaction_reference: string | null;
  payment_date: string | null;
  notes: string | null;
  confirmed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface InvoiceDetails {
  id: string;
  invoice_number: string;
  shop_id: string;
  subscription_id: string | null;
  invoice_type:
    | "SUBSCRIPTION"
    | "ADDITIONAL_USERS"
    | "ADJUSTMENT"
    | "ADD_ON_PURCHASE";
  status:
    | "DRAFT"
    | "PENDING"
    | "PARTIALLY_PAID"
    | "PAID"
    | "OVERDUE"
    | "VOID";
  billing_period_start: string | null;
  billing_period_end: string | null;
  subtotal: number;
  discount: number;
  total: number;
  currency: string;
  issued_at: string | null;
  due_at: string | null;
  paid_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  items: InvoiceDetailItem[];
  payments: InvoiceDetailPayment[];
}

export interface BrandListData {
  brands: CatalogueBrand[];
  total: number;
}

export interface BrandResponseData {
  brand: CatalogueBrand;
}

export interface UseCatalogueBrandsOptions {
  search?: string;
  status?: CatalogueBrandStatus | "ALL";
}

export interface CategoryListData {
  categories: CatalogueCategory[];
  total: number;
}

export interface CategoryResponseData {
  category: CatalogueCategory;
}

export interface UseCatalogueCategoriesOptions {
  search?: string;
  status?: CatalogueCategoryStatus | "ALL";
  parentId?: string | null;
}

export type ConfirmState = {
  kind: "archive" | "default";
  location: ManagedInventoryLocation;
} | null;

export type LocationFormInput =
  | CreateInventoryLocationInput
  | UpdateInventoryLocationInput;

export interface InventoryLocationListData {
  locations: InventoryLocation[];
}

export interface InventoryLocationResponseData {
  location: InventoryLocation;
}

export type InventoryMovementType =
  | "OPENING"
  | "RECEIPT"
  | "ISSUE"
  | "SALE"
  | "RETURN_IN"
  | "RETURN_OUT"
  | "ADJUSTMENT_IN"
  | "ADJUSTMENT_OUT"
  | "TRANSFER_IN"
  | "TRANSFER_OUT";

export type InventoryReportLocation = {
  id: string;
  location_code: string;
  name: string;
  location_type: string;
  status: "ACTIVE" | "ARCHIVED";
  is_default: boolean;
};

export type InventoryReportUnit = {
  id: string;
  name: string;
  symbol: string;
  code: string;
};

export type InventoryReportProduct = {
  id: string;
  name: string;
  item_type: string;
  status: string;
  track_inventory: boolean;
};

export type InventoryReportVariant = {
  id: string;
  item_id: string;
  unit_id: string;
  variant_name: string;
  sku: string | null;
  barcode: string | null;
  status: string;
};

export type StockBalanceRow = {
  id: string;
  location: InventoryReportLocation | null;
  product: InventoryReportProduct | null;
  variant: InventoryReportVariant | null;
  unit: InventoryReportUnit | null;
  quantityOnHand: number;
  quantityReserved: number;
  quantityAvailable: number;
  updatedAt: string;
};

export type StockMovementRow = {
  id: string;
  location: InventoryReportLocation | null;
  product: InventoryReportProduct | null;
  variant: InventoryReportVariant | null;
  unit: InventoryReportUnit | null;
  movementType: InventoryMovementType;
  quantityDelta: number;
  quantityBefore: number;
  quantityAfter: number;
  referenceType: string | null;
  referenceId: string | null;
  notes: string | null;
  createdBy: string | null;
  createdAt: string;
};

export type ReportOptions = {
  locations: InventoryReportLocation[];
  movementTypes: InventoryMovementType[];
};

export type Pagination = {
  total: number;
  limit: number;
  offset: number;
};

export type ReportFilters = {
  locationId: string;
  search: string;
  page: number;
};

export type MovementFilters = ReportFilters & {
  movementType: string;
  variantId: string;
  fromDate: string;
  toDate: string;
};

export type MeasurementUnitsResponse = {
  success: boolean;
  data?: CatalogueMeasurementUnit[];
  message?: string;
};

export type ProductFormErrors = Partial<Record<keyof ProductForm, string>>;

export interface ProductFormMutations {
  createProduct: (
    input: CreateCatalogueProductsInput,
  ) => Promise<CatalogueProducts>;

  updateProduct: (
    id: string,
    input: UpdateCatalogueProductsInput,
  ) => Promise<CatalogueProducts>;

  getProductById: (id: string) => Promise<CatalogueProducts>;

  measurementUnits: CatalogueMeasurementUnit[];
}

export type SessionStatus =
  | "IDLE"
  | "CHECKING"
  | "VALID"
  | "UNAUTHENTICATED"
  | "ACCESS_RESTRICTED"
  | "ERROR";

export type SessionResponse = {
  success: boolean;
  message?: string;
  code?: string;
};

export type VerificationResult = {
  status: Exclude<SessionStatus, "IDLE" | "CHECKING">;
  code: string | null;
  message: string | null;
};


export type ProductFormValues = ProductForm;

export type ProductVariantAttribute = {
  attribute_name: string;
  attribute_value: string;
};

export type ProductVariantUnit = {
  unit_id: string;
  conversion_factor: number;
  is_sellable: boolean;
  is_purchasable: boolean;
};

export type ProductVariantFormValue = {
  id?: string;
  variant_name: string;
  sku: string | null;
  barcode: string | null;
  cost_price: number | null;
  unit_id: string;
  attributes: ProductVariantAttribute[];
  additional_units: ProductVariantUnit[];
};

export type CatalogueOption = {
  id: string;
  name: string;
};