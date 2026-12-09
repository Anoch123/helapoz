import { Suspense } from "react";
import StaffDetails from "@/components/widgets/staff/staff-details";
import { BASICSYSTEMDATA } from "@/lib/constants/helper-constants";
import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";

export const instant = false;

export const metadata = {
  title: `Staff Management | ${BASICSYSTEMDATA.appNameCapitalize}`,
  description: BASICSYSTEMDATA.appDescription,
};

type PageProps = {
  params: Promise<{
    membershipId: string;
  }>;
};

async function StaffDetailsContent({ params }: PageProps) {
  const { membershipId } = await params;

  return <StaffDetails membershipId={membershipId} />;
}

export default function StaffDetailsPage({ params }: PageProps) {
  return (
    <main className="mx-auto w-full max-w-full space-y-2 md:p-2">
      <Suspense
        fallback={
          <PageContainer>
            <Panel>
              <LoadingState label="Loading staff..." />
            </Panel>
          </PageContainer>
        }
      >
        <StaffDetailsContent params={params} />
      </Suspense>
    </main>
  );
}
