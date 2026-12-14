
import { NextResponse } from "next/server";

import {
  getStockTransfer,
} from "@/lib/services/stock-transfer.service";

import {
  handleRouteError,
  NO_STORE_HEADERS,
} from "@/lib/utils/api-error-handler";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  _request: Request,
  { params }: RouteContext,
) {
  try {
    const { id } = await params;

    const result = await getStockTransfer(id);

    return NextResponse.json(
      {
        success: true,
        data: result,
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
