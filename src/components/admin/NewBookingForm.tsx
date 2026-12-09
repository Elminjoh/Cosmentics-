"use client";

import { useState } from "react";
import { createBooking } from "@/app/admin/(panel)/bookings/actions";
import { formatDuration, formatPrice } from "@/lib/format";
import { ActionForm, Field, Toggle } from "./ui";

type Category = { id: string; name: string; services: { id: string; name: string; durationMinutes: number; pricePence: number; priceIsFrom: boolean }[] };

export function NewBookingForm({ categories, defaultDate }: { categories: Category[]; defaultDate: string }) {
  const [serviceId, setServiceId] = useState("");
  const [status, setStatus] = useState("CONFIRMED");

  return (
    <ActionForm action={createBooking} submitLabel="Add booking" className="space-y-6">
      <fieldset className="space-y-4">
        <legend className="mb-3 text-sm font-semibold">Appointment</legend>
        <Field label="Service">
          <select name="serviceId" required value={serviceId} onChange={(e) => setServiceId(e.target.value)} className="field rounded-md">
            <option value="" disabled>
              Choose a service…
            </option>
            {categories.map((c) => (
              <optgroup key={c.id} label={c.name}>
                {c.services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {formatPrice(s.pricePence, s.priceIsFrom)}, {formatDuration(s.durationMinutes)}
                  </option>
                ))}
              </optgroup>
            ))}
            <option value="custom">Something else (custom)…</option>
          </select>
        </Field>
        {serviceId === "custom" && (
          <div className="grid gap-4 rounded-md bg-bg p-4 sm:grid-cols-3">
            <Field label="Service name">
              <input name="customName" required className="field rounded-md" />
            </Field>
            <Field label="Price (£)">
              <input name="customPrice" inputMode="decimal" placeholder="60" className="field rounded-md" />
            </Field>
            <Field label="Length (minutes)">
              <input name="customDuration" type="number" min={15} max={720} step={15} defaultValue={120} required className="field rounded-md" />
            </Field>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date">
            <input type="date" name="date" required defaultValue={defaultDate} className="field rounded-md" />
          </Field>
          <Field label="Start time">
            <input type="time" name="time" required step={900} defaultValue="10:00" className="field rounded-md" />
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-3 text-sm font-semibold">Client</legend>
        <Field label="Name">
          <input name="name" required minLength={2} className="field rounded-md" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone">
            <input name="phone" type="tel" required className="field rounded-md" />
          </Field>
          <Field label="Email (optional)">
            <input name="email" type="email" className="field rounded-md" />
          </Field>
        </div>
        <Field label="Client's notes (optional)">
          <textarea name="notes" rows={2} className="field rounded-md" />
        </Field>
        <Field label="Private notes (optional)">
          <textarea name="adminNotes" rows={2} className="field rounded-md" placeholder="Deposit paid, packs needed…" />
        </Field>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-3 text-sm font-semibold">Status</legend>
        <div className="flex gap-2">
          {[
            ["CONFIRMED", "Confirmed"],
            ["PENDING", "Pencilled in (pending)"],
          ].map(([value, label]) => (
            <label key={value} className={`cursor-pointer rounded-md border px-4 py-2 text-sm ${status === value ? "border-ink bg-ink text-bg" : "border-line"}`}>
              <input type="radio" name="status" value={value} checked={status === value} onChange={() => setStatus(value)} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
        {status === "CONFIRMED" && <Toggle name="notify" defaultChecked label="Email the client a confirmation (if you added their email)" />}
      </fieldset>
    </ActionForm>
  );
}
