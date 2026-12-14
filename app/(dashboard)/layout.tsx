import type { ReactNode } from "react";
import CurrentUserLoader from "@/components/providers/current-user-loader";
import ShopSessionMonitor from "@/components/providers/shop-session-monitor";

export default function SignedInLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <CurrentUserLoader>
      <ShopSessionMonitor />
      {children}
    </CurrentUserLoader>
  );
}