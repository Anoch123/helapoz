
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireShopContext } from "./require-shop-context.service";

export type MeasurementUnit = {
  id: string;
  shop_id: string | null;
  code: string;
  name: string;
  symbol: string;
  dimension:
    | "COUNT"
    | "MASS"
    | "VOLUME"
    | "LENGTH"
    | "AREA"
    | "TIME"
    | "PACKAGING"
    | "OTHER";
  is_active: boolean;
};

export class MeasurementUnitError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly status: number = 500,
  ) {
    super(message);
    this.name = "MeasurementUnitError";
  }
}

export async function listMeasurementUnits(): Promise<MeasurementUnit[]> {
  const { shopId } = await requireShopContext();

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("measurement_units")
    .select(
      "id, shop_id, code, name, symbol, dimension, is_active",
    )
    .eq("is_active", true)
    .or(`shop_id.is.null,shop_id.eq.${shopId}`)
    .order("dimension", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    console.error("Measurement units lookup failed:", error);

    throw new MeasurementUnitError(
      "Unable to load measurement units.",
      "MEASUREMENT_UNITS_LOOKUP_FAILED",
      500,
    );
  }

  return (data ?? []) as MeasurementUnit[];
}
