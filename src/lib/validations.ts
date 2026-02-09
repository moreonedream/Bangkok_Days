import { z } from "zod";

// ============================================================
// Shared validation schemas
// ============================================================

export const locales = ["en", "ja", "th"] as const;
export type Locale = (typeof locales)[number];

// Translation field schema
export const translationSchema = z.object({
  en: z.string().min(1, "English translation required"),
  ja: z.string().min(1, "Japanese translation required"),
  th: z.string().min(1, "Thai translation required"),
});

// ============================================================
// Place Schemas
// ============================================================

export const createPlaceSchema = z.object({
  slug: z
    .string()
    .min(2)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  categoryId: z.string().min(1),
  areaId: z.string().min(1),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  phone: z.string().optional(),
  website: z.string().optional(),
  googleMapUrl: z.string().optional(),
  businessHours: z.record(z.string(), z.string()).optional(),
  closedDays: z.string().optional(),
  priceRange: z.enum(["BUDGET", "MODERATE", "EXPENSIVE", "LUXURY"]).optional(),
  isNight: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  googlePlaceId: z.string().optional(),
  translations: z.object({
    en: z.object({
      name: z.string().min(1),
      description: z.string().default(""),
      address: z.string().default(""),
    }),
    ja: z.object({
      name: z.string().min(1),
      description: z.string().default(""),
      address: z.string().default(""),
    }),
    th: z.object({
      name: z.string().min(1),
      description: z.string().default(""),
      address: z.string().default(""),
    }),
  }),
  tagIds: z.array(z.string()).optional(),
});

export const updatePlaceSchema = createPlaceSchema.partial();

// ============================================================
// Category Schemas
// ============================================================

export const createCategorySchema = z.object({
  slug: z
    .string()
    .min(2)
    .regex(/^[a-z0-9-]+$/),
  sortOrder: z.number().int().default(0),
  translations: translationSchema,
});

export const updateCategorySchema = createCategorySchema.partial();

// ============================================================
// Area Schemas
// ============================================================

export const createAreaSchema = z.object({
  slug: z
    .string()
    .min(2)
    .regex(/^[a-z0-9-]+$/),
  parentId: z.string().cuid().optional().nullable(),
  sortOrder: z.number().int().default(0),
  translations: translationSchema,
});

export const updateAreaSchema = createAreaSchema.partial();

// ============================================================
// Tag Schemas
// ============================================================

export const createTagSchema = z.object({
  slug: z
    .string()
    .min(2)
    .regex(/^[a-z0-9-]+$/),
  translations: translationSchema,
});

export const updateTagSchema = createTagSchema.partial();

// ============================================================
// Inquiry Schema
// ============================================================

export const createInquirySchema = z.object({
  type: z
    .enum(["GENERAL", "LISTING_REQUEST", "ADVERTISING", "BUG_REPORT"])
    .default("GENERAL"),
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  phone: z.string().optional(),
  message: z.string().min(10, "Message must be at least 10 characters"),
});

// ============================================================
// Admin User Schemas
// ============================================================

export const createAdminSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().min(1),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "EDITOR"]).default("EDITOR"),
});

export const updateAdminSchema = z.object({
  email: z.string().email().optional(),
  password: z.string().min(8).optional(),
  name: z.string().min(1).optional(),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "EDITOR"]).optional(),
  isActive: z.boolean().optional(),
});

// ============================================================
// Auth Schemas
// ============================================================

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, "Password is required"),
});

export const passwordResetSchema = z.object({
  email: z.string().email(),
});

export const passwordUpdateSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8),
});

// ============================================================
// Post Schemas
// ============================================================

export const createPostSchema = z.object({
  slug: z
    .string()
    .min(2)
    .regex(/^[a-z0-9-]+$/),
  type: z.enum(["NEWS", "GUIDE", "SEO_PAGE"]).default("NEWS"),
  coverImage: z.string().optional(),
  isPublished: z.boolean().default(false),
  translations: z.object({
    en: z.object({
      title: z.string().min(1),
      content: z.string().min(1),
      excerpt: z.string().optional(),
    }),
    ja: z.object({
      title: z.string().min(1),
      content: z.string().min(1),
      excerpt: z.string().optional(),
    }),
    th: z.object({
      title: z.string().min(1),
      content: z.string().min(1),
      excerpt: z.string().optional(),
    }),
  }),
});

export const updatePostSchema = createPostSchema.partial();

// ============================================================
// Subscription Schemas
// ============================================================

export const createSubscriptionSchema = z.object({
  placeId: z.string().cuid(),
  planId: z.string().cuid(),
});

export const updateSubscriptionSchema = z.object({
  planId: z.string().cuid().optional(),
  status: z.enum(["ACTIVE", "PAST_DUE", "CANCELED", "TRIALING"]).optional(),
});

// ============================================================
// Pagination & Query helpers
// ============================================================

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(100).default(20),
  locale: z.enum(["en", "ja", "th"]).default("en"),
});

export const placeQuerySchema = paginationSchema.extend({
  category: z.string().optional(),
  area: z.string().optional(),
  tag: z.string().optional(),
  search: z.string().optional(),
  is_night: z.coerce.boolean().optional(),
  is_featured: z.coerce.boolean().optional(),
  price_range: z.enum(["BUDGET", "MODERATE", "EXPENSIVE", "LUXURY"]).optional(),
  sort: z
    .enum(["created", "name", "featured", "price"])
    .default("created"),
});
