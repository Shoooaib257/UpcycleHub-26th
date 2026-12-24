import { lazy, Suspense, useEffect, type ReactNode } from "react";
import { Navigate, Route, Routes, useLocation, useNavigationType } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import TabBar, { useTabBar } from "@/components/TabBar";
import { Loading } from "@/components/states";
import { useAuth, useSignInUrl } from "@/context/auth";
import Home from "@/pages/Home";
// Not split off: a photo can only fly to a page that renders at once.
import Product from "@/pages/Product";

const About = lazy(() => import("@/pages/About"));
const Browse = lazy(() => import("@/pages/Browse"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Help = lazy(() => import("@/pages/Help"));
const ListingForm = lazy(() => import("@/pages/ListingForm"));
const Member = lazy(() => import("@/pages/Member"));
const Messages = lazy(() => import("@/pages/Messages"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const Privacy = lazy(() => import("@/pages/Privacy"));
const Saved = lazy(() => import("@/pages/Saved"));
const Settings = lazy(() => import("@/pages/Settings"));
const SignIn = lazy(() => import("@/pages/SignIn"));
const Terms = lazy(() => import("@/pages/Terms"));

function Private({ children }: { children: ReactNode }) {
  const { isLoaded, userId } = useAuth();
  const signInUrl = useSignInUrl();
  if (!isLoaded) return <Loading />;
  return userId ? children : <Navigate to={signInUrl} replace />;
}

function MyProfile() {
  const { userId } = useAuth();
  return <Navigate to={`/members/${userId}`} replace />;
}

export default function App() {
  const { pathname } = useLocation();
  const how = useNavigationType();
  const tabs = useTabBar();
  // Going back keeps your place, so a photo can fly home to its card.
  useEffect(() => { if (how !== "POP") window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className={tabs ? "flex min-h-screen flex-col pb-16 md:pb-0" : "flex min-h-screen flex-col"}>
      <a href="#main" className="sr-only z-50 rounded-lg bg-card px-4 py-2 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <Header />
      <main id="main" className="flex flex-1 flex-col">
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/browse" element={<Browse />} />
            <Route path="/product/:id" element={<Product />} />
            <Route path="/members/:id" element={<Member />} />
            <Route path="/dashboard" element={<Private><Dashboard /></Private>} />
            <Route path="/add-product" element={<Private><ListingForm key="new" /></Private>} />
            <Route path="/edit-product/:id" element={<Private><ListingForm key="edit" /></Private>} />
            <Route path="/saved" element={<Private><Saved /></Private>} />
            <Route path="/messages/:id?" element={<Private><Messages /></Private>} />
            <Route path="/profile" element={<Private><MyProfile /></Private>} />
            <Route path="/settings" element={<Private><Settings /></Private>} />
            <Route path="/sign-in/*" element={<SignIn />} />
            <Route path="/sign-up/*" element={<SignIn signUp />} />
            <Route path="/about" element={<About />} />
            <Route path="/faq" element={<Help />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/auth/*" element={<Navigate to="/sign-in" replace />} />
            <Route path="/contact" element={<Navigate to="/faq" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <TabBar />
      <Toaster />
    </div>
  );
}
