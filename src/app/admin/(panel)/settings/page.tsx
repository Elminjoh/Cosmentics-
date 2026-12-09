import type { Metadata } from "next";
import { CopyField } from "@/components/admin/CopyField";
import { Card, PageTitle } from "@/components/admin/server-ui";
import { ActionForm, Field, Toggle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { emailConfigured } from "@/lib/email";
import { getSettings, siteUrl } from "@/lib/settings";
import { regenerateCalendarToken, saveAccount, saveBookingRules, saveCalendarPrefs, saveNotifications } from "./actions";

export const metadata: Metadata = { title: "Settings" };

function Select({ name, value, options }: { name: string; value: number; options: [number, string][] }) {
  const opts = options.some(([v]) => v === value) ? options : [...options, [value, String(value)] as [number, string]];
  return (
    <select name={name} defaultValue={value} className="field rounded-md">
      {opts.map(([v, label]) => (
        <option key={v} value={v}>
          {label}
        </option>
      ))}
    </select>
  );
}

export default async function SettingsPage() {
  const admin = await requireAdmin();
  const s = await getSettings();
  const feed = `${siteUrl()}/api/calendar/${s.calendarToken}.ics`;
  const webcal = feed.replace(/^https?:\/\//, "webcal://");

  return (
    <>
      <PageTitle title="Settings" />
      <div className="space-y-6">
        <Card id="booking" title="Booking rules" description="How online bookings behave.">
          <ActionForm action={saveBookingRules}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Time slots" hint="How often start times are offered within your open hours.">
                <Select name="slotIntervalMinutes" value={s.slotIntervalMinutes} options={[[30, "Every 30 minutes"], [60, "Every hour"], [90, "Every 1½ hours"], [120, "Every 2 hours"]]} />
              </Field>
              <Field label="Minimum notice" hint="How soon before an appointment clients can book.">
                <Select name="minNoticeHours" value={s.minNoticeHours} options={[[0, "No minimum"], [2, "2 hours"], [12, "12 hours"], [24, "24 hours"], [48, "2 days"], [72, "3 days"], [168, "1 week"]]} />
              </Field>
              <Field label="Book up to" hint="How far ahead the calendar goes.">
                <Select name="maxAdvanceDays" value={s.maxAdvanceDays} options={[[14, "2 weeks ahead"], [28, "4 weeks ahead"], [42, "6 weeks ahead"], [60, "2 months ahead"], [90, "3 months ahead"], [180, "6 months ahead"]]} />
              </Field>
              <Field label="Break between clients">
                <Select name="bufferMinutes" value={s.bufferMinutes} options={[[0, "No break"], [15, "15 minutes"], [30, "30 minutes"], [45, "45 minutes"], [60, "1 hour"]]} />
              </Field>
              <Field label="Clients can cancel online up to">
                <Select name="customerCancelHours" value={s.customerCancelHours} options={[[0, "Any time before"], [12, "12 hours before"], [24, "24 hours before"], [48, "48 hours before"], [72, "72 hours before"]]} />
              </Field>
            </div>
            <Toggle name="requirePolicyAgree" defaultChecked={s.requirePolicyAgree} label="Clients must tick that they've read your policies" />
            <Field label="Message shown after booking">
              <textarea name="bookingSuccessMessage" rows={2} defaultValue={s.bookingSuccessMessage} className="field rounded-md" />
            </Field>
          </ActionForm>
        </Card>

        <Card
          title="Notifications"
          description={
            emailConfigured() ? (
              "You get an email for every new booking request, with the client's details and buttons to confirm or WhatsApp them."
            ) : (
              <span className="text-amber-800">Email sending isn&apos;t switched on yet — ask your developer to add the email settings. Until then, check this admin panel for new bookings.</span>
            )
          }
        >
          <ActionForm action={saveNotifications}>
            <Field label="Send booking alerts to" hint={`Leave blank to use your login email (${admin.email}).`}>
              <input type="email" name="notificationEmail" defaultValue={s.notificationEmail} placeholder={admin.email} className="field rounded-md" />
            </Field>
            <Toggle name="sendCustomerEmails" defaultChecked={s.sendCustomerEmails} label="Email clients" hint="Request received, confirmed, declined, moved and cancelled emails." />
            <Toggle name="sendReviewRequests" defaultChecked={s.sendReviewRequests} label="Ask for a review after appointments" hint="Sent when you mark an appointment as done." />
            <Toggle name="notifyOnNewReview" defaultChecked={s.notifyOnNewReview} label="Email me when someone leaves a review" />
          </ActionForm>
        </Card>

        <Card id="calendar" title="Sync bookings to your phone's calendar" description="Add this private link to your calendar app once, and your appointments will appear there automatically.">
          <CopyField value={feed} label="Copy link" />
          <div className="mt-5 grid gap-4 text-sm md:grid-cols-2">
            <div className="rounded-md bg-bg p-4">
              <p className="font-medium">iPhone / Apple Calendar</p>
              <p className="mt-1 leading-relaxed text-muted">
                On your iPhone, tap{" "}
                <a href={webcal} className="text-accent underline">
                  this link
                </a>{" "}
                and choose Subscribe. Or: Settings → Calendar → Accounts → Add Account → Other → Add Subscribed Calendar, and paste the link. Updates within about 15 minutes.
              </p>
            </div>
            <div className="rounded-md bg-bg p-4">
              <p className="font-medium">Google Calendar</p>
              <p className="mt-1 leading-relaxed text-muted">
                On a computer, open{" "}
                <a href="https://calendar.google.com/calendar/r/settings/addbyurl" target="_blank" rel="noreferrer" className="text-accent underline">
                  Google Calendar → Add from URL
                </a>
                , paste the link and click Add. Google refreshes subscribed calendars every few hours, so each booking email also has an instant “Add to Google Calendar” button.
              </p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-start gap-6 border-t border-line pt-5">
            <ActionForm action={saveCalendarPrefs} className="space-y-3">
              <Toggle name="calendarIncludePending" defaultChecked={s.calendarIncludePending} label="Include requests I haven't confirmed yet" hint="Shown as “[Pending]”." />
            </ActionForm>
            <ActionForm action={regenerateCalendarToken} submitLabel="Create a new private link" className="space-y-2">
              <p className="max-w-xs text-xs text-muted">If you think someone else has your link, make a new one. The old link stops working.</p>
            </ActionForm>
          </div>
        </Card>

        <Card title="Your login">
          <ActionForm action={saveAccount}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Your name">
                <input name="name" defaultValue={admin.name} className="field rounded-md" />
              </Field>
              <Field label="Login email">
                <input name="email" type="email" defaultValue={admin.email} className="field rounded-md" autoComplete="username" />
              </Field>
              <Field label="New password (optional)" hint="At least 10 characters.">
                <input name="newPassword" type="password" autoComplete="new-password" className="field rounded-md" />
              </Field>
              <Field label="Repeat new password">
                <input name="confirmPassword" type="password" autoComplete="new-password" className="field rounded-md" />
              </Field>
            </div>
            <Field label="Current password" hint="Needed to save any change here.">
              <input name="currentPassword" type="password" required autoComplete="current-password" className="field rounded-md sm:max-w-xs" />
            </Field>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
