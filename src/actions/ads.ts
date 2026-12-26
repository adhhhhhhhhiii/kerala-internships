"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { adImageError, adSchema } from "@/lib/validations/ads";
import { firstMessage } from "@/lib/utils";
import type { ActionState } from "@/lib/types";

/**
 * Ad CRUD. Every export starts with requireRole("admin"), so a
 * non-admin is bounced before any parsing or database work happens.
 * The ads RLS policies re-check is_admin() on every write, so a
 * forgotten guard here still cannot open a hole.
 */

const BUCKET = "ads";

/** Refresh every surface that can show an ad. */
function revalidateAds() {
  revalidatePath("/");
  revalidatePath("/internships");
  revalidatePath("/admin/ads");
}

/**
 * Object path for a new creative: a random name, so an admin-uploaded
 * file can never overwrite another ad's image and the URL is not
 * guessable from the sponsor's name.
 */
function objectPath(file: File): string {
  const ext =
    file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  return `${crypto.randomUUID()}.${ext}`;
}

/** Removes an uploaded object, ignoring failure (it is best-effort cleanup). */
async function removeImage(supabase: SupabaseClient, path: string) {
  await supabase.storage.from(BUCKET).remove([path]);
}

export async function createAd(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole("admin");

  const parsed = adSchema.safeParse({
    sponsorName: formData.get("sponsorName"),
    text: formData.get("text"),
    linkType: formData.get("linkType"),
    link: formData.get("link"),
    placement: formData.get("placement"),
    startsOn: formData.get("startsOn"),
    endsOn: formData.get("endsOn"),
    active: formData.get("active"),
  });
  if (!parsed.success) return { error: firstMessage(parsed.error) };

  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose an image for the ad" };
  }
  const imageError = adImageError(file);
  if (imageError) return { error: imageError };

  const supabase = await createClient();

  // Upload first: storage is the step most likely to fail, and a failed
  // upload must not leave a half-created ad behind.
  const path = objectPath(file);
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { upsert: false, contentType: file.type });
  if (uploadError) {
    return { error: "Could not upload the image. Try a smaller file." };
  }

  const { data, error } = await supabase
    .from("ads")
    .insert({
      sponsor_name: parsed.data.sponsorName,
      image_path: path,
      text: parsed.data.text,
      link_type: parsed.data.linkType,
      link: parsed.data.link,
      placement: parsed.data.placement,
      starts_on: parsed.data.startsOn,
      ends_on: parsed.data.endsOn,
      active: parsed.data.active,
    })
    .select("id");

  if (error || !data || data.length === 0) {
    // Roll the upload back so a failed insert does not orphan a file.
    await removeImage(supabase, path);
    return { error: "Could not save the ad. Try again." };
  }

  revalidateAds();
  redirect("/admin/ads");
}

export async function updateAd(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole("admin");

  const id = parseId(formData.get("adId"));
  if (!id) return { error: "Invalid ad" };

  const parsed = adSchema.safeParse({
    sponsorName: formData.get("sponsorName"),
    text: formData.get("text"),
    linkType: formData.get("linkType"),
    link: formData.get("link"),
    placement: formData.get("placement"),
    startsOn: formData.get("startsOn"),
    endsOn: formData.get("endsOn"),
    active: formData.get("active"),
  });
  if (!parsed.success) return { error: firstMessage(parsed.error) };

  const supabase = await createClient();

  // Read the current row first: RLS lets admins see every ad, so this
  // both confirms the ad exists and gives us the old image to replace.
  const { data: current, error: readError } = await supabase
    .from("ads")
    .select("id, image_path")
    .eq("id", id)
    .maybeSingle();
  if (readError || !current) return { error: "Ad not found" };

  const file = formData.get("image");
  const hasNewImage = file instanceof File && file.size > 0;
  if (hasNewImage) {
    const imageError = adImageError(file);
    if (imageError) return { error: imageError };
  }

  let newPath: string | undefined;
  if (hasNewImage) {
    newPath = objectPath(file as File);
    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(newPath, file as File, {
        upsert: false,
        contentType: (file as File).type,
      });
    if (uploadError) {
      return { error: "Could not upload the image. Try a smaller file." };
    }
  }

  const { error } = await supabase
    .from("ads")
    .update({
      sponsor_name: parsed.data.sponsorName,
      text: parsed.data.text,
      link_type: parsed.data.linkType,
      link: parsed.data.link,
      placement: parsed.data.placement,
      starts_on: parsed.data.startsOn,
      ends_on: parsed.data.endsOn,
      active: parsed.data.active,
      ...(newPath ? { image_path: newPath } : {}),
    })
    .eq("id", id);

  if (error) {
    // Roll the new upload back; the old image is still in place.
    if (newPath) await removeImage(supabase, newPath);
    return { error: "Could not update the ad. Try again." };
  }

  // Only now is the old image unreferenced.
  if (newPath && current.image_path !== newPath) {
    await removeImage(supabase, current.image_path);
  }

  revalidateAds();
  redirect("/admin/ads");
}

/** Pause / resume without leaving the list. */
export async function toggleAd(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole("admin");

  const id = parseId(formData.get("adId"));
  if (!id) return { error: "Invalid ad" };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ads")
    .select("id, active")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return { error: "Ad not found" };

  const { error: updateError } = await supabase
    .from("ads")
    .update({ active: !data.active })
    .eq("id", id);
  if (updateError) return { error: "Could not update the ad. Try again." };

  revalidateAds();
  return { success: data.active ? "Ad paused" : "Ad resumed" };
}

export async function deleteAd(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole("admin");

  const id = parseId(formData.get("adId"));
  if (!id) return { error: "Invalid ad" };

  const supabase = await createClient();

  // Fetch the image path before the row goes â€” after the delete it is
  // the only record of which object to remove.
  const { data: current } = await supabase
    .from("ads")
    .select("id, image_path")
    .eq("id", id)
    .maybeSingle();
  if (!current) return { error: "Ad not found" };

  const { error } = await supabase.from("ads").delete().eq("id", id);
  if (error) return { error: "Could not delete the ad. Try again." };

  // Ad events cascade away with the row; the image is ours to clean up.
  await removeImage(supabase, current.image_path);

  revalidateAds();
  redirect("/admin/ads");
}

/** Shared id parsing: only a real UUID ever reaches a query. */
function parseId(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") return null;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  )
    ? value
    : null;
}
