import serverless from "serverless-http";
import { createApp } from "../../server/app";
import { clerkAuth } from "../../server/auth";
import { connect } from "../../server/db";

const { DATABASE_URL, CLERK_SECRET_KEY } = process.env;
if (!DATABASE_URL || !CLERK_SECRET_KEY) throw new Error("Set DATABASE_URL and CLERK_SECRET_KEY in the Netlify site settings");

const run = serverless(createApp(connect(DATABASE_URL), clerkAuth(CLERK_SECRET_KEY)), { binary: ["image/*"] });

export const handler = (event: any, context: any) => {
  // Reached through the /api redirect or directly; Express only knows /api.
  event.path = event.path.replace(/^\/\.netlify\/functions\/api/, "/api");
  return run(event, context);
};
