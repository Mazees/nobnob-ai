import { requireMember } from "@/lib/auth/requireMember";
import { createTikTokImportHandler } from "@/lib/tiktok/importHandler.mjs";

export const maxDuration = 60;
export const POST = createTikTokImportHandler({ requireMember });
