// Starter content so the site looks complete on day one. Safe to re-run:
// each section only seeds when that table is empty.
//
//   npm run db:seed
//
// Everything here is sample content for Chelsey to edit in /admin.

import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/password";
import { addDays, startOfWeek, toZoned, weekdayIndex } from "../src/lib/time";

const prisma = new PrismaClient();
const h = (hours: number) => hours * 60;

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.log("• Skipping admin user (set ADMIN_EMAIL and ADMIN_PASSWORD to create one)");
    return;
  }
  if (await prisma.adminUser.findUnique({ where: { email } })) {
    console.log(`• Admin ${email} already exists`);
    return;
  }
  await prisma.adminUser.create({ data: { email, name: "Chelsey", passwordHash: await hashPassword(password) } });
  console.log(`• Created admin login for ${email}`);
}

async function seedSettings() {
  const current = await prisma.siteSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
  // Only fill fields that are still empty, so re-running never overwrites edits.
  await prisma.siteSettings.update({
    where: { id: 1 },
    data: {
      heroImage: current.heroImage ?? "/placeholders/hero.svg",
      aboutImage: current.aboutImage ?? "/placeholders/about.svg",
      aboutBody:
        current.aboutBody ||
        "I've been braiding since I was a teenager, starting with my sisters and cousins and growing into a little business I love.\n\nEvery appointment is one-to-one and unrushed: neat parts, gentle tension, and a style that lasts. I'm also a full-time student, so I open my diary week by week — grab a slot while you can.",
    },
  });
  console.log("• Site settings ready");
}

const CATALOG = [
  {
    name: "Braids",
    headline: "Protective styles, made to last.",
    description: "Prices include a neat, tension-free install. Waist length and extra-small sizes are quoted on request.",
    image: "/placeholders/category-1.svg",
    services: [
      { name: "Knotless Braids", description: "Medium size, mid-back length.", pricePence: 11000, durationMinutes: 300 },
      { name: "Box Braids", description: "Medium size, mid-back length.", pricePence: 10000, durationMinutes: 300 },
      { name: "Goddess Braids", description: "Knotless with curly pieces throughout.", pricePence: 12000, durationMinutes: 300 },
      { name: "Fulani Braids", description: "Cornrows at the front, braids at the back.", pricePence: 12000, durationMinutes: 180 },
      { name: "Boho Knotless", description: "Knotless with human-hair curls.", pricePence: 13000, durationMinutes: 360 },
      { name: "Twists with Extensions", description: "Senegalese or passion twists.", pricePence: 12000, durationMinutes: 240 },
    ],
  },
  {
    name: "Men's Braids",
    headline: "Clean lines, sharp parts.",
    description: "",
    image: "/placeholders/category-2.svg",
    services: [
      { name: "4/5/6 lines without extensions", description: "", pricePence: 3000, durationMinutes: 120, priceIsFrom: false },
      { name: "More lines", description: "", pricePence: 4000, durationMinutes: 180 },
      { name: "Twists with extensions — full head", description: "", pricePence: 7000, durationMinutes: 240 },
      { name: "Twists without extensions — full head", description: "", pricePence: 6000, durationMinutes: 180 },
      { name: "Box braids with extensions — full head", description: "", pricePence: 7000, durationMinutes: 240 },
      { name: "Box braids without extensions — full head", description: "", pricePence: 5000, durationMinutes: 180 },
    ],
  },
  {
    name: "Locs",
    headline: "Care for your locs.",
    description: "",
    image: "/placeholders/category-3.svg",
    services: [
      { name: "Partial locs — root only", description: "", pricePence: 5000, durationMinutes: 120 },
      { name: "Partial locs — tightening & neatening", description: "", pricePence: 7000, durationMinutes: 180 },
      { name: "Traditional locs — root only", description: "", pricePence: 7000, durationMinutes: 180 },
      { name: "Traditional locs — tightening & neatening", description: "", pricePence: 8000, durationMinutes: 180 },
      { name: "Sisterlocks — root only", description: "", pricePence: 15000, durationMinutes: 300, priceIsFrom: false },
      { name: "Sisterlocks — tightening & neatening", description: "", pricePence: 20000, durationMinutes: 360, priceIsFrom: false },
    ],
  },
  {
    name: "Kids (under 10)",
    headline: "Gentle styles for little ones.",
    description: "Breaks are welcome — bring snacks and a tablet!",
    image: "/placeholders/category-4.svg",
    services: [
      { name: "Cornrows without extensions — simple style", description: "", pricePence: 6000, durationMinutes: 180 },
      { name: "Cornrows without extensions — with beads", description: "", pricePence: 8000, durationMinutes: 300 },
      { name: "Cornrows with extensions", description: "", pricePence: 8000, durationMinutes: 240 },
      { name: "Box braids", description: "", pricePence: 9000, durationMinutes: 300 },
      { name: "Knotless", description: "", pricePence: 10000, durationMinutes: 330 },
    ],
  },
  {
    name: "Washing",
    headline: "The ritual before everything else.",
    description: "",
    image: "/placeholders/category-5.svg",
    services: [
      { name: "Wash & Blow-dry", description: "", pricePence: 3000, durationMinutes: 60, priceIsFrom: false },
      { name: "Wash & Set", description: "", pricePence: 4000, durationMinutes: 60, priceIsFrom: false },
      { name: "Deep conditioning treatment", description: "", pricePence: 2500, durationMinutes: 60, priceIsFrom: false },
    ],
  },
];

async function seedCatalog() {
  if (await prisma.serviceCategory.count()) return console.log("• Services already exist");
  for (const [i, c] of CATALOG.entries()) {
    await prisma.serviceCategory.create({
      data: {
        name: c.name,
        slug: c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        headline: c.headline,
        description: c.description,
        image: c.image,
        sortOrder: i * 10,
        services: {
          create: c.services.map((s, j) => ({ ...s, priceIsFrom: "priceIsFrom" in s ? s.priceIsFrom : true, sortOrder: j * 10 })),
        },
      },
    });
  }
  console.log(`• Added ${CATALOG.length} service categories`);
}

async function seedFaqsAndPolicies() {
  if (!(await prisma.faq.count())) {
    const faqs = [
      ["How do I book?", "Choose a service and a time on the Book page. Your slot is held straight away, and I'll confirm by email — usually the same day."],
      ["Do I need to bring my own hair?", "Unless the service says hair is included, please bring your own braiding hair. Not sure how many packs? Message me before your appointment and I'll let you know."],
      ["How should my hair be when I arrive?", "Washed, fully dried, detangled and product-free, please. If you'd like me to wash it, add a wash to your booking notes."],
      ["Can I bring someone with me?", "One guest is fine. For kids' appointments, a parent or guardian must stay."],
      ["What if I'm running late?", "Please message me as soon as you can. After 15 minutes I may need to shorten the style or rebook you."],
      ["How do I cancel or move my appointment?", "Use the link in your booking email to cancel, or message me to move it. Please give at least 48 hours' notice."],
    ];
    await prisma.faq.createMany({ data: faqs.map(([question, answer], i) => ({ question, answer, sortOrder: i * 10 })) });
    console.log("• Added FAQs");
  }
  if (!(await prisma.policy.count())) {
    const policies = [
      ["Booking & confirmation", "Bookings are requests until I confirm them by email. Your time is held for you while I check the details."],
      ["Deposits", "Longer styles may need a deposit to secure your slot. If yours does, I'll send the details when I confirm. Deposits come off the final price."],
      ["Lateness", "Please arrive on time. After 15 minutes late I may need to shorten your style, charge for the time, or rebook you."],
      ["Cancellations & changes", "Please give at least 48 hours' notice to cancel or move an appointment. Late cancellations and no-shows may lose their deposit."],
      ["Hair preparation", "Come with hair washed, dried, detangled and product-free unless you've booked a wash. Extra time spent detangling may be charged."],
      ["Aftercare & fixes", "If anything isn't right, tell me within 3 days and I'll fix it free of charge."],
    ];
    await prisma.policy.createMany({ data: policies.map(([title, body], i) => ({ title, body, sortOrder: i * 10 })) });
    console.log("• Added policies");
  }
}

async function seedGallery() {
  if (await prisma.galleryImage.count()) return console.log("• Gallery already has photos");
  const sizes = [
    [1200, 1500],
    [1600, 1200],
    [1200, 1600],
    [1400, 1400],
    [1200, 1500],
    [1600, 1100],
    [1200, 1500],
    [1500, 1200],
  ];
  const captions = ["Knotless braids", "Cornrows & fade", "Goddess braids", "Parted by hand", "Fulani braids", "Stitch cornrows", "Boho knotless", "Twists"];
  await prisma.galleryImage.createMany({
    data: sizes.map(([width, height], i) => ({
      url: `/placeholders/gallery-${i + 1}.svg`,
      width,
      height,
      caption: captions[i],
      alt: `Placeholder artwork — replace with a photo of ${captions[i].toLowerCase()}`,
      sortOrder: i * 10,
      isFeatured: i < 4,
    })),
  });
  console.log("• Added placeholder gallery images (replace them in Admin → Gallery)");
}

async function seedAvailability() {
  if (await prisma.availabilityTemplate.count()) return console.log("• Availability already set");
  // A student-friendly usual week: weekday evenings + long Saturdays.
  const template = [
    { weekday: 0, startMinute: h(16), endMinute: h(21) },
    { weekday: 2, startMinute: h(16), endMinute: h(21) },
    { weekday: 4, startMinute: h(14), endMinute: h(21) },
    { weekday: 5, startMinute: h(9), endMinute: h(19) },
  ];
  await prisma.availabilityTemplate.createMany({ data: template });

  const today = toZoned(new Date()).date;
  const start = startOfWeek(today);
  const windows = [];
  for (let i = 0; i < 28; i++) {
    const date = addDays(start, i);
    if (date < today) continue;
    for (const t of template.filter((x) => x.weekday === weekdayIndex(date))) windows.push({ date, startMinute: t.startMinute, endMinute: t.endMinute });
  }
  await prisma.availabilityWindow.createMany({ data: windows });
  console.log("• Added a usual week and opened the next 4 weeks");
}

async function seedReviews() {
  if (await prisma.review.count()) return;
  // Pending samples only — they never appear publicly unless approved, and
  // show Chelsey how moderation works.
  await prisma.review.createMany({
    data: [
      { name: "Sample Review", rating: 5, body: "This is an example of a review waiting for approval. Approve it to show it on your site, or delete it.", serviceName: "Knotless Braids" },
      { name: "Example Client", rating: 4, body: "Another example review. Real reviews from your clients will appear here for you to approve.", serviceName: "" },
    ],
  });
  console.log("• Added 2 sample reviews (pending — delete them in Admin → Reviews)");
}

async function main() {
  await seedAdmin();
  await seedSettings();
  await seedCatalog();
  await seedFaqsAndPolicies();
  await seedGallery();
  await seedAvailability();
  await seedReviews();
  console.log("Done.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
