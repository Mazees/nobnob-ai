import { z } from "zod";
import { ApiError } from "../../lib/api/errors.js";

export const dashboardParams = z.object({
  preset: z.enum(["7d", "30d"]).default("7d"),
  status: z.enum(["all", "draft", "scheduled", "uploaded"]).default("all"),
  date: z.iso.date().optional(),
  activity_page: z.coerce.number().int().min(1).max(1000000).default(1),
  agenda_range: z.enum(["today", "7d", "all"]).default("all"),
}).strict();

const columns = "id,title,status,scheduled_at,created_at,updated_at";
export function summarizeDashboard(posts, params, now = new Date()) {
  const { preset, status, date, activity_page, agenda_range } = dashboardParams.parse(params);
  const dateFormatter = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" });
  const today = dateFormatter.format(now);
  const days = preset === "30d" ? 30 : 7;
  const end = new Date(today + "T00:00:00Z");
  const activity = Array.from({ length: days }, (_, index) => {
    const date = new Date(end.getTime() - (days - 1 - index) * 86400000).toISOString().slice(0, 10);
    return { date, total: 0, draft: 0, scheduled: 0, uploaded: 0 };
  });
  const byDate = new Map(activity.map(day => [day.date, day]));
  const activityDate = byDate.has(date) ? date : today;
  const dayPosts = [];
  const counts = { total: posts.length, draft: 0, scheduled: 0, uploaded: 0, overdue: 0 };
  const upcoming = [], overdue = [];
  const agendaStart = new Date(today + "T00:00:00+07:00").getTime();
  const agendaEnd = agendaStart + (agenda_range === "today" ? 1 : 7) * 86400000;
  for (const post of posts) {
    counts[post.status]++;
    const createdDate = dateFormatter.format(new Date(post.created_at));
    const day = byDate.get(createdDate);
    if (day) { day.total++; day[post.status]++; }
    if (createdDate === activityDate) dayPosts.push(post);
    if (post.status === "scheduled") {
      const time = new Date(post.scheduled_at).getTime();
      if (time < now.getTime()) counts.overdue++;
      const rangeStart = agenda_range === "7d" && time < now.getTime() ? agendaStart - 6 * 86400000 : agendaStart;
      if (agenda_range !== "all" && (time < rangeStart || time >= agendaEnd)) continue;
      if (time < now.getTime()) overdue.push(post);
      else upcoming.push(post);
    }
  }
  const scheduleOrder = (a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime() || a.id.localeCompare(b.id);
  const recentOrder = (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime() || b.id.localeCompare(a.id);
  const recent = posts.filter(post => status === "all" || post.status === status).sort(recentOrder);
  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(dayPosts.length / pageSize));
  const page = Math.min(activity_page, totalPages);
  dayPosts.sort(recentOrder);
  return {
    counts,
    activity,
    activityPosts: { date: activityDate, items: dayPosts.slice((page - 1) * pageSize, page * pageSize), total: dayPosts.length, page, totalPages },
    period: { preset, from: activity[0].date, to: today, timezone: "Asia/Jakarta" },
    recent: recent.slice(0, 6),
    recentTotal: recent.length,
    upcoming: upcoming.sort(scheduleOrder).slice(0, 5),
    overdue: overdue.sort(scheduleOrder).slice(0, 5),
    agenda: { range: agenda_range, upcoming: upcoming.length, overdue: overdue.length },
  };
}

export function createDashboardService(supabase, userId) {
  z.uuid().parse(userId);
  return {
    async overview(params, signal) {
      const parsed = dashboardParams.parse(params);
      const posts = [];
      // Read only Post metadata; pagination avoids the provider's default row limit.
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await supabase.from("posts").select(columns)
          .eq("user_id", userId).order("id", { ascending: true })
          .range(offset, offset + 499).abortSignal(signal);
        if (error) throw new ApiError(503, "DASHBOARD_UNAVAILABLE", "Ringkasan belum dapat dimuat. Silakan coba lagi.");
        posts.push(...data);
        if (data.length < 500) break;
      }
      const now = new Date();
      return {
        data: summarizeDashboard(posts, parsed, now),
        meta: { fetched_at: now.toISOString(), timezone: "Asia/Jakarta" },
      };
    },
  };
}
