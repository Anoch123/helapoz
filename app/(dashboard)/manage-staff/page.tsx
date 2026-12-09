import { Suspense } from "react";
import { connection } from "next/server";

import StaffDirectory from "@/components/widgets/staff/staff-directory";
import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";
import { BASICSYSTEMDATA } from "@/lib/constants/helper-constants";

export const instant = false;

export const metadata = {
  title: `Staff Management | ${BASICSYSTEMDATA.appNameCapitalize}`,
  description: BASICSYSTEMDATA.appDescription,
};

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