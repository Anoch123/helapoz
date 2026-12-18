
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireShopContext } from "./require-shop-context.service";

import type { InventoryLocation } from "@/lib/types/helper.type";
import { requireShopPermission } from "./require-shop-permission.service";
import { HELAPOZ_PERMISSIONS } from "@/lib/constants/helper-constants";

export class InventoryLocationError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = "InventoryLocationError";
  }
}

const LOCATION_SELECT = `
  id,
  location_code,
  name,
  description,
  location_type,
  status,
  is_default,
  allow_negative_stock
`;

function handleDatabaseError(error: {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
}): never {
  console.error("Inventory location database error:", {
    code: error.code,
    message: error.message,
    details: error.details,
    hint: error.hint,
  });

  throw new InventoryLocationError(
    "Unable to complete the inventory location operation.",
    500,
    "INVENTORY_LOCATION_DATABASE_ERROR",
  );
}

function mapInventoryLocation(
  location: Record<string, unknown>,
): InventoryLocation {
  return {
    id: location.id as string,
    locationCode: location.location_code as string,
    name: location.name as string,
    description: location.description as string | null,
    locationType: location.location_type as InventoryLocation["locationType"],
    status: location.status as InventoryLocation["status"],
    isDefault: location.is_default as boolean,
    allowNegativeStock: location.allow_negative_stock as boolean,
  };
}

// Get active inventory locations for the authenticated shop.
export async function getActiveInventoryLocations(): Promise<
  InventoryLocation[]
> {
  const context = await requireShopContext();
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("inventory_locations")
    .select(LOCATION_SELECT)
    .eq("shop_id", context.shopId)
    .eq("status", "ACTIVE")
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true });

  if (error) handleDatabaseError(error);

  return (data ?? []).map((location) =>
    mapInventoryLocation(location as unknown as Record<string, unknown>),
  );
}

// Change the active inventory location for the authenticated membership.
export async function setActiveInventoryLocation(
  locationId: string,
): Promise<InventoryLocation> {
  const context = await requireShopContext();

  if (
    typeof locationId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      locationId,
    )
  ) {
    throw new InventoryLocationError(
      "Invalid inventory location.",
      400,
      "INVALID_LOCATION_ID",
    );
  }

  const admin = createAdminClient();

  const { data: location, error: locationError } = await admin
    .from("inventory_locations")
    .select(LOCATION_SELECT)
    .eq("id", locationId)
    .eq("shop_id", context.shopId)
    .eq("status", "ACTIVE")
    .maybeSingle();

  if (locationError) handleDatabaseError(locationError);

  if (!location) {
    throw new InventoryLocationError(
      "Inventory location not found or unavailable.",
      404,
      "LOCATION_NOT_FOUND",
    );
  }

  const { data: membership, error: membershipError } = await admin
    .from("shop_memberships")
    .update({
      active_inventory_location_id: locationId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", context.membership.id)
    .eq("shop_id", context.shopId)
    .eq("user_id", context.userId)
    .eq("status", "ACTIVE")
    .select("id")
    .maybeSingle();

  if (membershipError) handleDatabaseError(membershipError);

  if (!membership) {
    throw new InventoryLocationError(
      "Unable to update your active inventory location.",
      404,
      "MEMBERSHIP_NOT_FOUND",
    );
  }

  return mapInventoryLocation(
    location as unknown as Record<string, unknown>,
  );
}



type InventoryLocationInput = {
  locationCode: string;
  name: string;
  description?: string | null;
  locationType?: "STORE" | "WAREHOUSE" | "BRANCH" | "OTHER";
  allowNegativeStock?: boolean;
};

function validateLocationId(locationId: string): void {
  if (
    typeof locationId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      locationId,
    )
  ) {
    throw new InventoryLocationError(
      "Invalid inventory location.",
      400,
      "INVALID_LOCATION_ID",
    );
  }
}

// Retrieve all inventory locations and their purchase information.
export async function getInventoryLocationManagementData() {
  const context = await requireShopContext();
  await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_LOCATIONS_VIEW);

  const admin = createAdminClient();

  const { data: locations, error: locationsError } = await admin
    .from("inventory_locations")
    .select(
      `
        id,
        location_code,
        name,
        description,
        location_type,
        status,
        is_default,
        allow_negative_stock,
        created_at,
        updated_at
      `,
    )
    .eq("shop_id", context.shopId)
    .order("created_at", { ascending: true });

  if (locationsError) handleDatabaseError(locationsError);

  const { data: purchases, error: purchasesError } = await admin
    .from("shop_inventory_location_purchases")
    .select(
      `
        id,
        location_id,
        invoice_id,
        location_code,
        name,
        description,
        location_type,
        allow_negative_stock,
        one_time_price,
        monthly_price,
        currency,
        status,
        purchased_at,
        activated_at,
        archived_at,
        created_at
      `,
    )
    .eq("shop_id", context.shopId)
    .order("created_at", { ascending: false });

  if (purchasesError) handleDatabaseError(purchasesError);

  const invoiceIds = [
    ...new Set(
      (purchases ?? [])
        .map((purchase) => purchase.invoice_id)
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  let invoices: Record<string, unknown>[] = [];

  if (invoiceIds.length > 0) {
    const { data, error } = await admin
      .from("invoices")
      .select("id, invoice_number, status, total, currency")
      .eq("shop_id", context.shopId)
      .in("id", invoiceIds);

    if (error) handleDatabaseError(error);

    invoices = (data ?? []) as Record<string, unknown>[];
  }

  const invoiceMap = new Map(
    invoices.map((invoice) => [invoice.id as string, invoice]),
  );

  return {
    locations: (locations ?? []).map((location) => ({
      id: location.id,
      locationCode: location.location_code,
      name: location.name,
      description: location.description,
      locationType: location.location_type,
      status: location.status,
      isDefault: location.is_default,
      allowNegativeStock: location.allow_negative_stock,
      createdAt: location.created_at,
      updatedAt: location.updated_at,
    })),
    purchases: (purchases ?? []).map((purchase) => ({
      id: purchase.id,
      locationId: purchase.location_id,
      invoiceId: purchase.invoice_id,
      locationCode: purchase.location_code,
      name: purchase.name,
      description: purchase.description,
      locationType: purchase.location_type,
      allowNegativeStock: purchase.allow_negative_stock,
      oneTimePrice: purchase.one_time_price,
      monthlyPrice: purchase.monthly_price,
      currency: purchase.currency,
      status: purchase.status,
      purchasedAt: purchase.purchased_at,
      activatedAt: purchase.activated_at,
      archivedAt: purchase.archived_at,
      createdAt: purchase.created_at,
      invoice: purchase.invoice_id
        ? invoiceMap.get(purchase.invoice_id) ?? null
        : null,
    })),
  };
}

// Request an additional inventory location through the existing purchase
// and invoice workflow. Pricing is always determined by the database.
export async function requestAdditionalInventoryLocation(
  input: InventoryLocationInput,
) {
  const context = await requireShopContext();
  await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_LOCATIONS_CREATE);

  const locationCode = input.locationCode?.trim().toUpperCase();
  const name = input.name?.trim();
  const description = input.description?.trim() || null;

  if (!locationCode || locationCode.length > 50) {
    throw new InventoryLocationError(
      "Enter a valid location code.",
      400,
      "INVALID_LOCATION_CODE",
    );
  }

  if (!name || name.length > 150) {
    throw new InventoryLocationError(
      "Enter a valid location name.",
      400,
      "INVALID_LOCATION_NAME",
    );
  }

  const allowedTypes = ["STORE", "WAREHOUSE", "BRANCH", "OTHER"];

  const locationType = input.locationType ?? "STORE";

  if (!allowedTypes.includes(locationType)) {
    throw new InventoryLocationError(
      "Invalid inventory location type.",
      400,
      "INVALID_LOCATION_TYPE",
    );
  }

  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "create_inventory_location_purchase",
    {
      p_shop_id: context.shopId,
      p_location_code: locationCode,
      p_name: name,
      p_description: description,
      p_location_type: locationType,
      p_allow_negative_stock: input.allowNegativeStock ?? false,
      p_created_by: context.userId,
    },
  );

  if (error) {
    console.error("Inventory location purchase error:", error);

    throw new InventoryLocationError(
      error.message || "Unable to request inventory location.",
      400,
      "INVENTORY_LOCATION_PURCHASE_FAILED",
    );
  }

  const purchase = Array.isArray(data) ? data[0] : data;

  if (!purchase) {
    throw new InventoryLocationError(
      "Inventory location purchase was not created.",
      500,
      "INVENTORY_LOCATION_PURCHASE_FAILED",
    );
  }

  return purchase;
}

// Archive an additional inventory location.
export async function archiveInventoryLocation(
  locationId: string,
) {
  validateLocationId(locationId);

  const context = await requireShopContext();
  await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_LOCATIONS_STATUS);

  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "archive_inventory_location",
    {
      p_shop_id: context.shopId,
      p_location_id: locationId,
    },
  );

  if (error) handleDatabaseError(error);

  return data;
}

// Reactivate an archived inventory location.
export async function reactivateInventoryLocation(
  locationId: string,
) {
  validateLocationId(locationId);

  const context = await requireShopContext();
  await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_LOCATIONS_STATUS);

  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "reactivate_inventory_location",
    {
      p_shop_id: context.shopId,
      p_location_id: locationId,
    },
  );

  if (error) handleDatabaseError(error);

  return data;
}

// Change the shop's default inventory location.
export async function setDefaultInventoryLocation(
  locationId: string,
) {
  validateLocationId(locationId);

  const context = await requireShopContext();
  await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_LOCATIONS_MAKE_DEFAULT_SHOP);

  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "set_shop_default_inventory_location",
    {
      p_shop_id: context.shopId,
      p_location_id: locationId,
    },
  );

  if (error) handleDatabaseError(error);

  return data;
}

export async function updateInventoryLocation(
  locationId: string,
  input: {
    name: string;
    description?: string | null;
    locationType: "STORE" | "WAREHOUSE" | "BRANCH" | "OTHER";
    allowNegativeStock: boolean;
  },
) {
  validateLocationId(locationId);

  const context = await requireShopContext();
  await requireShopPermission(HELAPOZ_PERMISSIONS.INVENTORY_LOCATIONS_UPDATE);

  const name = input.name.trim();

  if (!name || name.length > 150) {
    throw new InventoryLocationError(
      "Enter a valid inventory location name.",
      400,
      "INVALID_LOCATION_NAME",
    );
  }

  const allowedTypes = ["STORE", "WAREHOUSE", "BRANCH", "OTHER"];

  if (!allowedTypes.includes(input.locationType)) {
    throw new InventoryLocationError(
      "Invalid inventory location type.",
      400,
      "INVALID_LOCATION_TYPE",
    );
  }

  if (typeof input.allowNegativeStock !== "boolean") {
    throw new InventoryLocationError(
      "Invalid negative stock setting.",
      400,
      "INVALID_NEGATIVE_STOCK_SETTING",
    );
  }

  const description = input.description?.trim() || null;

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("inventory_locations")
    .update({
      name,
      description,
      location_type: input.locationType,
      allow_negative_stock: input.allowNegativeStock,
      updated_at: new Date().toISOString(),
    })
    .eq("id", locationId)
    .eq("shop_id", context.shopId)
    .eq("status", "ACTIVE")
    .select(LOCATION_SELECT)
    .maybeSingle();

  if (error) handleDatabaseError(error);

  if (!data) {
    throw new InventoryLocationError(
      "Active inventory location not found.",
      404,
      "LOCATION_NOT_FOUND",
    );
  }

  return mapInventoryLocation(
    data as unknown as Record<string, unknown>,
  );
}

