import { Navigate, useSearchParams } from "react-router-dom";
import { SignIn as ClerkSignIn, SignUp as ClerkSignUp } from "@clerk/clerk-react";
import { Loading } from "@/components/states";
import { Button } from "@/components/ui/button";
import { demoSignIn, useAuth } from "@/context/auth";
import { useTitle } from "@/hooks/use-title";

const DEMO_MEMBERS = [["priya", "Priya", "buys, and sells textiles"], ["maya", "Maya", "builds furniture, has an unread message"], ["tom", "Tom", "repairs electronics"]];

export default function SignIn({ signUp = false }: { signUp?: boolean }) {
  useTitle(signUp ? "Join" : "Sign in");
  const { isLoaded, userId } = useAuth();
  const [params] = useSearchParams();
  const wanted = params.get("redirect_url") ?? "/";
  // Only paths on this site, so the link cannot be used to send people elsewhere.
  const to = /^\/(?![/\\])/.test(wanted) ? wanted : "/";

  if (!isLoaded) return <Loading />;
  if (userId) return <Navigate to={to} replace />;
  return (
    <div className="page flex justify-center py-16">
      {import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ? (
        signUp ? <ClerkSignUp fallbackRedirectUrl={to} signInFallbackRedirectUrl={to} /> : <ClerkSignIn fallbackRedirectUrl={to} signUpFallbackRedirectUrl={to} />
      ) : import.meta.env.DEV && (
        <div className="panel w-full max-w-md p-6">
          <h1 className="text-2xl">Demo sign-in</h1>
          <p className="mt-2 text-muted-foreground">No Clerk keys are set, so pick a sample member. This page does not exist in production.</p>
          <div className="mt-6 grid gap-2">
            {DEMO_MEMBERS.map(([id, name, note]) => (
              <Button key={id} variant="outline" className="h-auto justify-start py-3 text-left" onClick={() => demoSignIn(id, to)}>{name}<span className="font-normal text-muted-foreground">{note}</span></Button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
