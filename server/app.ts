import express, { type NextFunction, type Request, type RequestHandler, type Response } from "express";
import { and, asc, count, desc, eq, exists, gt, gte, ilike, inArray, lte, ne, notInArray, or, sql, type SQL } from "drizzle-orm";
import { ZodError } from "zod";
import { conversations, messages, productImages, products, savedItems, users } from "@shared/schema";
import {
  messageInput, PAGE_SIZE, productInput, productQuery, profileInput, statusInput,
} from "@shared/api";
import type { Auth } from "./auth";
import type { Db } from "./db";
import { decodeImage, HttpError } from "./images";

const LISTINGS_PER_DAY = 40;
const MESSAGES_PER_MINUTE = 20;

const publicUser = {
  id: users.id, name: users.name, avatarUrl: users.avatarUrl, bio: users.bio, location: users.location, createdAt: users.createdAt,
};

// Spelled out because Drizzle drops the table name in single-table selects, which would bind to the subquery instead.
const outerProductId = sql.raw('"upcycle"."products"."id"');
const coverId = sql<string | null>`(select i.id from ${productImages} i where i.product_id = ${outerProductId} order by i.position limit 1)`;

const card = {
  id: products.id, title: products.title, madeFrom: products.madeFrom, price: products.price, category: products.category,
  condition: products.condition, location: products.location, status: products.status, createdAt: products.createdAt,
};

const handle = (fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler =>
  (req, res, next) => { fn(req, res).catch(next); };

function intParam(value: string | undefined): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 2_147_483_647) throw new HttpError(404, "Not found");
  return n;
}

export function createApp(db: Db, auth: Auth) {
  const app = express();
  const api = express.Router();
  app.disable("x-powered-by");
  app.use("/api", express.json({ limit: "5mb" }), api);

  const savedBy = (userId: string | null) =>
    userId
      ? sql<boolean>`exists (select 1 from ${savedItems} s where s.product_id = ${outerProductId} and s.user_id = ${userId})`
      : sql<boolean>`false`;

  /** The signed-in user's id, or null. Creates their row on first sight. */
  async function viewer(req: Request): Promise<string | null> {
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    const id = token ? await auth.verify(token) : null;
    if (!id) return null;
    const [known] = await db.select({ id: users.id }).from(users).where(eq(users.id, id));
    if (known) return id;
    const profile = await auth.profile(id);
    if (!profile) return null;
    await db.insert(users).values({ id, name: profile.name.slice(0, 60), avatarUrl: profile.avatarUrl }).onConflictDoNothing();
    return id;
  }

  async function requireUser(req: Request): Promise<string> {
    const id = await viewer(req);
    if (!id) throw new HttpError(401, "Sign in to continue");
    return id;
  }

  async function ownProduct(req: Request) {
    const userId = await requireUser(req);
    const [product] = await db.select().from(products).where(eq(products.id, intParam(req.params.id)));
    if (!product) throw new HttpError(404, "Listing not found");
    if (product.sellerId !== userId) throw new HttpError(403, "This is not your listing");
    return product;
  }

  async function ownConversation(req: Request) {
    const userId = await requireUser(req);
    const [conversation] = await db.select().from(conversations).where(eq(conversations.id, intParam(req.params.id)));
    // Same answer for "missing" and "not yours", so ids cannot be probed.
    if (!conversation || (conversation.buyerId !== userId && conversation.sellerId !== userId)) {
      throw new HttpError(404, "Conversation not found");
    }
    return { userId, conversation, isBuyer: conversation.buyerId === userId };
  }

  async function sendMessage(conversationId: number, senderId: string, senderIsBuyer: boolean, content: string) {
    const [recent] = await db.select({ n: count() }).from(messages)
      .where(and(eq(messages.senderId, senderId), gt(messages.createdAt, sql`now() - interval '1 minute'`)));
    if (recent.n >= MESSAGES_PER_MINUTE) throw new HttpError(429, "You are sending messages too fast. Wait a minute and try again");
    return db.transaction(async (tx) => {
      const [message] = await tx.insert(messages).values({ conversationId, senderId, content })
        .returning({ id: messages.id, senderId: messages.senderId, content: messages.content, createdAt: messages.createdAt });
      await tx.update(conversations).set({
        lastMessage: content.slice(0, 140),
        lastMessageAt: message.createdAt,
        ...(senderIsBuyer ? { sellerUnread: true } : { buyerUnread: true }),
      }).where(eq(conversations.id, conversationId));
      return message;
    });
  }

  api.get("/health", handle(async (_req, res) => {
    await db.execute(sql`select 1`);
    res.json({ ok: true });
  }));

  // Listings

  api.get("/products", handle(async (req, res) => {
    const query = productQuery.parse(req.query);
    const userId = await viewer(req);
    const filters: SQL[] = [];
    // A seller's page also shows what they have sold; browsing shows only what can be bought.
    if (query.seller) filters.push(eq(products.sellerId, query.seller));
    else filters.push(eq(products.status, "active"));
    if (query.category) filters.push(eq(products.category, query.category));
    if (query.condition) filters.push(eq(products.condition, query.condition));
    if (query.min !== undefined) filters.push(gte(products.price, query.min));
    if (query.max !== undefined) filters.push(lte(products.price, query.max));
    // Every word must appear somewhere, so "denim bag" finds "Tote bag" made from denim.
    for (const word of query.q?.split(/\s+/).filter(Boolean) ?? []) {
      const like = `%${word.replace(/[\\%_]/g, "\\$&")}%`;
      filters.push(or(ilike(products.title, like), ilike(products.madeFrom, like), ilike(products.description, like), ilike(products.category, like))!);
    }
    const order = {
      newest: desc(products.createdAt), price_asc: asc(products.price), price_desc: desc(products.price), popular: desc(products.views),
    }[query.sort];
    const where = and(...filters);
    const [[{ total }], rows] = await Promise.all([
      db.select({ total: count() }).from(products).where(where),
      db.select({ ...card, imageId: coverId, saved: savedBy(userId) }).from(products).where(where)
        .orderBy(order, desc(products.id)).limit(PAGE_SIZE).offset((query.page - 1) * PAGE_SIZE),
    ]);
    res.json({ products: rows, total, page: query.page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) });
  }));

  api.get("/products/:id", handle(async (req, res) => {
    const id = intParam(req.params.id);
    const userId = await viewer(req);
    const [[row], images] = await Promise.all([
      db.select({ product: { ...card, description: products.description }, saved: savedBy(userId), seller: publicUser })
        .from(products).innerJoin(users, eq(users.id, products.sellerId)).where(eq(products.id, id)),
      db.select({ id: productImages.id }).from(productImages).where(eq(productImages.productId, id)).orderBy(asc(productImages.position)),
    ]);
    if (!row) throw new HttpError(404, "Listing not found");
    res.json({ ...row.product, saved: row.saved, seller: row.seller, imageIds: images.map((i) => i.id) });
  }));

  api.post("/products", handle(async (req, res) => {
    const userId = await requireUser(req);
    const { images, ...fields } = productInput.parse(req.body);
    const files = images.map((image) => {
      if (!("data" in image)) throw new HttpError(400, "A new listing needs new photos");
      return decodeImage(image.data);
    });
    const [today] = await db.select({ n: count() }).from(products)
      .where(and(eq(products.sellerId, userId), gt(products.createdAt, sql`now() - interval '1 day'`)));
    if (today.n >= LISTINGS_PER_DAY) throw new HttpError(429, `You can add up to ${LISTINGS_PER_DAY} listings a day`);
    const id = await db.transaction(async (tx) => {
      const [product] = await tx.insert(products).values({ ...fields, sellerId: userId }).returning({ id: products.id });
      await tx.insert(productImages).values(files.map((file, position) => ({ ...file, position, productId: product.id })));
      return product.id;
    });
    res.status(201).json({ id });
  }));

  api.put("/products/:id", handle(async (req, res) => {
    const product = await ownProduct(req);
    const { images, ...fields } = productInput.parse(req.body);
    const files = images.map((image) => ("data" in image ? decodeImage(image.data) : image));
    const kept = files.flatMap((file) => ("id" in file ? [file.id] : []));
    await db.transaction(async (tx) => {
      const ofProduct = eq(productImages.productId, product.id);
      await tx.update(products).set(fields).where(eq(products.id, product.id));
      await tx.delete(productImages).where(kept.length ? and(ofProduct, notInArray(productImages.id, kept)) : ofProduct);
      for (const [position, file] of files.entries()) {
        if ("id" in file) {
          const updated = await tx.update(productImages).set({ position }).where(and(ofProduct, eq(productImages.id, file.id))).returning({ id: productImages.id });
          if (!updated.length) throw new HttpError(400, "One of the photos no longer exists. Reload and try again");
        } else {
          await tx.insert(productImages).values({ ...file, position, productId: product.id });
        }
      }
    });
    res.json({ id: product.id });
  }));

  api.patch("/products/:id/status", handle(async (req, res) => {
    const product = await ownProduct(req);
    const { status } = statusInput.parse(req.body);
    await db.update(products).set({ status }).where(eq(products.id, product.id));
    res.json({ status });
  }));

  api.delete("/products/:id", handle(async (req, res) => {
    const product = await ownProduct(req);
    await db.delete(products).where(eq(products.id, product.id));
    res.status(204).end();
  }));

  api.post("/products/:id/view", handle(async (req, res) => {
    const userId = await viewer(req);
    const id = intParam(req.params.id);
    await db.update(products).set({ views: sql`${products.views} + 1` })
      .where(and(eq(products.id, id), userId ? ne(products.sellerId, userId) : undefined));
    res.status(204).end();
  }));

  api.put("/products/:id/save", handle(async (req, res) => {
    const userId = await requireUser(req);
    const productId = intParam(req.params.id);
    const [product] = await db.select({ id: products.id }).from(products).where(eq(products.id, productId));
    if (!product) throw new HttpError(404, "Listing not found");
    await db.insert(savedItems).values({ userId, productId }).onConflictDoNothing();
    res.status(204).end();
  }));

  api.delete("/products/:id/save", handle(async (req, res) => {
    const userId = await requireUser(req);
    await db.delete(savedItems).where(and(eq(savedItems.userId, userId), eq(savedItems.productId, intParam(req.params.id))));
    res.status(204).end();
  }));

  api.get("/images/:id", handle(async (req, res) => {
    const [image] = await db.select({ mime: productImages.mime, data: productImages.data }).from(productImages)
      .where(eq(productImages.id, String(req.params.id)));
    if (!image) throw new HttpError(404, "Image not found");
    // An image id never changes content, so browsers and the CDN can keep it.
    res.set({ "Content-Type": image.mime, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" });
    res.end(image.data);
  }));

  // People

  api.get("/users/:id", handle(async (req, res) => {
    const [user] = await db.select(publicUser).from(users).where(eq(users.id, String(req.params.id)));
    if (!user) throw new HttpError(404, "Member not found");
    res.json(user);
  }));

  api.get("/me", handle(async (req, res) => {
    const userId = await requireUser(req);
    const [[user], [{ unread }]] = await Promise.all([
      db.select(publicUser).from(users).where(eq(users.id, userId)),
      db.select({ unread: count() }).from(conversations).where(or(
        and(eq(conversations.buyerId, userId), eq(conversations.buyerUnread, true)),
        and(eq(conversations.sellerId, userId), eq(conversations.sellerUnread, true)),
      )),
    ]);
    res.json({ ...user, unread });
  }));

  api.patch("/me", handle(async (req, res) => {
    const userId = await requireUser(req);
    const [user] = await db.update(users).set(profileInput.parse(req.body)).where(eq(users.id, userId)).returning(publicUser);
    res.json(user);
  }));

  api.delete("/me", handle(async (req, res) => {
    const userId = await requireUser(req);
    // Sign-in account first: if that fails nothing is lost and the user can retry.
    await auth.remove(userId);
    await db.delete(users).where(eq(users.id, userId));
    res.status(204).end();
  }));

  api.get("/me/products", handle(async (req, res) => {
    const userId = await requireUser(req);
    res.json(await db.select({
      ...card, imageId: coverId, views: products.views,
      saves: sql<number>`(select count(*)::int from ${savedItems} s where s.product_id = ${outerProductId})`,
      chats: sql<number>`(select count(*)::int from ${conversations} c where c.product_id = ${outerProductId})`,
    }).from(products).where(eq(products.sellerId, userId)).orderBy(desc(products.createdAt), desc(products.id)));
  }));

  api.get("/me/saved", handle(async (req, res) => {
    const userId = await requireUser(req);
    res.json(await db.select({ ...card, imageId: coverId, saved: sql<boolean>`true` }).from(savedItems)
      .innerJoin(products, eq(products.id, savedItems.productId)).where(eq(savedItems.userId, userId)).orderBy(desc(savedItems.createdAt)));
  }));

  // Messages

  api.post("/products/:id/conversation", handle(async (req, res) => {
    const userId = await requireUser(req);
    const { content } = messageInput.parse(req.body);
    const [product] = await db.select().from(products).where(eq(products.id, intParam(req.params.id)));
    if (!product) throw new HttpError(404, "Listing not found");
    if (product.sellerId === userId) throw new HttpError(400, "This is your own listing");
    const mine = and(eq(conversations.productId, product.id), eq(conversations.buyerId, userId));
    let [conversation] = await db.select({ id: conversations.id }).from(conversations).where(mine);
    if (!conversation) {
      if (product.status === "sold") throw new HttpError(409, "This item has been sold");
      await db.insert(conversations).values({
        productId: product.id, productTitle: product.title, buyerId: userId, sellerId: product.sellerId,
      }).onConflictDoNothing();
      [conversation] = await db.select({ id: conversations.id }).from(conversations).where(mine);
    }
    await sendMessage(conversation.id, userId, true, content);
    res.status(201).json({ id: conversation.id });
  }));

  api.get("/conversations", handle(async (req, res) => {
    const userId = await requireUser(req);
    const rows = await db.select().from(conversations)
      // A conversation whose first message was refused has nothing to show.
      .where(and(
        or(eq(conversations.buyerId, userId), eq(conversations.sellerId, userId)),
        exists(db.select({ one: sql`1` }).from(messages).where(eq(messages.conversationId, conversations.id))),
      ))
      .orderBy(desc(conversations.lastMessageAt));
    const otherIds = rows.map((c) => (c.buyerId === userId ? c.sellerId : c.buyerId));
    const productIds = rows.flatMap((c) => c.productId ?? []);
    const [people, covers] = await Promise.all([
      otherIds.length ? db.select({ id: users.id, name: users.name, avatarUrl: users.avatarUrl }).from(users).where(inArray(users.id, otherIds)) : [],
      productIds.length ? db.select({ id: products.id, imageId: coverId }).from(products).where(inArray(products.id, productIds)) : [],
    ]);
    const personById = new Map(people.map((p) => [p.id, p]));
    const coverById = new Map(covers.map((c) => [c.id, c.imageId]));
    res.json(rows.flatMap((c, i) => {
      const other = personById.get(otherIds[i]);
      return other ? [{
        id: c.id, productId: c.productId, productTitle: c.productTitle, imageId: coverById.get(c.productId ?? 0) ?? null, other,
        lastMessage: c.lastMessage, lastMessageAt: c.lastMessageAt, unread: c.buyerId === userId ? c.buyerUnread : c.sellerUnread,
      }] : [];
    }));
  }));

  api.get("/conversations/:id/messages", handle(async (req, res) => {
    const { conversation } = await ownConversation(req);
    // shortcut: the latest 300 messages, add paging if chats ever get longer.
    const rows = await db.select({ id: messages.id, senderId: messages.senderId, content: messages.content, createdAt: messages.createdAt })
      .from(messages).where(eq(messages.conversationId, conversation.id)).orderBy(desc(messages.id)).limit(300);
    res.json(rows.reverse());
  }));

  api.post("/conversations/:id/messages", handle(async (req, res) => {
    const { userId, conversation, isBuyer } = await ownConversation(req);
    const { content } = messageInput.parse(req.body);
    res.status(201).json(await sendMessage(conversation.id, userId, isBuyer, content));
  }));

  api.post("/conversations/:id/read", handle(async (req, res) => {
    const { conversation, isBuyer } = await ownConversation(req);
    await db.update(conversations).set(isBuyer ? { buyerUnread: false } : { sellerUnread: false }).where(eq(conversations.id, conversation.id));
    res.status(204).end();
  }));

  api.use((_req, _res, next) => next(new HttpError(404, "Not found")));

  app.use("/api", (err: any, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) {
      const fields = Object.fromEntries(err.issues.map((issue) => [issue.path.join("."), issue.message]));
      return res.status(400).json({ message: err.issues[0]?.message ?? "Invalid data", fields });
    }
    if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
    if (err?.type === "entity.too.large") return res.status(413).json({ message: "The photos are too large in total" });
    if (err?.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid data" });
    console.error(err);
    res.status(500).json({ message: "Something went wrong on our side. Try again" });
  });

  return app;
}
