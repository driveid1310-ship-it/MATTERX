import { Suspense } from "react";
import { ExplorerClient } from "@/components/materials/ExplorerClient";
import { LoadingPanel } from "@/components/ui";

export default function ExplorerPage() {
  return (
    <Suspense fallback={<LoadingPanel label="Loading Material Explorer..." />}>
      <ExplorerClient />
    </Suspense>
  );
}
