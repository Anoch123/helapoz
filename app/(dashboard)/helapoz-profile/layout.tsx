import { connection } from "next/server";
import { redirect } from "next/navigation";

import { requireShopContext, ShopContextError } from "@/lib/services/require-shop-context.service";

export default async function HelapozProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();

  try {
    await requireShopContext();
  } catch (error) {
    if (error instanceof ShopContextError) {
      redirect("/");
    }

    redirect("/");
  }

  return <>{children}</>;
}
