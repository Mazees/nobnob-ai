import { Suspense } from "react";
import { EditPost } from "@/features/posts/EditPost";
import { PostEditSkeleton } from "@/components/PageSkeletons";
export default function EditPostPage() {
  return (
    <Suspense fallback={<PostEditSkeleton />}>
      <EditPost />
    </Suspense>
  );
}
