import { z } from "zod";
import { requireUser } from "@/lib/auth/requireUser";
import { businessFields } from "@/lib/auth/businessProfile";
import { ApiError, failure, readJson, success, verifyOrigin } from "@/lib/api/errors";

const change = z.object(businessFields).partial().strict()
  .refine(value => Object.keys(value).length > 0, "Tidak ada pengaturan untuk disimpan.");

export async function GET() {
  try {
    const { business } = await requireUser();
    return success(business);
  } catch (error) {
    return failure(error);
  }
}

export async function PATCH(request) {
  try {
    verifyOrigin(request);
    const { supabase, user } = await requireUser();
    const input = change.parse(await readJson(request));
    const { data, error } = await supabase.from("config").update(input)
      .eq("user_id", user.id).select("user_id,name,description,preference").maybeSingle();
    if (error || !data)
      throw new ApiError(503, "SETTINGS_UNAVAILABLE", "Profil usaha belum dapat disimpan. Coba lagi.");
    return success(data);
  } catch (error) {
    return failure(error);
  }
}
