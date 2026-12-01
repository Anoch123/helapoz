import { Suspense } from "react";
import { connection } from "next/server";

import StaffDirectory from "@/components/widgets/staff/staff-directory";
import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";

export const instant = false;

async function ManageStaffContent() {
  await connection();

  return <StaffDirectory />;
}

export default function ManageStaffPage() {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <Panel>
            <LoadingState label="Loading staff..." />
          </Panel>
        </PageContainer>
      }
    >
      <ManageStaffContent />
    </Suspense>
  );
}