
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { CreateShopUserInput } from "@/lib/validations/shop-user.validation";
import { CreateShopUserResult, RemoveShopUserResult, ShopSeatSummary, ShopUserDetails, ShopUserListResult } from "../types/helper.type";

export class ShopUserServiceError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = "ShopUserServiceError";
  }
}

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;

// --------------------------------------------------
// GET SHOP USERS
// --------------------------------------------------


export async function getShopUsers(
  shopId: string,
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
): Promise<ShopUserListResult> {
  const admin = createAdminClient();

  const safePage = Math.max(1, Math.floor(page));

  const safePageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, Math.floor(pageSize)),
  );

  const from = (safePage - 1) * safePageSize;
  const to = from + safePageSize - 1;

  // Retrieve memberships and seat information together.
  const [
    { data, error, count },
    { data: seatData, error: seatError },
  ] = await Promise.all([
    admin
      .from("shop_memberships")
      .select(
        "id, user_id, display_name, phone, status, role, created_at, updated_at",
        { count: "exact" },
      )
      .eq("shop_id", shopId)
      .eq("role", "SHOP_USER")
      .order("created_at", { ascending: false })
      .range(from, to),

    admin
      .from("shop_user_seats")
      .select("id, membership_id, amount, status")
      .eq("shop_id", shopId),
  ]);

  if (error) {
    console.error("Shop user retrieval failed.");

    throw new ShopUserServiceError(
      "Unable to retrieve shop users.",
      503,
      "STAFF_RETRIEVAL_FAILED",
    );
  }

  if (seatError) {
    console.error("Shop seat summary retrieval failed.", {
      code: seatError.code,
    });

    throw new ShopUserServiceError(
      "Unable to retrieve Shop User seat information.",
      503,
      "SEAT_SUMMARY_RETRIEVAL_FAILED",
    );
  }

  const seats = seatData ?? [];

  // Build seat summary.
  const seatSummary: ShopSeatSummary = {
    availableSeats: seats.filter(
      (seat) => seat.status === "AVAILABLE",
    ).length,

    assignedSeats: seats.filter(
      (seat) => seat.status === "ASSIGNED",
    ).length,

    revokedSeats: seats.filter(
      (seat) => seat.status === "REVOKED",
    ).length,

    totalPurchasedSeats: seats.length,
  };

  // Map assigned purchased seats to their memberships.
  const assignedSeatsByMembership = new Map(
    seats
      .filter(
        (seat) =>
          seat.status === "ASSIGNED" &&
          seat.membership_id !== null,
      )
      .map((seat) => [
        seat.membership_id,
        {
          seatId: seat.id,
          seatAmount: Number(seat.amount),
        },
      ]),
  );

  // Retrieve Auth account details in a single batch call (avoids N+1 queries).
  const memberships = data ?? [];
  const userIds = memberships.map((m) => m.user_id);

  const authUserMap = new Map<string, string>();
  let authPage = 1;
  let hasMore = true;

  while (hasMore && authUserMap.size < userIds.length) {
    const { data: usersPage, error: listError } = await admin.auth.admin.listUsers({
      page: authPage,
      perPage: 1000,
    });

    if (listError) {
      console.error("Shop user batch auth lookup failed.");
      throw new ShopUserServiceError(
        "Unable to retrieve staff account information.",
        503,
        "STAFF_ACCOUNT_LOOKUP_FAILED",
      );
    }

    for (const user of usersPage.users ?? []) {
      if (userIds.includes(user.id)) {
        authUserMap.set(user.id, user.email ?? "");
      }
    }

    hasMore = (usersPage.users ?? []).length === 1000;
    authPage += 1;
  }

  const users = memberships.map((membership) => {
    const email = authUserMap.get(membership.user_id) ?? "";

    if (!email && membership.user_id) {
      console.error("Shop user account lookup failed: missing auth user.", {
        userId: membership.user_id,
      });

      throw new ShopUserServiceError(
        "Unable to retrieve staff account information.",
        503,
        "STAFF_ACCOUNT_LOOKUP_FAILED",
      );
    }

    const assignedSeat = assignedSeatsByMembership.get(membership.id);

    return {
      membershipId: membership.id,
      userId: membership.user_id,
      displayName: membership.display_name,
      email,
      phone: membership.phone,
      status: membership.status,
      role: membership.role,
      createdAt: membership.created_at,
      updatedAt: membership.updated_at,

      // Purchased seat information.
      isPaidUser: Boolean(assignedSeat),
      seatId: assignedSeat?.seatId ?? null,
      seatAmount: assignedSeat?.seatAmount ?? null,
    };
  });

  const total = count ?? 0;

  return {
    users,
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages: Math.ceil(total / safePageSize),
    seatSummary,
  };
}

// --------------------------------------------------
// CREATE SHOP USER WITH SEAT ALLOCATION
// --------------------------------------------------

export async function createShopUser(
  shopId: string,
  createdBy: string,
  input: CreateShopUserInput,
): Promise<CreateShopUserResult> {
  const admin = createAdminClient();

  // 1. Create confirmed Supabase Auth account.
  const { data: authData, error: authError } =
    await admin.auth.admin.createUser({
      email: input.email,
      password: input.password,
      email_confirm: true,
      user_metadata: {
        display_name: input.displayName,
      },
    });

  if (authError || !authData.user) {
    console.error("Shop user Auth account creation failed.");

    const isDuplicateEmail =
      authError?.message.toLowerCase().includes("already") ||
      authError?.message.toLowerCase().includes("registered");

    throw new ShopUserServiceError(
      isDuplicateEmail
        ? "An account with this email address already exists."
        : "Unable to create the staff account.",
      isDuplicateEmail ? 409 : 400,
      isDuplicateEmail
        ? "EMAIL_ALREADY_EXISTS"
        : "AUTH_USER_CREATION_FAILED",
    );
  }

  const newUserId = authData.user.id;

  // 2. Atomically create membership and allocate a purchased seat.
  const { data: membershipData, error: membershipError } =
    await admin.rpc("create_shop_user_with_seat", {
      p_shop_id: shopId,
      p_user_id: newUserId,
      p_display_name: input.displayName,
      p_phone: input.phone || null,
      p_created_by: createdBy,
    });

  if (membershipError || !membershipData?.length) {
    // 3. Delete Auth account if database allocation fails.
    const { error: rollbackError } =
      await admin.auth.admin.deleteUser(newUserId);

    if (rollbackError) {
      console.error(
        "Shop user Auth account rollback failed. Manual review may be required.",
      );
    }

    const rpcMessage = membershipError?.message.toLowerCase() ?? "";

    if (rpcMessage.includes("no_available_seats")) {
      throw new ShopUserServiceError(
        "No available purchased Shop User seats. Purchase an additional seat before creating another Shop User.",
        409,
        "NO_AVAILABLE_SEAT",
      );
    }

    if (rpcMessage.includes("shop_not_active")) {
      throw new ShopUserServiceError(
        "This shop is not active. Shop Users cannot be created.",
        403,
        "SHOP_NOT_ACTIVE",
      );
    }

    if (rpcMessage.includes("shop_not_found")) {
      throw new ShopUserServiceError(
        "Shop not found.",
        404,
        "SHOP_NOT_FOUND",
      );
    }

    if (
      rpcMessage.includes("already a member") ||
      membershipError?.code === "23505"
    ) {
      throw new ShopUserServiceError(
        "This user is already a member of this shop.",
        409,
        "ALREADY_SHOP_MEMBER",
      );
    }

    console.error("Shop user membership creation failed.", {
      code: membershipError?.code,
    });

    throw new ShopUserServiceError(
      "Unable to complete staff creation.",
      500,
      "MEMBERSHIP_CREATION_FAILED",
    );
  }

  const createdMembership = membershipData[0];

  return {
    membershipId: createdMembership.membership_id,
    seatId: createdMembership.seat_id,
    seatAmount: Number(createdMembership.seat_amount),
  };
}

// --------------------------------------------------
// GET SHOP USER DETAILS
// --------------------------------------------------

export async function getShopUserByMembershipId(
  shopId: string,
  membershipId: string,
): Promise<ShopUserDetails> {
  const admin = createAdminClient();

  const { data: membership, error } = await admin
    .from("shop_memberships")
    .select("id, user_id, display_name, phone, status, role, created_at, updated_at")
    .eq("id", membershipId)
    .eq("shop_id", shopId)
    .eq("role", "SHOP_USER")
    .maybeSingle();

  if (error) {
    console.error("Shop user membership lookup failed.");

    throw new ShopUserServiceError(
      "Unable to retrieve staff details.",
      503,
      "STAFF_RETRIEVAL_FAILED",
    );
  }

  if (!membership) {
    throw new ShopUserServiceError(
      "Shop User not found.",
      404,
      "STAFF_NOT_FOUND",
    );
  }

  const {
    data: authData,
    error: authError,
  } = await admin.auth.admin.getUserById(membership.user_id);

  if (authError || !authData.user) {
    console.error("Shop user Auth lookup failed.");

    throw new ShopUserServiceError(
      "Unable to retrieve staff account information.",
      503,
      "STAFF_ACCOUNT_LOOKUP_FAILED",
    );
  }

  const { data: seat, error: seatError } = await admin
    .from("shop_user_seats")
    .select("id, amount, status")
    .eq("membership_id", membershipId)
    .eq("shop_id", shopId)
    .eq("status", "ASSIGNED")
    .maybeSingle();

  if (seatError) {
    console.error("Shop user seat lookup failed.");

    throw new ShopUserServiceError(
      "Unable to retrieve staff seat information.",
      503,
      "SEAT_LOOKUP_FAILED",
    );
  }

  return {
    membershipId: membership.id,
    userId: membership.user_id,
    displayName: membership.display_name,
    email: authData.user.email ?? "",
    phone: membership.phone,
    status: membership.status,
    role: membership.role,
    createdAt: membership.created_at,
    updatedAt: membership.updated_at,
    seatId: seat?.id ?? null,
    seatAmount: seat ? Number(seat.amount) : null,
    isPaidUser: Boolean(seat),
  };
}

// --------------------------------------------------
// REMOVE SHOP USER AND RELEASE SEAT
// --------------------------------------------------

export async function removeShopUser(
  shopId: string,
  membershipId: string,
): Promise<RemoveShopUserResult> {
  const admin = createAdminClient();

  // 1. Remove membership and release purchased seat.
  const { data, error } = await admin.rpc(
    "remove_shop_user_and_release_seat",
    {
      p_shop_id: shopId,
      p_membership_id: membershipId,
    },
  );

  if (error) {
    console.error("Shop user removal failed.", {
      code: error.code,
      message: error.message,
    });

    const message = error.message.toLowerCase();

    if (
      message.includes("not found") ||
      message.includes("does not exist")
    ) {
      throw new ShopUserServiceError(
        "Shop User not found.",
        404,
        "STAFF_NOT_FOUND",
      );
    }

    throw new ShopUserServiceError(
      "Unable to remove this Shop User.",
      500,
      "STAFF_REMOVAL_FAILED",
    );
  }

  if (!data?.length) {
    throw new ShopUserServiceError(
      "Shop User not found.",
      404,
      "STAFF_NOT_FOUND",
    );
  }

  const result = data[0];
  const userId = result.user_id;

  // 2. Check whether the user belongs to another shop.
  const { data: remainingMembership, error: lookupError } =
    await admin
      .from("shop_memberships")
      .select("id")
      .eq("user_id", userId)
      .limit(1)
      .maybeSingle();

  if (lookupError) {
    console.error("Remaining membership lookup failed.", {
      code: lookupError.code,
    });

    throw new ShopUserServiceError(
      "Staff membership was removed, but the authentication account could not be checked.",
      500,
      "AUTH_ACCOUNT_CHECK_FAILED",
    );
  }

  // 3. Delete Auth account if no other shop memberships exist.
  if (!remainingMembership) {
    const { error: authDeleteError } =
      await admin.auth.admin.deleteUser(userId);

    if (authDeleteError) {
      console.error("Supabase Auth user deletion failed.", {
        userId,
        message: authDeleteError.message,
      });

      throw new ShopUserServiceError(
        "Staff membership was removed, but the authentication account could not be deleted.",
        500,
        "AUTH_USER_DELETION_FAILED",
      );
    }
  }

  // 4. Return removal result.
  return {
    membershipId: result.membership_id,
    userId: result.user_id,
    displayName: result.display_name,
    seatId: result.seat_id,
    seatAmount:
      result.seat_amount === null
        ? null
        : Number(result.seat_amount),
    seatReleased: result.seat_released,
  };
}

// --------------------------------------------------
// UPDATE SHOP USER STATUS
// --------------------------------------------------

export async function updateShopUserStatus(
  shopId: string,
  membershipId: string,
  status: "ACTIVE" | "SUSPENDED",
): Promise<ShopUserDetails> {
  const admin = createAdminClient();

  // 1. Verify membership belongs to this shop.
  const { data: membership, error: lookupError } = await admin
    .from("shop_memberships")
    .select("id, status")
    .eq("id", membershipId)
    .eq("shop_id", shopId)
    .eq("role", "SHOP_USER")
    .maybeSingle();

  if (lookupError) {
    console.error("Shop user status lookup failed.");

    throw new ShopUserServiceError(
      "Unable to retrieve staff membership.",
      503,
      "STAFF_STATUS_LOOKUP_FAILED",
    );
  }

  if (!membership) {
    throw new ShopUserServiceError(
      "Shop User not found.",
      404,
      "STAFF_NOT_FOUND",
    );
  }

  // 2. Avoid unnecessary updates.
  if (membership.status === status) {
    return getShopUserByMembershipId(shopId, membershipId);
  }

  // 3. Update membership status.
  const { data: updatedMembership, error: updateError } = await admin
    .from("shop_memberships")
    .update({
      status,
    })
    .eq("id", membershipId)
    .eq("shop_id", shopId)
    .eq("role", "SHOP_USER")
    .select("id")
    .maybeSingle();

  if (updateError) {
    console.error("Shop user status update failed.");

    throw new ShopUserServiceError(
      "Unable to update staff status.",
      503,
      "STAFF_STATUS_UPDATE_FAILED",
    );
  }

  if (!updatedMembership) {
    throw new ShopUserServiceError(
      "Shop User not found.",
      404,
      "STAFF_NOT_FOUND",
    );
  }

  // 4. Return updated details.
  return getShopUserByMembershipId(shopId, membershipId);
}
