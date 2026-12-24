import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import fs from "fs";
import path from "path";
import * as schema from "@shared/schema";
import type { Auth } from "../auth";
import type { Db } from "../db";
import { listings, people } from "./data";

const here = import.meta.dirname;

/** Anyone can claim to be a demo member, so this must only ever be loaded outside production. */
const demoAuth: Auth = {
  verify: async (token) => {
    const id = token.match(/^demo:(\w+)$/)?.[1];
    return people.some((p) => p.id === id) ? id! : null;
  },
  profile: async (id) => {
    const person = people.find((p) => p.id === id);
    return person ? { name: person.name, avatarUrl: null } : null;
  },
  remove: async () => {},
};

/** A local Postgres in a folder (or in memory), migrated, and filled the first time. */
export async function openLocalDb(dir?: string): Promise<Db> {
  if (dir) fs.mkdirSync(dir, { recursive: true });
  const db = drizzle(new PGlite(dir), { schema });
  await migrate(db, { migrationsFolder: path.join(here, "../../migrations"), migrationsSchema: "upcycle" });
  return db as unknown as Db;
}

export async function createDemo(dir: string): Promise<{ db: Db; auth: Auth }> {
  const db = await openLocalDb(dir);
  const [existing] = await db.select({ id: schema.users.id }).from(schema.users).limit(1);
  if (!existing) await seed(db);
  return { db, auth: demoAuth };
}

async function seed(db: Db) {
  const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000);
  await db.insert(schema.users).values(people.map((p) => ({ ...p, createdAt: hoursAgo(24 * 200) })));
  const ids: number[] = [];
  for (const { photo, ageHours, ...listing } of listings) {
    const [{ id }] = await db.insert(schema.products).values({ ...listing, createdAt: hoursAgo(ageHours) }).returning({ id: schema.products.id });
    await db.insert(schema.productImages).values({
      productId: id, position: 0, mime: "image/webp", data: fs.readFileSync(path.join(here, "photos", `${photo}.webp`)),
    });
    ids.push(id);
  }
  const lines = [
    ["priya", "Hi, is the pallet table still available? Would it fit through a 75 cm door?"],
    ["maya", "It is. It's 70 cm wide with the castors on, so yes, on its side."],
    ["priya", "Great. Could I pick it up on Saturday morning?"],
  ];
  const [chat] = await db.insert(schema.conversations).values({
    productId: ids[0], productTitle: listings[0].title, buyerId: "priya", sellerId: "maya",
    sellerUnread: true, lastMessage: lines[2][1], lastMessageAt: hoursAgo(1),
  }).returning();
  await db.insert(schema.messages).values(lines.map(([senderId, content], i) => ({
    conversationId: chat.id, senderId, content, createdAt: hoursAgo(3 - i),
  })));
  await db.insert(schema.savedItems).values([{ userId: "priya", productId: ids[0] }, { userId: "maya", productId: ids[2] }]);
}
