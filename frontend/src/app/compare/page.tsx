import { Suspense } from "react";
import { CompareClient } from "@/components/compare/CompareClient";
import { LoadingPanel } from "@/components/ui";

export default function ComparePage() {
  return (
    <Suspense fallback={<LoadingPanel label="Loading Route Comparison..." />}>
      <CompareClient />
    </Suspense>
  );
}
