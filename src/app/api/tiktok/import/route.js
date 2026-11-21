import { requireUser } from "@/lib/auth/requireUser";
import { createTikTokImportHandler } from "@/lib/tiktok/importHandler.mjs";

export const maxDuration = 60;
export const POST = createTikTokImportHandler({ requireUser });
