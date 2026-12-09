import { z } from "zod";
import { isDateKey } from "./time";

const phone = z
  .string()
  .trim()
  .min(1, "Please add your phone number.")
  .max(30)
  .refine((v) => v.replace(/\D/g, "").length >= 7, "That phone number looks too short.");

export const bookingRequestSchema = z.object({
  serviceId: z.string().min(1, "Please choose a service."),
  date: z.string().refine(isDateKey, "Please choose a date."),
  startMinute: z.number().int().min(0).max(24 * 60),
  name: z.string().trim().min(2, "Please add your name.").max(80),
  email: z.string().trim().max(120).email("Please add a valid email address."),
  phone,
  notes: z.string().trim().max(1000).default(""),
  agreed: z.boolean(),
  website: z.string().max(0).optional(), // honeypot — real people leave it empty
});

export type BookingRequest = z.infer<typeof bookingRequestSchema>;

export const reviewSchema = z.object({
  name: z.string().trim().min(2, "Please add your name.").max(60),
  rating: z.coerce.number().int().min(1, "Please choose a rating.").max(5),
  body: z.string().trim().min(10, "Please write a few words (10+ characters).").max(1500),
  serviceName: z.string().trim().max(100).default(""),
  website: z.string().max(0).optional(),
});

export function firstIssue(error: z.ZodError) {
  return error.issues[0]?.message ?? "Please check the form and try again.";
}
