import { sql } from "drizzle-orm";
import {
  bigserial, boolean, customType, index, integer, pgSchema, primaryKey, serial, text, timestamp, unique,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer }>({
  dataType: () => "bytea",
  // PGlite returns Uint8Array, node-postgres returns Buffer.
  fromDriver: (value) => Buffer.from(value as Uint8Array),
});

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

// Own schema, so these tables never collide with the older Supabase ones in `public`
// and are not exposed through Supabase's auto-generated REST API.
export const upcycle = pgSchema("upcycle");

export const users = upcycle.table("users", {
  id: text("id").primaryKey(), // Clerk user id
  name: text("name").notNull(),
  avatarUrl: text("avatar_url"),
  bio: text("bio").notNull().default(""),
  location: text("location").notNull().default(""),
  createdAt: createdAt(),
});

export const products = upcycle.table("products", {
  id: serial("id").primaryKey(),
  sellerId: text("seller_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  madeFrom: text("made_from").notNull().default(""),
  description: text("description").notNull(),
  price: integer("price").notNull(), // cents
  category: text("category").notNull(),
  condition: text("condition").notNull(),
  location: text("location").notNull(),
  status: text("status").notNull().default("active"),
  views: integer("views").notNull().default(0),
  createdAt: createdAt(),
}, (t) => [
  index("products_browse_idx").on(t.status, t.createdAt),
  index("products_seller_idx").on(t.sellerId),
]);

// shortcut: images live in Postgres, fine to a few thousand listings; move to object storage past that.
export const productImages = upcycle.table("product_images", {
  id: text("id").primaryKey().default(sql`gen_random_uuid()::text`),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  position: integer("position").notNull(),
  mime: text("mime").notNull(),
  data: bytea("data").notNull(),
}, (t) => [index("product_images_product_idx").on(t.productId, t.position)]);

export const savedItems = upcycle.table("saved_items", {
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
}, (t) => [
  primaryKey({ columns: [t.userId, t.productId] }),
  index("saved_items_product_idx").on(t.productId),
]);

export const conversations = upcycle.table("conversations", {
  id: serial("id").primaryKey(),
  // The chat outlives the listing, so the title is kept alongside a nullable link.
  productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
  productTitle: text("product_title").notNull(),
  buyerId: text("buyer_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  sellerId: text("seller_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  buyerUnread: boolean("buyer_unread").notNull().default(false),
  sellerUnread: boolean("seller_unread").notNull().default(false),
  lastMessage: text("last_message").notNull().default(""),
  lastMessageAt: timestamp("last_message_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: createdAt(),
}, (t) => [
  unique("conversations_product_buyer_key").on(t.productId, t.buyerId),
  index("conversations_buyer_idx").on(t.buyerId),
  index("conversations_seller_idx").on(t.sellerId),
]);

export const messages = upcycle.table("messages", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  conversationId: integer("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  senderId: text("sender_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  createdAt: createdAt(),
}, (t) => [
  index("messages_conversation_idx").on(t.conversationId, t.id),
  index("messages_sender_idx").on(t.senderId, t.createdAt),
]);
