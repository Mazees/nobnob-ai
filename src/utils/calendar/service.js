import { ApiError } from "../../lib/api/errors.js";
import { idSchema } from "../../features/posts/postSchema.js";
import {
  WIB_TIMEZONE,
  diffDaysYmd,
  formatTimestampInWib,
  getCurrentMonthWib,
  getMonthRangeWib,
  isValidYm,
  isValidYmd,
  wibDateRangeToUtcBounds,
} from "../time/wib.js";

export const MAX_CALENDAR_RANGE_DAYS = 62;
export const ALLOWED_CALENDAR_STATUSES = ["scheduled", "uploaded"];

export const CALENDAR_POST_COLUMNS =
  "id, title, content, duration_seconds, caption, hashtags, scheduled_at, status, video_url, updated_at";

const STATUS_LABELS = {
  draft: "Draft",
  scheduled: "Terjadwal",
  uploaded: "Sudah Upload",
};

const VIDEO_ID_REGEX = /\/video\/([0-9]+)$/;

/** Extract the TikTok video ID as a string from a verified TikTok video URL. */
export function extractTikTokVideoId(videoUrl) {
  if (typeof videoUrl !== "string") return null;
  const match = VIDEO_ID_REGEX.exec(videoUrl.trim());
  return match ? match[1] : null;
}

function toSearchParams(input) {
  if (input instanceof URLSearchParams) return input;
  const params = new URLSearchParams();
  if (input && typeof input === "object") {
    for (const [key, value] of Object.entries(input)) {
      if (value !== undefined && value !== null) {
        params.set(key, String(value));
      }
    }
  }
  return params;
}

/** Parse and validate GET /api/calendar query parameters in WIB. */
export function parseCalendarQuery(rawSearchParams, now = new Date()) {
  const searchParams = toSearchParams(rawSearchParams);
  const fromParam = searchParams.get("from");
  const toParam = searchParams.get("to");
  const monthParam = searchParams.get("month");
  const statusesParam = searchParams.get("statuses");
  const fields = {};

  let fromWib;
  let toWib;

  if (fromParam !== null || toParam !== null) {
    if (!fromParam || !isValidYmd(fromParam)) {
      fields.from = "Parameter 'from' harus berformat YYYY-MM-DD yang valid.";
    }
    if (!toParam || !isValidYmd(toParam)) {
      fields.to = "Parameter 'to' harus berformat YYYY-MM-DD yang valid.";
    }
    if (Object.keys(fields).length === 0) {
      if (fromParam > toParam) {
        fields.to = "Tanggal akhir 'to' tidak boleh lebih awal dari 'from'.";
      } else if (diffDaysYmd(fromParam, toParam) > MAX_CALENDAR_RANGE_DAYS) {
        fields.to = `Rentang kalender maksimal ${MAX_CALENDAR_RANGE_DAYS} hari.`;
      } else {
        fromWib = fromParam;
        toWib = toParam;
      }
    }
  } else if (monthParam !== null) {
    if (!isValidYm(monthParam)) {
      fields.month = "Parameter 'month' harus berformat YYYY-MM yang valid.";
    } else {
      ({ fromWib, toWib } = getMonthRangeWib(monthParam));
    }
  } else {
    ({ fromWib, toWib } = getMonthRangeWib(getCurrentMonthWib(now)));
  }

  let statuses = [...ALLOWED_CALENDAR_STATUSES];
  if (statusesParam !== null) {
    const requested = statusesParam
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const unique = [...new Set(requested)];
    if (
      unique.length === 0 ||
      unique.some((status) => !ALLOWED_CALENDAR_STATUSES.includes(status))
    ) {
      fields.statuses =
        "Parameter 'statuses' hanya menerima 'scheduled' atau 'uploaded'.";
    } else {
      statuses = unique;
    }
  }

  if (Object.keys(fields).length > 0) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Parameter query kalender tidak valid.",
        fields,
      },
    };
  }

  const bounds = wibDateRangeToUtcBounds(fromWib, toWib);
  return {
    ok: true,
    query: {
      ...bounds,
      statuses,
    },
  };
}

/**
 * Map a public.posts row to the S1-07 Calendar item DTO in WIB.
 * Preserves raw `updated_at` from Postgres so optimistic locking on
 * `PATCH /api/posts/[id]` compares exact timestamps.
 */
export function mapPostRowToCalendarItem(row) {
  if (!row || !row.scheduled_at) return null;
  const scheduled = formatTimestampInWib(row.scheduled_at);
  if (!scheduled) return null;

  return {
    id: String(row.id),
    title: row.title,
    content: row.content ?? "",
    caption: row.caption ?? "",
    hashtags: Array.isArray(row.hashtags) ? row.hashtags : [],
    status: row.status,
    status_label: STATUS_LABELS[row.status] ?? row.status,
    scheduled_at: scheduled.isoWib,
    scheduled_date_wib: scheduled.dateWib,
    scheduled_time_wib: scheduled.timeWib,
    duration_seconds:
      typeof row.duration_seconds === "number" ? row.duration_seconds : null,
    video_url: row.video_url ?? null,
    video_id: extractTikTokVideoId(row.video_url),
    can_reschedule: row.status === "scheduled",
    updated_at: typeof row.updated_at === "string" ? row.updated_at : null,
  };
}

function checkCalendarDatabaseError(error) {
  if (!error) return;
  if (error.code === "42501") {
    throw new ApiError(
      403,
      "FORBIDDEN",
      "Akses untuk membaca jadwal kalender tidak tersedia.",
    );
  }
  throw new ApiError(
    503,
    "DATABASE_ERROR",
    "Gagal mengambil jadwal kalender dari database.",
  );
}

/**
 * Create a user-scoped Calendar read service backed by Supabase `public.posts`.
 * Enforces explicit `user_id` ownership filtering in addition to PostgreSQL RLS.
 */
export function createCalendarService(supabase, userId) {
  idSchema.parse(userId);

  return {
    async list(searchParams, now = new Date()) {
      const parsed = parseCalendarQuery(searchParams, now);
      if (!parsed.ok) {
        throw new ApiError(
          422,
          parsed.error.code,
          parsed.error.message,
          parsed.error.fields,
        );
      }

      const {
        fromWib,
        toWib,
        rangeStartWibIso,
        rangeEndExclusiveWibIso,
        rangeStartUtcIso,
        rangeEndExclusiveUtcIso,
        statuses,
      } = parsed.query;

      const { data, error } = await supabase
        .from("posts")
        .select(CALENDAR_POST_COLUMNS)
        .eq("user_id", userId)
        .in("status", statuses)
        .not("scheduled_at", "is", null)
        .gte("scheduled_at", rangeStartUtcIso)
        .lt("scheduled_at", rangeEndExclusiveUtcIso)
        .order("scheduled_at", { ascending: true })
        .order("id", { ascending: true });

      checkCalendarDatabaseError(error);

      const items = (data ?? [])
        .map(mapPostRowToCalendarItem)
        .filter(Boolean);

      return {
        data: { items },
        meta: {
          timezone: WIB_TIMEZONE,
          from_wib: fromWib,
          to_wib: toWib,
          range_start: rangeStartWibIso,
          range_end_exclusive: rangeEndExclusiveWibIso,
          statuses,
          total_items: items.length,
        },
      };
    },
  };
}
