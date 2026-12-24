import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import App from "./App";
import { ClerkSession, DemoSession } from "./context/auth";
import "./index.css";

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      {publishableKey ? (
        <ClerkSession publishableKey={publishableKey}><App /></ClerkSession>
      ) : import.meta.env.DEV ? (
        <DemoSession><App /></DemoSession>
      ) : (
        <p style={{ padding: 32 }}>This site is not set up yet: VITE_CLERK_PUBLISHABLE_KEY was missing when it was built.</p>
      )}
    </BrowserRouter>
  </React.StrictMode>,
);
