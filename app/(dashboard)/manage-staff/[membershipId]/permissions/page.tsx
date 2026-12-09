import { Suspense } from "react";
import StaffPermissions from "@/components/widgets/staff/staff-permissions";
import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";
import { BASICSYSTEMDATA } from "@/lib/constants/helper-constants";

export const instant = false;

export const metadata = {
  title: `Staff Permissions | ${BASICSYSTEMDATA.appNameCapitalize}`,
  description: BASICSYSTEMDATA.appDescription,
};

type PageProps = {
  params: Promise<{
    membershipId: string;
  }>;
};

async function StaffPermissionsContent({ params }: PageProps) {
  const { membershipId } = await params;

  return <StaffPermissions membershipId={membershipId} />;
}

export default function StaffPermissionsPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <PageContainer>
          <Panel>
            <LoadingState label="Loading permissions..." />
          </Panel>
        </PageContainer>
      }
    >
      <StaffPermissionsContent params={params} />
    </Suspense>
  );
}