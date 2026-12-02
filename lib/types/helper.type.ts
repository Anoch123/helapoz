import { useCatalogueCategories } from "@/hooks/use-catalogue-categories";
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

export type ShopUserDetails = ShopUserRecord & {
  seatId: string | null;
  seatAmount: number | null;
  isPaidUser: boolean;
};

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

export type ViewMode = "grid" | "list";

export type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data?: T;
};

// Calatlogue types
export type CatalogueStatus = "ACTIVE" | "ARCHIVED";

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

export type CatalogueCategoryInput = {
  name: string;
  description?: string | null;
  parentId?: string | null;
  imagePath?: string | null;
};

export type CatalogueCategoryUpdateInput = Partial<CatalogueCategoryInput>;

export type CatalogueCategoryFilters = {
  search?: string;
  status?: CatalogueStatus | "ALL";
  parentId?: string | null;
};


export type CatalogueCategoryStatus = "ACTIVE" | "ARCHIVED";

export interface CatalogueCategoryWithChildren
  extends CatalogueCategory {
  children: CatalogueCategoryWithChildren[];
}

export interface CreateCatalogueCategoryInput {
  name: string;
  description?: string | null;
  parent_id?: string | null;
  image_path?: string | null;
}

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
}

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

// current user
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

export type SubscriptionAccessType = "ACTIVE" | "GRACE_PERIOD";

export type ShopPermissionDetails = {
  permissionKey: string;
  name: string;
  description: string | null;
  category: string;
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

export type MenuAction = {
  label: string;
  icon: LucideIcon;
  href?: string;
  onSelect?: () => void;
};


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
    input: CreateCatalogueCategoryInput
  ) => Promise<CatalogueCategory>;

  updateCategory: (
    id: string,
    input: UpdateCatalogueCategoryInput
  ) => Promise<CatalogueCategory>;
};

export type CategoryStatusMutations = {
  updateCategoryStatus: (
    id: string,
    input: UpdateCatalogueCategoryStatusInput
  ) => Promise<CatalogueCategory>;
};


// Catalogue Brands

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
  createBrand: (
    input: CreateCatalogueBrandInput
  ) => Promise<CatalogueBrand>;

  updateBrand: (
    id: string,
    input: UpdateCatalogueBrandInput
  ) => Promise<CatalogueBrand>;
};

export type BrandStatusMutations = {
  updateBrandStatus: (
    id: string,
    input: UpdateCatalogueBrandStatusInput
  ) => Promise<CatalogueBrand>;
};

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