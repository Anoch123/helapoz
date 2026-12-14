
import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Supabase admin client environment configuration is missing."
    );
  }

  return createSupabaseClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

export async function debugAdminDatabaseRole() {
  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "debug_inventory_database_role",
  );

  if (error) {
    console.error("Admin database role diagnostic failed:", error);
    throw error;
  }

  console.log("Admin database role:", data);

  return data;
}
