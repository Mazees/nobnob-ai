import { Suspense } from "react";
import { AiStudioSkeleton } from "@/components/PageSkeletons";
import AiStudio from "@/features/ai/AiStudio";
export default function AiStudioPage() {
  return (
    <Suspense
      fallback={<AiStudioSkeleton />}
    >
      <AiStudio />
    </Suspense>
  );
}
