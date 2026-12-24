import { createClerkClient, verifyToken } from "@clerk/backend";

export type Profile = { name: string; avatarUrl: string | null };

export interface Auth {
  /** Returns the user id behind a bearer token, or null if the token is not valid. */
  verify(token: string): Promise<string | null>;
  /** Returns null when the account no longer exists. */
  profile(userId: string): Promise<Profile | null>;
  remove(userId: string): Promise<void>;
}

export function clerkAuth(secretKey: string, jwtKey?: string): Auth {
  const clerk = createClerkClient({ secretKey });
  return {
    async verify(token) {
      try {
        return (await verifyToken(token, { secretKey, jwtKey })).sub;
      } catch (err) {
        // A bad token is a 401. A wrong secret key or an unreachable Clerk is our fault and must not look like one.
        const reason = (err as { reason?: string }).reason ?? "";
        if (reason === "secret-key-invalid" || (reason.startsWith("jwk-") && reason !== "jwk-kid-mismatch")) throw err;
        // jwk-kid-mismatch here usually means the secret and publishable keys are from different Clerk apps.
        console.warn(`Rejected sign-in token: ${reason || "unreadable"}`);
        return null;
      }
    },
    async profile(userId) {
      try {
        const user = await clerk.users.getUser(userId);
        return { name: user.fullName || user.username || "New member", avatarUrl: user.imageUrl || null };
      } catch (err) {
        if ((err as { status?: number }).status === 404) return null;
        throw err;
      }
    },
    async remove(userId) {
      try {
        await clerk.users.deleteUser(userId);
      } catch (err) {
        if ((err as { status?: number }).status !== 404) throw err;
      }
    },
  };
}
