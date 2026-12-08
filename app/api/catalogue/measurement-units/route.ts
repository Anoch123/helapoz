
import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";

import { requireShopPermission } from "@/lib/services/require-shop-permission.service";

import {
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";

export async function GET() {
  try {
    const context = await requireShopPermission(
      "products.variants.manage",
    );

    const supabase = createAdminClient();

    const { data: units, error } = await supabase
      .from("measurement_units")
      .select(
        "id, shop_id, code, name, symbol, dimension, is_active",
      )
      .eq("is_active", true)
      .or(`shop_id.is.null,shop_id.eq.${context.shopId}`)
      .order("name", { ascending: true });

    if (error) {
      console.error("Measurement unit query failed:", {
        message: error.message,
        code: error.code,
      });

      return NextResponse.json(
        {
          success: false,
          message: "Unable to load measurement units.",
          code: "MEASUREMENT_UNITS_LOAD_FAILED",
        },
        {
          status: 500,
          headers: NO_STORE_HEADERS,
        },
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          units: units ?? [],
        },
      },
      {
        status: 200,
        headers: NO_STORE_HEADERS,
      },
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
