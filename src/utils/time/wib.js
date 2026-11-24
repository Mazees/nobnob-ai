export const WIB_TIMEZONE = "Asia/Jakarta";
export const WIB_OFFSET_MINUTES = 7 * 60;
export const WIB_OFFSET_MS = WIB_OFFSET_MINUTES * 60 * 1000;
export const WIB_OFFSET_SUFFIX = "+07:00";

const YMD_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const YM_PATTERN = /^(\d{4})-(\d{2})$/;
const HM_PATTERN = /^(\d{2}):(\d{2})$/;

const WEEKDAY_NAMES_ID = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const MONTH_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function pad2(value) {
  return String(value).padStart(2, "0");
}

function parseYmdParts(ymd) {
  if (typeof ymd !== "string") return null;
  const match = YMD_PATTERN.exec(ymd);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

function parseYmParts(ym) {
  if (typeof ym !== "string") return null;
  const match = YM_PATTERN.exec(ym);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;

  return { year, month };
}

function parseHmParts(hm) {
  if (typeof hm !== "string") return null;
  const match = HM_PATTERN.exec(hm);
  if (!match) return null;

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;

  return { hour, minute };
}

/** Validate a calendar date string in YYYY-MM-DD format. */
export function isValidYmd(ymd) {
  return parseYmdParts(ymd) !== null;
}

/** Validate a year-month string in YYYY-MM format. */
export function isValidYm(ym) {
  return parseYmParts(ym) !== null;
}

/** Validate a 24-hour time string in HH:mm format. */
export function isValidHm(hm) {
  return parseHmParts(hm) !== null;
}

/** Add a signed day delta to a YYYY-MM-DD string using pure UTC calendar math. */
export function addDaysToYmd(ymd, days) {
  const parts = parseYmdParts(ymd);
  if (!parts) {
    throw new RangeError(`Tanggal tidak valid: ${ymd}`);
  }
  const shifted = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + days));
  return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}`;
}

/** Count inclusive calendar days between two valid YYYY-MM-DD dates. */
export function diffDaysYmd(fromYmd, toYmd) {
  const from = parseYmdParts(fromYmd);
  const to = parseYmdParts(toYmd);
  if (!from || !to) {
    throw new RangeError("Rentang tanggal tidak valid.");
  }
  const fromMs = Date.UTC(from.year, from.month - 1, from.day);
  const toMs = Date.UTC(to.year, to.month - 1, to.day);
  return Math.round((toMs - fromMs) / 86_400_000) + 1;
}

/** Shift a YYYY-MM string by a signed month offset. */
export function addMonthsToYm(ym, delta) {
  const parts = parseYmParts(ym);
  if (!parts) {
    throw new RangeError(`Bulan tidak valid: ${ym}`);
  }
  const date = new Date(Date.UTC(parts.year, parts.month - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}`;
}

/** Return inclusive first and last YYYY-MM-DD dates for a YYYY-MM month. */
export function getMonthRangeWib(ym) {
  const parts = parseYmParts(ym);
  if (!parts) {
    throw new RangeError(`Bulan tidak valid: ${ym}`);
  }
  const lastDay = new Date(Date.UTC(parts.year, parts.month, 0)).getUTCDate();
  const prefix = `${parts.year}-${pad2(parts.month)}`;
  return {
    fromWib: `${prefix}-01`,
    toWib: `${prefix}-${pad2(lastDay)}`,
  };
}

/** Return today's YYYY-MM-DD date in WIB (Asia/Jakarta, UTC+7). */
export function getTodayWib(now = new Date()) {
  const date = now instanceof Date ? now : new Date(now);
  const shifted = new Date(date.getTime() + WIB_OFFSET_MS);
  return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}`;
}

/** Return the current YYYY-MM month in WIB (Asia/Jakarta, UTC+7). */
export function getCurrentMonthWib(now = new Date()) {
  return getTodayWib(now).slice(0, 7);
}

/**
 * Convert an inclusive WIB calendar date range [fromYmd, toYmd] into
 * half-open [start, endExclusive) UTC and WIB ISO timestamps for DB querying.
 */
export function wibDateRangeToUtcBounds(fromYmd, toYmd) {
  const from = parseYmdParts(fromYmd);
  const to = parseYmdParts(toYmd);
  if (!from || !to || fromYmd > toYmd) {
    throw new RangeError("Rentang tanggal WIB tidak valid.");
  }

  const endNextYmd = addDaysToYmd(toYmd, 1);
  const endNext = parseYmdParts(endNextYmd);

  const startUtcMs = Date.UTC(from.year, from.month - 1, from.day, 0, 0, 0, 0) - WIB_OFFSET_MS;
  const endExclusiveUtcMs =
    Date.UTC(endNext.year, endNext.month - 1, endNext.day, 0, 0, 0, 0) - WIB_OFFSET_MS;

  return {
    fromWib: fromYmd,
    toWib: toYmd,
    rangeStartWibIso: `${fromYmd}T00:00:00${WIB_OFFSET_SUFFIX}`,
    rangeEndExclusiveWibIso: `${endNextYmd}T00:00:00${WIB_OFFSET_SUFFIX}`,
    rangeStartUtcIso: new Date(startUtcMs).toISOString(),
    rangeEndExclusiveUtcIso: new Date(endExclusiveUtcMs).toISOString(),
  };
}

/** Format any timestamp into explicit WIB (UTC+7) fields and Indonesian labels. */
export function formatTimestampInWib(timestampInput) {
  const date = timestampInput instanceof Date ? timestampInput : new Date(timestampInput);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const shifted = new Date(date.getTime() + WIB_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + 1;
  const day = shifted.getUTCDate();
  const hour = shifted.getUTCHours();
  const minute = shifted.getUTCMinutes();
  const second = shifted.getUTCSeconds();

  const dateWib = `${year}-${pad2(month)}-${pad2(day)}`;
  const timeWib = `${pad2(hour)}:${pad2(minute)}`;

  return {
    dateWib,
    timeWib,
    isoWib: `${dateWib}T${timeWib}:${pad2(second)}${WIB_OFFSET_SUFFIX}`,
    labelDateId: `${WEEKDAY_NAMES_ID[shifted.getUTCDay()]}, ${day} ${MONTH_SHORT_ID[month - 1]} ${year}`,
    labelMonthYearId: `${MONTH_NAMES_ID[month - 1]} ${year}`,
  };
}

/** Format a YYYY-MM string as an Indonesian month-year label (e.g. "November 2026"). */
export function formatMonthTitleId(ym) {
  const parts = parseYmParts(ym);
  if (!parts) return ym;
  return `${MONTH_NAMES_ID[parts.month - 1]} ${parts.year}`;
}

/** Format a YYYY-MM-DD WIB date string as "Kamis, 19 Nov 2026". */
export function formatYmdLabelId(ymd) {
  const parts = parseYmdParts(ymd);
  if (!parts) return ymd;
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  return `${WEEKDAY_NAMES_ID[date.getUTCDay()]}, ${parts.day} ${MONTH_SHORT_ID[parts.month - 1]} ${parts.year}`;
}

/** Build an ISO-8601 timestamp string with explicit +07:00 offset from WIB form inputs. */
export function buildWibIsoTimestamp(ymd, hm) {
  if (!isValidYmd(ymd) || !isValidHm(hm)) {
    throw new RangeError("Tanggal atau jam WIB tidak valid.");
  }
  return `${ymd}T${hm}:00${WIB_OFFSET_SUFFIX}`;
}

/**
 * Build the 35- or 42-cell month grid for a YYYY-MM month.
 * weekStartsOn: 1 for Monday (default), 0 for Sunday.
 */
export function buildMonthGridDays(ym, { todayWib, weekStartsOn = 1 } = {}) {
  const parts = parseYmParts(ym);
  if (!parts) {
    throw new RangeError(`Bulan tidak valid: ${ym}`);
  }

  const { fromWib, toWib } = getMonthRangeWib(ym);
  const firstDateUtc = new Date(Date.UTC(parts.year, parts.month - 1, 1));
  const lastDateUtc = new Date(Date.UTC(parts.year, parts.month, 0));

  const leadingDays = (firstDateUtc.getUTCDay() - weekStartsOn + 7) % 7;
  const totalVisibleDays = Math.ceil((leadingDays + lastDateUtc.getUTCDate()) / 7) * 7;
  const gridStartYmd = addDaysToYmd(fromWib, -leadingDays);
  const gridEndYmd = addDaysToYmd(gridStartYmd, totalVisibleDays - 1);

  const cells = [];
  for (let i = 0; i < totalVisibleDays; i += 1) {
    const ymd = addDaysToYmd(gridStartYmd, i);
    const cellParts = parseYmdParts(ymd);
    cells.push({
      ymd,
      dayNumber: cellParts.day,
      inCurrentMonth: ymd >= fromWib && ymd <= toWib,
      isTodayWib: Boolean(todayWib && ymd === todayWib),
    });
  }

  return {
    month: ym,
    monthFromWib: fromWib,
    monthToWib: toWib,
    gridFromWib: gridStartYmd,
    gridToWib: gridEndYmd,
    cells,
  };
}
