import { Suspense } from "react";
import AiStudio from "@/features/ai/AiStudio";
export default function AiStudioPage() {
  return (
    <Suspense
      fallback={
        <p role="status" className="p-6 text-sm text-muted">
          Memuat AI Studio…
        </p>
      }
    >
      <AiStudio />
    </Suspense>
  );
}
