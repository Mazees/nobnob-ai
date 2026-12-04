"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/components/WorkspaceQueryProvider";
import { accountsRequest } from "./accountsApi";

export function useAccountVideos({ account, enabled = true, picker = false } = {}) {
  const { queryKeys } = useWorkspace();
  return useInfiniteQuery({
    queryKey: [...queryKeys.accounts, "videos", picker ? "picker" : "accounts", account?.id, account?.last_sync_at],
    enabled,
    initialPageParam: null,
    queryFn: ({ pageParam, signal }) =>
      accountsRequest("/videos" + (pageParam != null ? "?cursor=" + pageParam : ""), { signal }),
    getNextPageParam: (page, pages, previous) => {
      const next = page.meta.next_cursor;
      if (!page.meta.has_more || next == null || next === previous ||
        pages.slice(0, -1).some(old => old.meta.next_cursor === next)) return undefined;
      return next;
    },
    retry: false,
  });
}

export function accountVideoRows(data) {
  return [...new Map((data?.pages ?? []).flatMap(page => page.data)
    .map(video => [video.id, video])).values()];
}
