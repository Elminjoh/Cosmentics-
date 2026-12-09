import type { Metadata } from "next";
import { ImageField } from "@/components/admin/ImageField";
import { SectionOrderField } from "@/components/admin/SectionOrderField";
import { Card, PageTitle } from "@/components/admin/server-ui";
import { ActionForm, Field } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { FONT_PAIRINGS, PALETTES, isHexColor } from "@/lib/theme";
import { saveSite } from "./actions";

export const metadata: Metadata = { title: "Look & content" };

const STAR_HINT = "Wrap words in *asterisks* to show them in your accent colour.";

export default async function SiteAdmin() {
  await requireAdmin();
  const s = await getSettings();

  const text = (name: keyof typeof s, label: string, opts: { hint?: string; rows?: number; placeholder?: string } = {}) => (
    <Field label={label} hint={opts.hint}>
      {opts.rows ? (
        <textarea name={name} rows={opts.rows} defaultValue={String(s[name] ?? "")} placeholder={opts.placeholder} className="field rounded-md" />
      ) : (
        <input name={name} defaultValue={String(s[name] ?? "")} placeholder={opts.placeholder} className="field rounded-md" />
      )}
    </Field>
  );

  return (
    <>
      <PageTitle
        title="Look & content"
        description="Change the words, photos, colours and layout of your website. Each box saves on its own."
        actions={
          <a href="/" target="_blank" className="btn rounded-md border border-line bg-surface px-4 py-2.5 hover:border-ink">
            View website
          </a>
        }
      />

      <div className="space-y-6">
        <Card title="Colours & fonts" description="Pick a look. Every option is designed to stay readable.">
          <ActionForm action={saveSite} className="space-y-7">
            <fieldset>
              <legend className="label">Colour palette</legend>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Object.entries(PALETTES).map(([key, p]) => (
                  <label key={key} className="cursor-pointer">
                    <input type="radio" name="palette" value={key} defaultChecked={s.palette === key} className="peer sr-only" />
                    <span className="block rounded-md border border-line p-3 transition-shadow peer-checked:border-ink peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                      <span className="flex h-14 overflow-hidden rounded" style={{ background: p.bg }}>
                        <span className="flex flex-1 flex-col justify-center px-3">
                          <span style={{ color: p.ink, fontFamily: "var(--font-fraunces)" }} className="text-lg leading-none">
                            Aa <span style={{ color: p.accent }}>journal</span>
                          </span>
                          <span style={{ color: p.muted }} className="mt-1 text-[0.65rem]">
                            Body text
                          </span>
                        </span>
                        <span className="w-6" style={{ background: p.accent }} />
                        <span className="w-6" style={{ background: p.deep }} />
                      </span>
                      <span className="mt-2 block text-sm">{p.label}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="label">Accent colour</legend>
              <label className="flex flex-wrap items-center gap-3 text-sm">
                <input type="checkbox" name="useCustomAccent" defaultChecked={isHexColor(s.accentColor)} className="h-4 w-4 accent-[var(--c-accent)]" />
                Use my own accent colour
                <input type="color" name="accentColor" defaultValue={isHexColor(s.accentColor) ? s.accentColor : PALETTES[s.palette]?.accent ?? "#8A6837"} className="h-9 w-14 cursor-pointer rounded border border-line" />
              </label>
              <p className="mt-1.5 text-xs text-muted">Used for highlights, links and buttons. Leave unticked to use the palette&apos;s colour. Darker shades read best on light palettes.</p>
            </fieldset>

            <fieldset>
              <legend className="label">Fonts</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {Object.entries(FONT_PAIRINGS).map(([key, f]) => (
                  <label key={key} className="cursor-pointer">
                    <input type="radio" name="fontPairing" value={key} defaultChecked={s.fontPairing === key} className="peer sr-only" />
                    <span className="block rounded-md border border-line p-4 peer-checked:border-ink peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                      <span className="block text-2xl" style={{ fontFamily: f.display }}>
                        Braids &amp; beauty
                      </span>
                      <span className="mt-1 block text-sm text-muted" style={{ fontFamily: f.sans }}>
                        {f.label} · {f.sample}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="label">Home page banner style</legend>
              <div className="flex flex-wrap gap-3">
                {[
                  ["split", "Text beside photo"],
                  ["full", "Full-width photo"],
                ].map(([value, label]) => (
                  <label key={value} className="cursor-pointer">
                    <input type="radio" name="heroLayout" value={value} defaultChecked={s.heroLayout === value} className="peer sr-only" />
                    <span className="block rounded-md border border-line px-4 py-2.5 text-sm peer-checked:border-ink peer-checked:bg-ink peer-checked:text-bg">{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </ActionForm>
        </Card>

        <Card title="Home page sections" description="Reorder or hide sections of your home page.">
          <ActionForm action={saveSite}>
            <SectionOrderField order={s.homeSectionOrder} hidden={s.homeSectionHidden} />
          </ActionForm>
        </Card>

        <Card title="Business name & top banner">
          <ActionForm action={saveSite}>
            <div className="grid gap-4 sm:grid-cols-2">
              {text("businessName", "Business name")}
              {text("tagline", "Tagline", { hint: "Shown in the footer and on Google." })}
            </div>
            {text("heroEyebrow", "Small line above the headline", { placeholder: "By appointment only" })}
            {text("heroTitle", "Headline", { hint: STAR_HINT })}
            {text("heroSubtitle", "Intro text", { rows: 2 })}
            {text("heroCtaLabel", "Main button label")}
            <ImageField name="heroImage" defaultValue={s.heroImage} aspect="aspect-[4/5]" label="Banner photo" />
          </ActionForm>
        </Card>

        <Card title="About me">
          <ActionForm action={saveSite}>
            {text("aboutTitle", "Heading", { hint: STAR_HINT })}
            {text("aboutBody", "Your story", { rows: 6, placeholder: "How you started, what you love doing, what clients can expect…" })}
            <ImageField name="aboutImage" defaultValue={s.aboutImage} aspect="aspect-[4/5]" label="Photo of you or your space" />
          </ActionForm>
        </Card>

        <Card title="Page headings" description={STAR_HINT}>
          <ActionForm action={saveSite}>
            <div className="grid gap-4 sm:grid-cols-2">
              {text("servicesTitle", "Services page title")}
              {text("servicesSubtitle", "Services page intro")}
              {text("galleryTitle", "Gallery title")}
              {text("gallerySubtitle", "Gallery intro")}
              {text("reviewsTitle", "Reviews title")}
              {text("reviewsSubtitle", "Reviews intro")}
              {text("bookingTitle", "Booking page title")}
              {text("bookingIntro", "Booking page intro")}
              {text("faqTitle", "FAQs title")}
              {text("policiesTitle", "Policies title")}
              {text("policiesIntro", "Policies intro")}
              {text("ctaTitle", "“Book now” banner title")}
            </div>
            {text("ctaBody", "“Book now” banner text")}
          </ActionForm>
        </Card>

        <Card title="Contact & location">
          <ActionForm action={saveSite}>
            <div className="grid gap-4 sm:grid-cols-2">
              {text("phone", "Phone")}
              {text("email", "Public email")}
              {text("whatsapp", "WhatsApp number", { hint: "Adds a “WhatsApp me” button." })}
              {text("instagram", "Instagram", { placeholder: "@yourhandle" })}
              {text("tiktok", "TikTok", { placeholder: "@yourhandle" })}
              {text("locationArea", "Area (public)", { placeholder: "e.g. Radford, Nottingham", hint: "Shown on the website." })}
            </div>
            {text("locationAddress", "Full address (private)", { rows: 2, hint: "Only sent to clients in their confirmation email — never shown on the website." })}
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
