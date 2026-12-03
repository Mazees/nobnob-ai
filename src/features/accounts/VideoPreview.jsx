import Image from "next/image";
import { WibDate } from "@/features/posts/PostsUi";

export default function VideoPreview({ video, children }) {
  const heading = video.title || video.description || "Tanpa judul";
  return <div className="flex min-w-0 gap-3">
    {video.cover_url ?
      <Image src={video.cover_url} alt="" width={64} height={88} unoptimized referrerPolicy="no-referrer"
        className="h-[5.5rem] w-16 shrink-0 rounded-control object-cover" /> :
      <div aria-hidden="true" className="h-[5.5rem] w-16 shrink-0 rounded-control bg-background" />}
    <div className="min-w-0 flex-1">
      <p className="line-clamp-2 wrap-anywhere text-sm font-semibold">{heading}</p>
      {video.description && video.description !== heading &&
        <p className="mt-1 line-clamp-2 wrap-anywhere text-xs text-muted">{video.description}</p>}
      <p className="mt-2 text-xs text-muted">{video.published_at ? <WibDate value={video.published_at} /> : "Tanggal publikasi belum tersedia"}</p>
      {children}
    </div>
  </div>;
}
