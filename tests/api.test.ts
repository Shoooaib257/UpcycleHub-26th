import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as schema from "@shared/schema";
import { createApp } from "../server/app";
import type { Auth } from "../server/auth";
import type { Db } from "../server/db";
import { openLocalDb } from "../server/demo";

const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 7)]);
const photo = { data: JPEG.toString("base64") };
const listing = {
  title: "Rolling table", madeFrom: "a shipping pallet", description: "Planed and oiled", price: 14500,
  category: "Furniture", condition: "Good", location: "Portland, OR", images: [photo],
};

const removed = new Set<string>();
const auth: Auth = {
  verify: async (token) => (token.startsWith("t:") ? token.slice(2) : null),
  profile: async (id) => (removed.has(id) ? null : { name: `${id} test`, avatarUrl: null }),
  remove: async (id) => { removed.add(id); },
};

let app: ReturnType<typeof createApp>;
let pool: pg.Pool | undefined;

beforeAll(async () => {
  // In-memory Postgres by default. TEST_DATABASE_URL runs the same tests on a real, empty server.
  let db: Db;
  if (process.env.TEST_DATABASE_URL) {
    pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL });
    const real = drizzle(pool, { schema });
    await migrate(real, { migrationsFolder: "migrations", migrationsSchema: "upcycle" });
    db = real as unknown as Db;
  } else {
    db = await openLocalDb();
  }
  app = createApp(db, auth);
}, 60_000);
afterAll(() => pool?.end());

type Method = "get" | "post" | "put" | "patch" | "delete";
const call = (user: string | null, method: Method, url: string, body?: object) => {
  const req = request(app)[method](`/api${url}`);
  if (user) req.set("Authorization", `Bearer t:${user}`);
  return body ? req.send(body) : req;
};
const create = async (user: string, fields: object = {}) => {
  const res = await call(user, "post", "/products", { ...listing, ...fields });
  expect(res.status).toBe(201);
  return res.body.id as number;
};

describe("listings", () => {
  it("creates a listing and serves its photo", async () => {
    const id = await create("ana");
    const detail = await call(null, "get", `/products/${id}`);
    expect(detail.body).toMatchObject({ title: "Rolling table", price: 14500, status: "active", seller: { id: "ana", name: "ana test" } });
    const image = await request(app).get(`/api/images/${detail.body.imageIds[0]}`);
    expect(image.headers["content-type"]).toBe("image/jpeg");
    expect(image.body.equals(JPEG)).toBe(true);
  });

  it("rejects signed-out sellers, forged tokens and bad input", async () => {
    expect((await call(null, "post", "/products", listing)).status).toBe(401);
    expect((await request(app).get("/api/me").set("Authorization", "Bearer nope")).status).toBe(401);
    const bad = await call("ana", "post", "/products", { ...listing, title: " ", price: 0 });
    expect(bad.status).toBe(400);
    expect(Object.keys(bad.body.fields).sort()).toEqual(["price", "title"]);
    expect((await call("ana", "post", "/products", { ...listing, images: [] })).status).toBe(400);
  });

  it("rejects files that are not photos, whatever they claim to be", async () => {
    const svg = { data: Buffer.from("<svg onload=alert(1)>").toString("base64") };
    expect((await call("ana", "post", "/products", { ...listing, images: [svg] })).status).toBe(400);
  });

  it("only lets the seller change, close or delete a listing", async () => {
    const id = await create("ana");
    expect((await call("ben", "put", `/products/${id}`, listing)).status).toBe(403);
    expect((await call("ben", "patch", `/products/${id}/status`, { status: "sold" })).status).toBe(403);
    expect((await call("ben", "delete", `/products/${id}`)).status).toBe(403);
    expect((await call("ana", "delete", `/products/${id}`)).status).toBe(204);
    expect((await call(null, "get", `/products/${id}`)).status).toBe(404);
  });

  it("reorders, adds and drops photos on edit, and refuses photos of another listing", async () => {
    const id = await create("ana", { images: [photo, photo] });
    const [first, second] = (await call(null, "get", `/products/${id}`)).body.imageIds;
    expect((await call("ana", "put", `/products/${id}`, { ...listing, title: "New name", images: [{ id: second }, photo] })).status).toBe(200);
    const after = (await call(null, "get", `/products/${id}`)).body;
    expect(after.title).toBe("New name");
    expect(after.imageIds).toHaveLength(2);
    expect(after.imageIds[0]).toBe(second);
    expect(after.imageIds).not.toContain(first);
    const other = await create("ben");
    const theirs = (await call(null, "get", `/products/${other}`)).body.imageIds[0];
    expect((await call("ana", "put", `/products/${id}`, { ...listing, title: "Lost", images: [{ id: theirs }] })).status).toBe(400);
    // The failed edit rolled back completely.
    expect((await call(null, "get", `/products/${id}`)).body).toMatchObject({ title: "New name", imageIds: after.imageIds });
  });

  it("searches, filters, sorts and pages", async () => {
    for (let i = 1; i <= 13; i++) await create("cat", { title: `Lamp ${i}`, madeFrom: "a wine bottle", category: "Electronics", price: i * 100 });
    const page1 = (await call(null, "get", "/products?q=bottle%20lamp&sort=price_asc")).body;
    expect(page1).toMatchObject({ total: 13, pages: 2 });
    expect(page1.products[0]).toMatchObject({ title: "Lamp 1", saved: false });
    expect(page1.products[0].imageId).toBeTruthy();
    expect((await call(null, "get", "/products?q=lamp&sort=price_asc&page=2")).body.products[0].title).toBe("Lamp 13");
    expect((await call(null, "get", "/products?category=Electronics&min=300&max=500")).body.total).toBe(3);
    expect((await call(null, "get", "/products?q=%25")).body.total).toBe(0);
    expect((await call(null, "get", "/products?category=Nope")).status).toBe(400);
  });

  it("hides sold items from browsing but keeps them on the seller's page", async () => {
    const id = await create("dan", { title: "Goneburger" });
    await call("dan", "patch", `/products/${id}/status`, { status: "sold" });
    expect((await call(null, "get", "/products?q=goneburger")).body.total).toBe(0);
    expect((await call(null, "get", "/products?seller=dan")).body.total).toBe(1);
    expect((await call("ben", "post", `/products/${id}/conversation`, { content: "Hi" })).status).toBe(409);
  });

  it("counts views from others, saves and chats, each per listing", async () => {
    const id = await create("eve");
    const quiet = await create("eve", { title: "Quiet" });
    await call(null, "post", `/products/${id}/view`);
    await call("ben", "post", `/products/${id}/view`);
    await call("eve", "post", `/products/${id}/view`);
    await call("ben", "put", `/products/${id}/save`);
    await call("ben", "put", `/products/${id}/save`);
    await call("ben", "post", `/products/${id}/conversation`, { content: "Hi" });
    const mine = (await call("eve", "get", "/me/products")).body;
    expect(mine.find((p: any) => p.id === id)).toMatchObject({ views: 2, saves: 1, chats: 1 });
    expect(mine.find((p: any) => p.id === quiet)).toMatchObject({ views: 0, saves: 0, chats: 0 });
    expect((await call("ben", "get", `/products/${id}`)).body.saved).toBe(true);
    expect((await call("ben", "get", `/products/${quiet}`)).body.saved).toBe(false);
    expect((await call("ben", "get", "/me/saved")).body.map((p: any) => p.id)).toContain(id);
    await call("ben", "delete", `/products/${id}/save`);
    expect((await call("ben", "get", "/me/saved")).body.map((p: any) => p.id)).not.toContain(id);
  });
});

describe("messages", () => {
  it("runs a private chat with unread state", async () => {
    const id = await create("fay");
    expect((await call("fay", "post", `/products/${id}/conversation`, { content: "Me?" })).status).toBe(400);
    const chat = (await call("gus", "post", `/products/${id}/conversation`, { content: "Still there?" })).body.id;
    expect((await call("gus", "post", `/products/${id}/conversation`, { content: "Hello again" })).body.id).toBe(chat);
    expect((await call("fay", "get", "/me")).body.unread).toBe(1);
    expect((await call("gus", "get", "/me")).body.unread).toBe(0);
    await call("fay", "post", `/conversations/${chat}/read`);
    expect((await call("fay", "get", "/me")).body.unread).toBe(0);
    expect((await call("fay", "post", `/conversations/${chat}/messages`, { content: "Yes" })).status).toBe(201);
    const list = (await call("gus", "get", "/conversations")).body;
    expect(list[0]).toMatchObject({ id: chat, unread: true, lastMessage: "Yes", other: { id: "fay" } });
    expect((await call("gus", "get", `/conversations/${chat}/messages`)).body.map((m: any) => m.content)).toEqual(["Still there?", "Hello again", "Yes"]);
    for (const [method, url] of [["get", "messages"], ["post", "messages"], ["post", "read"]] as const) {
      expect((await call("hal", method, `/conversations/${chat}/${url}`, method === "post" ? { content: "x" } : undefined)).status).toBe(404);
    }
    // The chat survives the listing.
    await call("fay", "delete", `/products/${id}`);
    expect((await call("gus", "get", "/conversations")).body[0]).toMatchObject({ id: chat, productId: null, productTitle: "Rolling table" });
  });

  it("slows down floods", async () => {
    const id = await create("fay");
    const chat = (await call("ivy", "post", `/products/${id}/conversation`, { content: "1" })).body.id;
    let last = 0;
    for (let i = 0; i < 20; i++) last = (await call("ivy", "post", `/conversations/${chat}/messages`, { content: "spam" })).status;
    expect(last).toBe(429);
  });
});

describe("accounts", () => {
  it("edits a profile and never accepts extra fields", async () => {
    const res = await call("jo", "patch", "/me", { name: "Jo Park", location: "Boise, ID", bio: "", id: "ana" });
    expect(res.body).toMatchObject({ id: "jo", name: "Jo Park", location: "Boise, ID" });
    expect((await call(null, "get", "/users/jo")).body.name).toBe("Jo Park");
  });

  it("deletes everything with the account, and the old token stops working", async () => {
    const id = await create("kim");
    await call("ben", "post", `/products/${id}/conversation`, { content: "Hi" });
    expect((await call("kim", "delete", "/me")).status).toBe(204);
    expect((await call(null, "get", `/products/${id}`)).status).toBe(404);
    expect((await call(null, "get", "/users/kim")).status).toBe(404);
    expect((await call("kim", "get", "/me")).status).toBe(401);
  });
});

it("answers unknown routes and broken JSON with JSON errors", async () => {
  expect((await call(null, "get", "/nope")).status).toBe(404);
  const broken = await request(app).post("/api/products").set("Content-Type", "application/json").send("{");
  expect(broken.status).toBe(400);
  expect((await call(null, "get", "/products/abc")).status).toBe(404);
});
