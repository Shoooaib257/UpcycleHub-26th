import { z } from "zod";

export const CATEGORIES = ["Clothing", "Electronics", "Furniture", "Home Goods", "Photography", "Vintage", "Other"] as const;
export const CONDITIONS = ["New", "Like New", "Excellent", "Good", "Fair", "For Parts"] as const;
export const STATUSES = ["active", "reserved", "sold"] as const;
export const SORTS = ["newest", "price_asc", "price_desc", "popular"] as const;
export const PAGE_SIZE = 12;
export const MAX_IMAGES = 6;
export const MAX_IMAGE_BYTES = 500_000;

const text = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max, `${label} must be ${max} characters or fewer`);

const image = z.union([
  z.object({ id: z.string().min(1).max(64) }), // keep an existing image
  z.object({ data: z.string().max(Math.ceil(MAX_IMAGE_BYTES * 1.4)) }), // new image as base64
]);

export const productInput = z.object({
  title: text("Title", 100),
  madeFrom: z.string().trim().max(80, "Keep this to 80 characters or fewer").default(""),
  description: text("Description", 4000),
  price: z.number().int().min(1, "Price must be more than zero").max(100_000_000, "Price is too high"),
  category: z.enum(CATEGORIES, "Choose a category"),
  condition: z.enum(CONDITIONS, "Choose a condition"),
  location: text("Location", 100),
  images: z.array(image).min(1, "Add at least one photo").max(MAX_IMAGES, `Up to ${MAX_IMAGES} photos`),
});
export type ProductInput = z.input<typeof productInput>;

export const statusInput = z.object({ status: z.enum(STATUSES) });

const paise = z.coerce.number().int().min(0).max(100_000_000).optional();
export const productQuery = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.enum(CATEGORIES).optional(),
  condition: z.enum(CONDITIONS).optional(),
  seller: z.string().max(100).optional(),
  min: paise,
  max: paise,
  sort: z.enum(SORTS).default("newest"),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

export const profileInput = z.object({
  name: text("Name", 60),
  location: z.string().trim().max(100),
  bio: z.string().trim().max(500),
});

export const messageInput = z.object({ content: text("Message", 2000) });

export type Status = (typeof STATUSES)[number];

export type ProductCard = {
  id: number; title: string; madeFrom: string; price: number; category: string; condition: string;
  location: string; status: Status; createdAt: string; imageId: string | null; saved: boolean;
};
export type ProductPage = { products: ProductCard[]; total: number; page: number; pages: number };
export type PublicUser = { id: string; name: string; avatarUrl: string | null; bio: string; location: string; createdAt: string };
export type ProductDetail = Omit<ProductCard, "imageId"> & { description: string; imageIds: string[]; seller: PublicUser };
export type MyProduct = Omit<ProductCard, "saved"> & { views: number; saves: number; chats: number };
export type Me = PublicUser & { unread: number };
export type ConversationSummary = {
  id: number; productId: number | null; productTitle: string; imageId: string | null;
  other: { id: string; name: string; avatarUrl: string | null };
  lastMessage: string; lastMessageAt: string; unread: boolean;
};
export type ChatMessage = { id: number; senderId: string; content: string; createdAt: string };
