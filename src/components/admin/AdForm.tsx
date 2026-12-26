"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { createAd, updateAd } from "@/actions/ads";
import {
  AD_LINK_LABELS,
  AD_LINK_TYPES,
  AD_PLACEMENT_LABELS,
  AD_PLACEMENTS,
  type AdLinkType,
} from "@/lib/constants/enums";
import { AD_IMAGE_TYPES, AD_MAX_IMAGE_BYTES } from "@/lib/validations/ads";
import { adImageUrl } from "@/lib/ads";
import { FormMessage } from "@/components/ui/FormMessage";
import type { ActionState, Ad } from "@/lib/types";

const MB = Math.round(AD_MAX_IMAGE_BYTES / 1024 / 1024);

/**
 * Create / edit one ad. The link field re-labels itself from the chosen
 * type, because the two are validated differently on the server: a
 * website needs a full URL, a WhatsApp number needs digits only.
 */
export function AdForm({ ad }: { ad?: Ad }) {
  const action = ad ? updateAd : createAd;
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    action,
    {},
  );

  const [linkType, setLinkType] = useState<AdLinkType>(
    ad?.link_type ?? "website",
  );

  return (
    <form action={formAction} className="space-y-5">
      {ad && <input type="hidden" name="adId" value={ad.id} />}

      <FormMessage state={state} />

      <div>
        <label htmlFor="sponsorName" className="label">
          Institute or company name
        </label>
        <input
          id="sponsorName"
          name="sponsorName"
          type="text"
          required
          maxLength={120}
          defaultValue={ad?.sponsor_name ?? ""}
          placeholder="e.g. Technopark Training Institute"
          className="input"
        />
      </div>

      <div>
        <label htmlFor="text" className="label">
          One line of text
        </label>
        <input
          id="text"
          name="text"
          type="text"
          required
          maxLength={160}
          defaultValue={ad?.text ?? ""}
          placeholder="A single sentence shown under your name."
          className="input"
        />
        <p className="mt-1 text-xs text-ink-subtle">Up to 160 characters.</p>
      </div>

      <fieldset>
        <legend className="label">Link type</legend>
        <div className="flex flex-wrap gap-4">
          {AD_LINK_TYPES.map((type) => (
            <label
              key={type}
              className="flex cursor-pointer items-center gap-2 text-sm text-ink"
            >
              <input
                type="radio"
                name="linkType"
                value={type}
                checked={linkType === type}
                onChange={() => setLinkType(type)}
                className="h-4 w-4 accent-accent"
              />
              {AD_LINK_LABELS[type]}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="link" className="label">
          {linkType === "website"
            ? "Website URL"
            : "WhatsApp number (with country code)"}
        </label>
        <input
          id="link"
          name="link"
          type="text"
          required
          maxLength={300}
          defaultValue={ad?.link ?? ""}
          placeholder={
            linkType === "website"
              ? "https://example.com"
              : "916235186239"
          }
          className="input"
        />
        <p className="mt-1 text-xs text-ink-subtle">
          {linkType === "website"
            ? "Must start with http:// or https://."
            : "Digits only, e.g. 916235186239. Opens as a wa.me link."}
        </p>
      </div>

      <div>
        <label htmlFor="placement" className="label">
          Placement
        </label>
        <select
          id="placement"
          name="placement"
          defaultValue={ad?.placement ?? "home_banner"}
          className="input"
        >
          {AD_PLACEMENTS.map((placement) => (
            <option key={placement} value={placement}>
              {AD_PLACEMENT_LABELS[placement]}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="startsOn" className="label">
            Start date
          </label>
          <input
            id="startsOn"
            name="startsOn"
            type="date"
            required
            defaultValue={ad?.starts_on ?? ""}
            className="input"
          />
        </div>
        <div>
          <label htmlFor="endsOn" className="label">
            End date
          </label>
          <input
            id="endsOn"
            name="endsOn"
            type="date"
            required
            defaultValue={ad?.ends_on ?? ""}
            className="input"
          />
        </div>
      </div>

      <div className="rounded-md border border-line/80 bg-surface-muted p-4">
        <label htmlFor="image" className="label">
          Image
        </label>
        <input
          id="image"
          name="image"
          type="file"
          required={!ad}
          accept={AD_IMAGE_TYPES.join(",")}
          className="block w-full text-sm text-ink-muted file:mr-3 file:rounded-md file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-white hover:file:bg-accent-hover"
        />
        <p className="mt-2 text-xs text-ink-subtle">
          PNG, JPEG or WebP, {MB} MB maximum. A wide image works best in the
          banner slots.
        </p>
        {ad && (
          <div className="mt-3 flex items-center gap-3">
            <div className="relative h-12 w-28 shrink-0 overflow-hidden rounded border border-line bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element -- the
                  stored creative is remote and unlisted here only as a
                  thumbnail; the public view uses next/image. */}
              <img
                src={adImageUrl(ad.image_path)}
                alt=""
                className="h-full w-full object-cover"
              />
            </div>
            <p className="text-xs text-ink-subtle">
              Current image. Choosing a new file replaces it.
            </p>
          </div>
        )}
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          name="active"
          defaultChecked={ad?.active ?? true}
          className="h-4 w-4 accent-accent"
        />
        Active (shown on the site while the dates are current)
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending
            ? ad
              ? "Saving…"
              : "Creating…"
            : ad
              ? "Save changes"
              : "Create ad"}
        </button>
        <Link href="/admin/ads" className="btn-secondary">
          Cancel
        </Link>
      </div>
    </form>
  );
}
