import { Suspense } from "react";
import { AssistantClient } from "@/components/assistant/AssistantClient";
import { LoadingPanel } from "@/components/ui";

export default function AssistantPage() {
  return (
    <Suspense fallback={<LoadingPanel label="Loading Research Assistant..." />}>
      <AssistantClient />
    </Suspense>
  );
}
