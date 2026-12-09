import type { Metadata } from "next";
import type { Service, ServiceCategory } from "@prisma/client";
import { ArrowDown, ArrowUp, ChevronDown, EyeOff, Plus } from "lucide-react";
import { ImageField } from "@/components/admin/ImageField";
import { Card, PageTitle } from "@/components/admin/server-ui";
import { ActionForm, Field, SubmitButton, Toggle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { formatDuration, formatPrice } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import {
  createCategory,
  createService,
  deleteCategory,
  deleteService,
  moveCategory,
  moveService,
  updateCategory,
  updateService,
} from "./actions";

export const metadata: Metadata = { title: "Services & prices" };

export default async function ServicesAdmin() {
  await requireAdmin();
  const categories = await prisma.serviceCategory.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: { services: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] } },
  });

  return (
    <>
      <PageTitle title="Services & prices" description="Everything on your price list and in the booking form. Changes show on the website straight away." />

      <div className="space-y-6">
        {categories.map((c, i) => (
          <Card key={c.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-2xl">
                  {c.name}
                  {!c.isVisible && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-stone-200 px-2 py-0.5 font-sans text-xs text-stone-700">
                      <EyeOff size={12} /> Hidden
                    </span>
                  )}
                </h2>
                {c.headline && <p className="mt-1 text-sm text-muted">{c.headline}</p>}
              </div>
              <MoveButtons up={i > 0 ? moveCategory.bind(null, c.id, "up") : null} down={i < categories.length - 1 ? moveCategory.bind(null, c.id, "down") : null} />
            </div>

            <ul className="mt-5 divide-y divide-line border-y border-line">
              {c.services.map((s, j) => (
                <li key={s.id} className="flex items-start gap-2">
                  <details className="group min-w-0 flex-1">
                    <summary className="flex cursor-pointer list-none items-center gap-3 py-3.5 pr-2 [&::-webkit-details-marker]:hidden">
                      <ChevronDown size={16} className="shrink-0 text-muted transition-transform group-open:rotate-180" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink">{s.name}</span>
                        <span className="block text-xs text-muted">
                          {formatPrice(s.pricePence, s.priceIsFrom)} · {formatDuration(s.durationMinutes)}
                          {!s.isVisible && " · hidden"}
                          {s.isVisible && !s.isBookable && " · not bookable online"}
                        </span>
                      </span>
                    </summary>
                    <div className="pb-5 pl-7">
                      <ActionForm action={updateService.bind(null, s.id)} className="space-y-4">
                        <ServiceFields s={s} categories={categories} />
                      </ActionForm>
                      <form action={deleteService.bind(null, s.id)} className="mt-3">
                        <SubmitButton className="text-xs text-muted hover:text-red-700" confirmMessage={`Delete “${s.name}”? Past bookings keep their details.`} pendingLabel="Deleting…">
                          Delete service
                        </SubmitButton>
                      </form>
                    </div>
                  </details>
                  <div className="pt-2.5">
                    <MoveButtons up={j > 0 ? moveService.bind(null, s.id, "up") : null} down={j < c.services.length - 1 ? moveService.bind(null, s.id, "down") : null} small />
                  </div>
                </li>
              ))}
            </ul>

            <details className="group mt-4">
              <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-accent hover:bg-accent/10 [&::-webkit-details-marker]:hidden">
                <Plus size={15} /> Add a service to {c.name}
              </summary>
              <div className="mt-3 rounded-md bg-bg p-4">
                <ActionForm action={createService.bind(null, c.id)} submitLabel="Add service" resetOnSuccess className="space-y-4">
                  <ServiceFields />
                </ActionForm>
              </div>
            </details>

            <details className="group mt-2 border-t border-line pt-3">
              <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-muted hover:bg-line/50 hover:text-ink [&::-webkit-details-marker]:hidden">
                <ChevronDown size={15} className="transition-transform group-open:rotate-180" /> Edit category name, photo &amp; visibility
              </summary>
              <div className="mt-3 rounded-md bg-bg p-4">
                <ActionForm action={updateCategory.bind(null, c.id)} className="space-y-4">
                  <CategoryFields c={c} />
                </ActionForm>
                <form action={deleteCategory.bind(null, c.id)} className="mt-4">
                  <SubmitButton className="text-xs text-muted hover:text-red-700" confirmMessage={`Delete the whole “${c.name}” category and its ${c.services.length} services?`} pendingLabel="Deleting…">
                    Delete category
                  </SubmitButton>
                </form>
              </div>
            </details>
          </Card>
        ))}

        <Card title="Add a category" description="e.g. Braids, Cornrows, Locs, Kids, Treatments.">
          <ActionForm action={createCategory} submitLabel="Add category" resetOnSuccess className="space-y-4">
            <CategoryFields />
          </ActionForm>
        </Card>
      </div>
    </>
  );
}

function MoveButtons({ up, down, small }: { up: (() => Promise<void>) | null; down: (() => Promise<void>) | null; small?: boolean }) {
  const cls = `grid place-items-center rounded-md text-muted hover:bg-line/60 hover:text-ink disabled:opacity-20 ${small ? "h-7 w-7" : "h-9 w-9"}`;
  return (
    <div className="flex">
      <form action={up ?? undefined}>
        <button type="submit" disabled={!up} className={cls} aria-label="Move up">
          <ArrowUp size={small ? 14 : 16} />
        </button>
      </form>
      <form action={down ?? undefined}>
        <button type="submit" disabled={!down} className={cls} aria-label="Move down">
          <ArrowDown size={small ? 14 : 16} />
        </button>
      </form>
    </div>
  );
}

function CategoryFields({ c }: { c?: ServiceCategory }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category name">
          <input name="name" required maxLength={60} defaultValue={c?.name} className="field rounded-md" placeholder="Braids" />
        </Field>
        <Field label="Short headline (optional)" hint="Shown above the list, e.g. “Protective styles, made to last.”">
          <input name="headline" maxLength={120} defaultValue={c?.headline} className="field rounded-md" />
        </Field>
      </div>
      <Field label="Description (optional)">
        <textarea name="description" rows={2} maxLength={600} defaultValue={c?.description} className="field rounded-md" />
      </Field>
      <ImageField name="image" defaultValue={c?.image} label="Category photo (optional)" />
      {c && <Toggle name="isVisible" defaultChecked={c.isVisible} label="Show on website" />}
    </>
  );
}

function ServiceFields({ s, categories }: { s?: Service; categories?: { id: string; name: string }[] }) {
  const h = s ? Math.floor(s.durationMinutes / 60) : 2;
  const m = s ? s.durationMinutes % 60 : 0;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Service name">
          <input name="name" required maxLength={100} defaultValue={s?.name} className="field rounded-md" placeholder="Knotless braids (mid-back)" />
        </Field>
        <Field label="Price (£)">
          <div className="flex items-center gap-3">
            <input name="price" required inputMode="decimal" defaultValue={s ? String(s.pricePence / 100) : ""} className="field w-28 rounded-md" placeholder="85" />
            <label className="flex items-center gap-2 text-sm text-muted">
              <input type="checkbox" name="priceIsFrom" defaultChecked={s ? s.priceIsFrom : true} className="h-4 w-4 accent-[var(--c-accent)]" /> Show as “from”
            </label>
          </div>
        </Field>
      </div>
      <Field label="How long it takes" hint="Used to block out the right amount of time in your calendar.">
        <div className="flex items-center gap-2">
          <select name="durH" defaultValue={h} className="field w-auto rounded-md">
            {Array.from({ length: 13 }, (_, i) => (
              <option key={i} value={i}>
                {i} hr{i === 1 ? "" : "s"}
              </option>
            ))}
          </select>
          <select name="durM" defaultValue={m} className="field w-auto rounded-md">
            {[0, 15, 30, 45].map((x) => (
              <option key={x} value={x}>
                {x} min
              </option>
            ))}
          </select>
        </div>
      </Field>
      <Field label="Description (optional)">
        <input name="description" maxLength={400} defaultValue={s?.description} className="field rounded-md" placeholder="Includes hair. Waist length +£20." />
      </Field>
      {s && categories && categories.length > 1 && (
        <Field label="Category">
          <select name="categoryId" defaultValue={s.categoryId} className="field rounded-md">
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
      )}
      {s && (
        <div className="flex flex-wrap gap-6">
          <Toggle name="isVisible" defaultChecked={s.isVisible} label="Show on website" />
          <Toggle name="isBookable" defaultChecked={s.isBookable} label="Bookable online" hint="Off = shown on price list as “Enquire”" />
        </div>
      )}
    </>
  );
}
