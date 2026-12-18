import { Suspense } from "react";
import { TransformationsClient } from "@/components/transformations/TransformationsClient";
import { LoadingPanel } from "@/components/ui";

export default function TransformationsPage() {
  return (
    <Suspense fallback={<LoadingPanel label="Loading Transformation Explorer..." />}>
      <TransformationsClient />
    </Suspense>
  );
}
