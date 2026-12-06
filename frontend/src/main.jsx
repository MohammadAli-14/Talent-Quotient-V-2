import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { ClerkProvider } from "@clerk/clerk-react";
import { BrowserRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// Import your Publishable Key
const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const API_URL = import.meta.env.VITE_API_URL;
const STREAM_API_KEY = import.meta.env.VITE_STREAM_API_KEY;

// Validate environment variables
if (!PUBLISHABLE_KEY) {
  if (import.meta.env.DEV) console.error("❌ Missing Clerk Publishable Key");
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY environment variable");
}

if (!API_URL) {
  if (import.meta.env.DEV) console.error("❌ Missing API URL");
  throw new Error("Missing VITE_API_URL environment variable");
}

if (!STREAM_API_KEY) {
  if (import.meta.env.DEV) console.error("❌ Missing Stream API Key");
  throw new Error("Missing VITE_STREAM_API_KEY environment variable");
}

if (import.meta.env.DEV) {
  console.log("✅ Environment variables loaded:");
  console.log("   - VITE_API_URL:", API_URL);
  console.log("   - VITE_CLERK_PUBLISHABLE_KEY:", PUBLISHABLE_KEY ? "Loaded" : "Missing");
  console.log("   - VITE_STREAM_API_KEY:", STREAM_API_KEY ? "Loaded" : "Missing");
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <ClerkProvider publishableKey={PUBLISHABLE_KEY}>
          <App />
        </ClerkProvider>
      </QueryClientProvider>
    </BrowserRouter>
  </StrictMode>
);
