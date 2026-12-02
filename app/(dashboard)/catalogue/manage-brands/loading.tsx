import {
  LoadingState,
  PageContainer,
  Panel,
} from "@/components/widgets/layouts/page-kit";

export default function Loading() {
  return (
    <PageContainer>
      <Panel>
        <LoadingState />
      </Panel>
    </PageContainer>
  );
}