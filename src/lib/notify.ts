import "server-only";
import type { Booking, Review } from "@prisma/client";
import { sendEmailSafe, type EmailAttachment } from "./email";
import { formatPrice, whatsappLink } from "./format";
import { buildIcs, googleCalendarLink } from "./ics";
import { prisma } from "./prisma";
import { getSettings, siteUrl, type Settings } from "./settings";
import { formatDateLong, formatDateShort, formatTime, formatTimeRange } from "./time";

// ---------------------------------------------------------------------------
// Tiny HTML email kit (inline styles — email clients ignore stylesheets)

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function button(href: string, label: string, primary = true) {
  const style = primary
    ? "background:#1D2621;color:#ffffff;border:1px solid #1D2621"
    : "background:#ffffff;color:#1D2621;border:1px solid #CFC8BC";
  return `<a href="${esc(href)}" style="${style};display:inline-block;padding:11px 18px;margin:0 8px 8px 0;border-radius:2px;font-size:14px;text-decoration:none;font-weight:600">${esc(label)}</a>`;
}

function table(rows: [string, string][]) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:18px 0">${rows
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:9px 0;border-bottom:1px solid #EEE9E0;color:#7A7F7B;font-size:13px;width:120px;vertical-align:top">${esc(k)}</td><td style="padding:9px 0;border-bottom:1px solid #EEE9E0;font-size:15px;color:#1D2621">${v}</td></tr>`,
    )
    .join("")}</table>`;
}

function layout(settings: Settings, heading: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#F4F1EB;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#1D2621">
<div style="max-width:560px;margin:0 auto;padding:28px 18px">
  <div style="font-family:Georgia,'Times New Roman',serif;font-size:20px;margin-bottom:18px">${esc(settings.businessName)}</div>
  <div style="background:#ffffff;border:1px solid #E7E2D8;padding:28px 24px">
    <h1 style="font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:26px;line-height:1.25;margin:0 0 12px">${esc(heading)}</h1>
    ${body}
  </div>
  <p style="font-size:12px;color:#8A8F8B;margin-top:16px">${esc(settings.businessName)}${settings.locationArea ? ` · ${esc(settings.locationArea)}` : ""}</p>
</div></body></html>`;
}

const p = (html: string) => `<p style="font-size:15px;line-height:1.6;margin:0 0 12px">${html}</p>`;

function textBlock(lines: (string | false | null | undefined)[]) {
  return lines.filter(Boolean).join("\n");
}

// ---------------------------------------------------------------------------

async function ownerEmail(settings: Settings) {
  if (settings.notificationEmail) return settings.notificationEmail;
  const admin = await prisma.adminUser.findFirst({ orderBy: { createdAt: "asc" }, select: { email: true } });
  return admin?.email ?? "";
}

function businessReplyTo(settings: Settings) {
  return settings.email || settings.notificationEmail || undefined;
}

function when(b: Booking) {
  return `${formatDateLong(b.date)}, ${formatTimeRange(b.startMinute, b.endMinute)}`;
}

function icsFor(b: Booking, settings: Settings, forOwner: boolean): EmailAttachment {
  const summary = forOwner ? `${b.serviceName} — ${b.customerName}` : `${b.serviceName} with ${settings.businessName}`;
  const description = forOwner
    ? textBlock([`Phone: ${b.customerPhone}`, b.customerEmail && `Email: ${b.customerEmail}`, b.notes && `Notes: ${b.notes}`, `Ref: ${b.reference}`])
    : textBlock([`Booking ref: ${b.reference}`, `Manage: ${siteUrl()}/booking/${b.manageToken}`]);
  return {
    filename: "appointment.ics",
    contentType: "text/calendar",
    content: buildIcs({
      name: settings.businessName,
      events: [
        {
          uid: `${b.id}@bookings`,
          start: b.startsAt,
          end: b.endsAt,
          summary,
          description,
          location: forOwner ? undefined : settings.locationAddress || settings.locationArea || undefined,
          status: b.status === "CONFIRMED" ? "CONFIRMED" : "TENTATIVE",
        },
      ],
    }),
  };
}

function gcalFor(b: Booking, settings: Settings, forOwner: boolean) {
  return googleCalendarLink({
    title: forOwner ? `${b.serviceName} — ${b.customerName}` : `${b.serviceName} with ${settings.businessName}`,
    date: b.date,
    startMinute: b.startMinute,
    endMinute: b.endMinute,
    details: forOwner
      ? textBlock([`Phone: ${b.customerPhone}`, b.customerEmail && `Email: ${b.customerEmail}`, b.notes && `Notes: ${b.notes}`, `${siteUrl()}/admin/bookings/${b.id}`])
      : `Booking ref ${b.reference}. Manage: ${siteUrl()}/booking/${b.manageToken}`,
    location: forOwner ? undefined : settings.locationAddress || settings.locationArea || undefined,
  });
}

// ---------------------------------------------------------------------------

export async function notifyNewBooking(b: Booking) {
  const settings = await getSettings();
  const owner = await ownerEmail(settings);
  const adminUrl = `${siteUrl()}/admin/bookings/${b.id}`;
  const firstName = b.customerName.split(" ")[0];
  const wa = whatsappLink(b.customerPhone, `Hi ${firstName}, it's ${settings.businessName} about your booking for ${b.serviceName} on ${formatDateShort(b.date)} at ${formatTime(b.startMinute)}.`);

  if (owner) {
    await sendEmailSafe({
      to: owner,
      replyTo: b.customerEmail ?? undefined,
      subject: `New booking request: ${b.serviceName} — ${formatDateShort(b.date)}, ${formatTime(b.startMinute)}`,
      html: layout(
        settings,
        "New booking request",
        p(`<strong>${esc(b.customerName)}</strong> would like to book. It's holding the slot until you confirm or decline.`) +
          table([
            ["Service", esc(`${b.serviceName} · ${formatPrice(b.pricePence, b.priceIsFrom)}`)],
            ["When", esc(when(b))],
            ["Name", esc(b.customerName)],
            ["Phone", `<a href="tel:${esc(b.customerPhone)}" style="color:#1D2621">${esc(b.customerPhone)}</a>`],
            ["Email", b.customerEmail ? `<a href="mailto:${esc(b.customerEmail)}" style="color:#1D2621">${esc(b.customerEmail)}</a>` : ""],
            ["Notes", esc(b.notes).replace(/\n/g, "<br>")],
            ["Ref", esc(b.reference)],
          ]) +
          button(adminUrl, "Confirm or decline") +
          (wa ? button(wa, `WhatsApp ${firstName}`, false) : "") +
          button(gcalFor(b, settings, true), "Add to Google Calendar", false) +
          p(`<span style="font-size:13px;color:#7A7F7B">Reply to this email to message ${esc(firstName)} directly.</span>`),
      ),
      text: textBlock([
        `New booking request from ${b.customerName}`,
        `${b.serviceName} (${formatPrice(b.pricePence, b.priceIsFrom)})`,
        when(b),
        `Phone: ${b.customerPhone}`,
        b.customerEmail && `Email: ${b.customerEmail}`,
        b.notes && `Notes: ${b.notes}`,
        `Ref: ${b.reference}`,
        "",
        `Confirm or decline: ${adminUrl}`,
        wa && `WhatsApp: ${wa}`,
      ]),
      attachments: [icsFor(b, settings, true)],
    });
  }

  if (settings.sendCustomerEmails && b.customerEmail) {
    const manage = `${siteUrl()}/booking/${b.manageToken}`;
    await sendEmailSafe({
      to: b.customerEmail,
      replyTo: businessReplyTo(settings),
      subject: `Booking request received — ${formatDateShort(b.date)}, ${formatTime(b.startMinute)}`,
      html: layout(
        settings,
        `Thanks, ${firstName} — request received`,
        p("Your appointment isn't confirmed just yet. I'll check the details and confirm by email shortly.") +
          table([
            ["Service", esc(`${b.serviceName} · ${formatPrice(b.pricePence, b.priceIsFrom)}`)],
            ["When", esc(when(b))],
            ["Ref", esc(b.reference)],
          ]) +
          button(manage, "View or cancel booking", false),
      ),
      text: textBlock([
        `Thanks ${firstName}, your booking request has been received.`,
        "It isn't confirmed yet — you'll get another email once it is.",
        "",
        `${b.serviceName} (${formatPrice(b.pricePence, b.priceIsFrom)})`,
        when(b),
        `Ref: ${b.reference}`,
        "",
        `View or cancel: ${manage}`,
      ]),
    });
  }
}

export type StatusEmailKind = "confirmed" | "declined" | "cancelled" | "rescheduled";

export async function notifyCustomer(b: Booking, kind: StatusEmailKind, message = "") {
  const settings = await getSettings();
  if (!settings.sendCustomerEmails || !b.customerEmail) return;
  const firstName = b.customerName.split(" ")[0];
  const manage = `${siteUrl()}/booking/${b.manageToken}`;
  const note = message.trim() ? p(`<em>“${esc(message.trim()).replace(/\n/g, "<br>")}”</em>`) : "";
  const noteText = message.trim() ? `\nMessage: ${message.trim()}\n` : "";
  const location = settings.locationAddress || settings.locationArea;

  const details = table([
    ["Service", esc(`${b.serviceName} · ${formatPrice(b.pricePence, b.priceIsFrom)}`)],
    ["When", esc(when(b))],
    ["Where", kind === "confirmed" || kind === "rescheduled" ? esc(location).replace(/\n/g, "<br>") : ""],
    ["Ref", esc(b.reference)],
  ]);

  const content: Record<StatusEmailKind, { subject: string; heading: string; html: string; text: string; ics: boolean }> = {
    confirmed: {
      subject: `Confirmed: ${b.serviceName} — ${formatDateShort(b.date)}, ${formatTime(b.startMinute)}`,
      heading: `You're booked in, ${firstName}!`,
      html: p("Your appointment is confirmed. See you soon!") + note + details + button(gcalFor(b, settings, false), "Add to Google Calendar") + button(manage, "View booking", false),
      text: textBlock([`You're booked in, ${firstName}!`, noteText, `${b.serviceName}`, when(b), location && `Where: ${location}`, `Ref: ${b.reference}`, "", `View booking: ${manage}`]),
      ics: true,
    },
    rescheduled: {
      subject: `Appointment moved: ${b.serviceName} — ${formatDateShort(b.date)}, ${formatTime(b.startMinute)}`,
      heading: "Your appointment has moved",
      html: p("Here are your updated appointment details.") + note + details + button(gcalFor(b, settings, false), "Add to Google Calendar") + button(manage, "View booking", false),
      text: textBlock(["Your appointment has moved.", noteText, b.serviceName, when(b), location && `Where: ${location}`, `Ref: ${b.reference}`, "", `View booking: ${manage}`]),
      ics: true,
    },
    declined: {
      subject: `About your booking request for ${formatDateShort(b.date)}`,
      heading: `Sorry, ${firstName}`,
      html: p("Unfortunately I can't do this appointment. Please pick another time — I'd love to see you.") + note + details + button(`${siteUrl()}/book`, "Choose another time"),
      text: textBlock([`Sorry ${firstName}, I can't do this appointment.`, noteText, b.serviceName, when(b), "", `Choose another time: ${siteUrl()}/book`]),
      ics: false,
    },
    cancelled: {
      subject: `Appointment cancelled — ${formatDateShort(b.date)}`,
      heading: "Your appointment has been cancelled",
      html: p("This appointment has been cancelled.") + note + details + button(`${siteUrl()}/book`, "Book again", false),
      text: textBlock(["Your appointment has been cancelled.", noteText, b.serviceName, when(b), "", `Book again: ${siteUrl()}/book`]),
      ics: false,
    },
  };

  const c = content[kind];
  await sendEmailSafe({
    to: b.customerEmail,
    replyTo: businessReplyTo(settings),
    subject: c.subject,
    html: layout(settings, c.heading, c.html),
    text: c.text,
    attachments: c.ics ? [icsFor(b, settings, false)] : undefined,
  });
}

export async function notifyOwnerCustomerCancelled(b: Booking) {
  const settings = await getSettings();
  const owner = await ownerEmail(settings);
  if (!owner) return;
  await sendEmailSafe({
    to: owner,
    replyTo: b.customerEmail ?? undefined,
    subject: `Cancelled by client: ${b.customerName} — ${formatDateShort(b.date)}, ${formatTime(b.startMinute)}`,
    html: layout(
      settings,
      "A client cancelled",
      p(`${esc(b.customerName)} cancelled their appointment. The time is free again.`) +
        table([
          ["Service", esc(b.serviceName)],
          ["When", esc(when(b))],
          ["Phone", esc(b.customerPhone)],
          ["Ref", esc(b.reference)],
        ]) +
        button(`${siteUrl()}/admin/bookings/${b.id}`, "Open booking"),
    ),
    text: textBlock([`${b.customerName} cancelled.`, b.serviceName, when(b), `Phone: ${b.customerPhone}`, `Ref: ${b.reference}`]),
  });
}

export async function notifyNewReview(r: Review) {
  const settings = await getSettings();
  if (!settings.notifyOnNewReview) return;
  const owner = await ownerEmail(settings);
  if (!owner) return;
  await sendEmailSafe({
    to: owner,
    subject: `New ${r.rating}★ review from ${r.name} — waiting for approval`,
    html: layout(
      settings,
      "New review to approve",
      p(`${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)} from <strong>${esc(r.name)}</strong>${r.serviceName ? ` · ${esc(r.serviceName)}` : ""}`) +
        p(`<em>“${esc(r.body).replace(/\n/g, "<br>")}”</em>`) +
        button(`${siteUrl()}/admin/reviews`, "Approve or hide"),
    ),
    text: textBlock([`New ${r.rating}-star review from ${r.name}`, r.body, "", `Approve or hide: ${siteUrl()}/admin/reviews`]),
  });
}

export async function sendReviewRequest(b: Booking) {
  const settings = await getSettings();
  if (!settings.sendReviewRequests || !b.customerEmail) return false;
  const firstName = b.customerName.split(" ")[0];
  const link = `${siteUrl()}/reviews?b=${encodeURIComponent(b.manageToken)}#write`;
  await sendEmailSafe({
    to: b.customerEmail,
    replyTo: businessReplyTo(settings),
    subject: `How was your ${b.serviceName}, ${firstName}?`,
    html: layout(
      settings,
      `Thank you, ${firstName}!`,
      p(`I hope you're loving your ${esc(b.serviceName.toLowerCase())}. If you have a minute, a short review would mean the world and helps other clients find me.`) +
        button(link, "Leave a review"),
    ),
    text: textBlock([`Thank you, ${firstName}!`, `If you have a minute, I'd love a short review: ${link}`]),
  });
  return true;
}
