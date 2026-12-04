export function createQueryKeys(userId) {
  return {
    ai: [userId, "ai"],
    aiConversations: (q) => [userId, "ai", "conversations", q],
    aiMessages: (id) => [userId, "ai", "messages", id],
    posts: [userId, "posts"],
    postList: (params) => [userId, "posts", "list", params],
    post: (id) => [userId, "posts", "detail", id],
    calendar: [userId, "calendar"],
    dashboard: [userId, "dashboard"],
    dashboardOverview: (params) => [userId, "dashboard", params],
    accounts: [userId, "accounts"],
    analytics: [userId, "analytics"],
    analyticsReport: params => [userId, "analytics", params],
  };
}
export async function invalidatePosts(client, userId) {
  const keys = createQueryKeys(userId);
  await Promise.all(
    [
      keys.posts,
      keys.calendar,
      keys.dashboard,
      keys.accounts,
      keys.analytics,
    ].map((queryKey) => client.invalidateQueries({ queryKey })),
  );
}
