import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ClerkProvider, useAuth as useClerkAuth } from "@clerk/clerk-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiError, setTokenGetter } from "@/lib/api";

type AuthState = { isLoaded: boolean; userId: string | null; signOut: () => Promise<void> };
const AuthContext = createContext<AuthState | null>(null);

export const useAuth = () => {
  const state = useContext(AuthContext);
  if (!state) throw new Error("useAuth must be used within an auth provider");
  return state;
};

/** Link to sign in that comes back to the current page. */
export function useSignInUrl(to?: string) {
  const { pathname, search } = useLocation();
  return `/sign-in?redirect_url=${encodeURIComponent(to ?? pathname + search)}`;
}

function Session({ children, ...state }: AuthState & { children: ReactNode }) {
  // A fresh cache per account, so nothing private outlives a sign-out.
  const client = useMemo(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failures, error) => failures < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
    },
  }), [state.userId]);
  return (
    <AuthContext.Provider value={state}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </AuthContext.Provider>
  );
}

export function ClerkSession({ publishableKey, children }: { publishableKey: string; children: ReactNode }) {
  const navigate = useNavigate();
  return (
    <ClerkProvider
      publishableKey={publishableKey}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      afterSignOutUrl="/"
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
      appearance={{ variables: { colorPrimary: "#09674a", borderRadius: "0.625rem", fontFamily: "inherit" } }}
    >
      <ClerkBridge>{children}</ClerkBridge>
    </ClerkProvider>
  );
}

function ClerkBridge({ children }: { children: ReactNode }) {
  const { isLoaded, userId, getToken, signOut } = useClerkAuth();
  // Set during render, because children start fetching before a parent effect would run.
  // Until Clerk has loaded, fetch as a visitor: public pages must not wait for it, or go blank when it is blocked.
  setTokenGetter(isLoaded ? () => getToken() : async () => null);
  return <Session isLoaded={isLoaded} userId={userId ?? null} signOut={() => signOut()}>{children}</Session>;
}

const DEMO_KEY = "upcycle-demo-user";

/** Development only: "signs in" as a sample member of the local demo database. */
export function DemoSession({ children }: { children: ReactNode }) {
  const userId = localStorage.getItem(DEMO_KEY);
  setTokenGetter(async () => (userId ? `demo:${userId}` : null));
  return (
    <Session isLoaded userId={userId} signOut={async () => { localStorage.removeItem(DEMO_KEY); location.assign("/"); }}>
      {children}
    </Session>
  );
}

export function demoSignIn(userId: string, to: string) {
  localStorage.setItem(DEMO_KEY, userId);
  location.assign(to);
}
