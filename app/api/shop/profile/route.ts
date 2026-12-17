
import { NextResponse } from "next/server";

import { getMyShopProfile } from "@/lib/services/shop-profile.service";
import { handleRouteError } from "@/lib/utils/api-error-handler";

export async function GET() {
  try {
    const result = await getMyShopProfile();

    return NextResponse.json(
      {
        success: true,
        data: result,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
