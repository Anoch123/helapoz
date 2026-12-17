import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";

import UserProvider from "@/components/providers/user-provider";
import PosLayout from "@/components/widgets/layouts/pos-layout";

import { getCurrentUser } from "@/lib/services/current-user.service";
import { ShopContextError } from "@/lib/services/require-shop-context.service";
import ShopAccessScreen from "../widgets/subscription/shop-access-screen";
import PageLoader from "../widgets/layouts/page-loading";
import { toAccessRole } from "@/lib/constants/access-roles";
import { AccessProvider } from "../widgets/auth/access-control";
import LoginRequiredScreen from "../widgets/auth/login-required-screen";
import { ACCESS_RESTRICTED_CODES, LOGIN_REQUIRED_CODES } from "@/lib/constants/helper-constants";

async function CurrentUserContent({ children }: { children: ReactNode }) {
  await connection();

  let currentUser: Awaited<ReturnType<typeof getCurrentUser>> | null = null;
  let role: ReturnType<typeof toAccessRole> | null = null;
  let permissions: string[] = [];
  let fetchError: unknown;

  try {
    const user = await getCurrentUser();
    currentUser = user;
    role = toAccessRole(user.role);
    permissions = user.permissions ?? [];
  } catch (error) {
    fetchError = error;
  }

  if (fetchError) {
    if (fetchError instanceof ShopContextError) {
      if (LOGIN_REQUIRED_CODES.includes(fetchError.code)) {
        return <LoginRequiredScreen code={fetchError.code} />;
      }

      if (ACCESS_RESTRICTED_CODES.includes(fetchError.code)) {
        return <ShopAccessScreen code={fetchError.code} />;
      }
    }

    throw fetchError;
  }

  return (
    <UserProvider initialUser={currentUser!}>
      <AccessProvider role={role!} permissions={permissions}>
        <PosLayout>{children}</PosLayout>
      </AccessProvider>
    </UserProvider>
  );
}

export default async function CurrentUserLoader({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-muted/30">
          <PageLoader />
        </div>
      }
    >
      <CurrentUserContent>{children}</CurrentUserContent>
    </Suspense>
  );
}