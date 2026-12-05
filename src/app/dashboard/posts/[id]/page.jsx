import { Suspense } from "react";
import { PostDetail } from "@/features/posts/PostDetail";
import { PostDetailSkeleton } from "@/components/PageSkeletons";
export default function PostDetailPage() {
  return (
    <Suspense fallback={<PostDetailSkeleton />}>
      <PostDetail />
    </Suspense>
  );
}
