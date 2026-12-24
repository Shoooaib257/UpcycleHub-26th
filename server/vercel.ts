import { createApp } from "./app";
import { clerkAuth } from "./auth";
import { connect } from "./db";

const { DATABASE_URL, CLERK_SECRET_KEY } = process.env;
if (!DATABASE_URL || !CLERK_SECRET_KEY) throw new Error("Set DATABASE_URL and CLERK_SECRET_KEY in the Vercel project settings");

export default createApp(connect(DATABASE_URL), clerkAuth(CLERK_SECRET_KEY));
