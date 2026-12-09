# Hair by Chelsey — booking website

A booking website with a full admin panel for a one-person hair business.
Customers browse prices and the gallery, pick a time, and send a booking
request. Chelsey gets an email straight away, confirms or declines in one tap,
and every booking can sync to her phone's calendar.

**Stack:** Next.js 16 (App Router), Prisma 6, Postgres (Supabase), Tailwind 4,
Resend for email, Supabase Storage for photos. Free tiers cover a business this size.

---

## What's included

### Public site

| Page | What it does |
| --- | --- |
| `/` | Home: hero, about, services preview, gallery preview, reviews, FAQs, "book now" banner. Chelsey can reorder or hide sections. |
| `/services` | Price list by category: price, duration, "Book" link. |
| `/gallery` | Editorial staggered portfolio with a lightbox. |
| `/reviews` | Approved reviews plus a "leave a review" form (moderated). |
| `/faq`, `/policies` | Editable FAQs and booking policies. |
| `/book` | 4-step booking: service → date & time → details → confirm. |
| `/booking/[token]` | The customer's private page: status, add to calendar, cancel. |

### Admin (`/admin`)

- **Dashboard**: requests waiting for a reply (confirm/decline inline), today, this week, and a warning when no times are open for next week.
- **Bookings**: search and filter. Each booking has WhatsApp / call / email buttons, confirm / decline / cancel (with an optional message to the client), move appointment, mark done (sends a review request), no-show, and private notes. She can also add bookings herself (e.g. from Instagram DMs).
- **Calendar**: month view of appointments and open days.
- **My availability**: plan week by week. Nothing is bookable unless she opens it. A "usual week" template can be applied with one click or stamped onto the next N weeks.
- **Services & prices**, **Gallery** (multi-upload, captions, reorder, feature on home page), **Reviews** (approve / hide / feature / add), **FAQs**, **Policies**.
- **Look & content**: every heading and paragraph, hero and about photos, 5 colour palettes plus a custom accent, 3 font pairings, hero layout, home section order.
- **Settings**: booking rules (slot interval, minimum notice, how far ahead, break between clients, cancellation cutoff), notification email, calendar sync link, login and password.

### How the booking rules work

- Chelsey opens blocks of time per date (e.g. Sat 9:00–19:00).
- Start times are offered every *slot interval* (default 1 hour). A service is offered at a time only if the **whole appointment** fits in her open hours and doesn't overlap another booking (plus any break).
- A new online booking is **pending** and holds its slot straight away, so no one else can take it. Declined or cancelled bookings free the slot.
- Double-booking is prevented server-side: every booking write takes a Postgres advisory lock and re-checks availability inside the transaction.
- All times are Europe/London wall-clock times, so daylight-saving changes are handled.

### Notifications and calendar

- **New request → email to Chelsey** with the client's name, phone, email and notes. It includes buttons for *Confirm or decline*, *WhatsApp the client* and *Add to Google Calendar*, plus an `.ics` attachment. Replying to the email goes straight to the client.
- **Client emails**: request received, confirmed (with address and calendar invite), declined, moved, cancelled, and a review request after the appointment.
- **Calendar feed**: Admin → Settings gives her a private iCal link. She subscribes once in Apple or Google Calendar and appointments appear automatically. Apple refreshes in minutes. Google only refreshes subscribed calendars every few hours, which is why every booking email also has an instant "Add to Google Calendar" button.

---

## Local development

```bash
npm install
cp .env.example .env        # then fill in DATABASE_URL, DIRECT_URL, SESSION_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npx prisma migrate deploy   # create tables
npm run db:seed             # starter content + Chelsey's login
npm run dev
```

Open http://localhost:3000 and http://localhost:3000/admin.

Without the Resend or Supabase Storage variables:
- emails are **printed in the terminal** instead of being sent
- uploaded photos are saved to `./uploads`

Other commands: `npm test` (unit tests for slot maths, time zones, iCal, auth, palette contrast), `npm run typecheck`, `npm run lint`.

> **Node version:** Node 20.9+ works. Tailwind is pinned to 4.2.2 because 4.3 needs Node 20.19+. Upgrading Node to 22 LTS lets you unpin it.
>
> **OneDrive:** this folder is inside OneDrive, so syncing `node_modules` and `.next` makes installs and builds very slow. Consider moving the project out of OneDrive, or excluding those folders from sync.

---

## Deploying (Vercel + Supabase, about 20 minutes)

1. **Supabase**: create a project in an EU (London) region.
   - Project Settings → Database → copy the **pooled** connection string (port 6543, add `?pgbouncer=true`) into `DATABASE_URL`, and the **direct / session** one (port 5432) into `DIRECT_URL`.
   - Project Settings → API → copy the project URL to `SUPABASE_URL` and the `service_role` key to `SUPABASE_SERVICE_ROLE_KEY`. A public `media` bucket is created automatically on the first upload.
2. **Run migrations and seed** from your machine, with those values in `.env`:
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```
3. **Resend** (email): sign up, add and verify Chelsey's domain, create an API key.
   Set `RESEND_API_KEY` and `EMAIL_FROM="Hair by Chelsey <bookings@herdomain.co.uk>"`.
   Without a verified domain, Resend can only send to your own address.
4. **Vercel**: import the repo and add every variable from `.env.example`.
   - Set `SITE_URL` to the live URL, e.g. `https://hairbychelsey.co.uk`.
   - Set `SESSION_SECRET` to a long random string: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
5. Deploy, log in at `/admin`, and change the password in Settings.

Reset a forgotten password with: `npm run admin:create -- chelsey@example.com "new-long-password"`

---

## Handing over to Chelsey: first 15 minutes

1. **Settings → Your login**: set her own password.
2. **Settings → Notifications**: the email where booking alerts should go.
3. **Settings → Sync to phone**: tap the link on her iPhone (or add it to Google Calendar).
4. **Look & content**: business name, her photo, about text, contact details, area. The full address is only sent in confirmation emails.
5. **Services & prices**: edit the sample price list.
6. **Gallery**: delete the placeholder artwork and upload real photos. Location data is stripped automatically.
7. **My availability**: set her usual week, then adjust each week around uni.
8. **Reviews**: delete the two sample reviews.

---

## Project layout

```
prisma/schema.prisma        data model (bookings, availability, services, gallery, reviews, settings)
prisma/seed.ts              starter content (idempotent)
src/lib/slots.ts            pure slot calculation (unit tested)
src/lib/availability.ts     availability from the database
src/lib/booking.ts          booking creation with locking
src/lib/notify.ts           all email templates
src/lib/time.ts             Europe/London date helpers (DST-safe)
src/lib/theme.ts            palettes, fonts, contrast checks
src/app/(site)/             public pages + public server actions
src/app/admin/              login + admin panel (each section has its own actions.ts)
src/app/api/availability    free slots per month for the booking calendar
src/app/api/calendar/[token] private iCal feed
src/app/api/admin/upload    image upload (resize → WebP, strips EXIF/GPS)
src/proxy.ts                redirects signed-out visitors away from /admin
```

## Ideas for later

- Deposits via Stripe Checkout when a booking is confirmed
- SMS/WhatsApp notifications (Twilio) on top of email
- Two-way Google Calendar sync (Google API) so personal events block booking times
- Cloudflare Turnstile on the booking and review forms if spam appears
