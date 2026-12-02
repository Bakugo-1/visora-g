"use client";

import { useAuth } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import { getApiUrl, readApiError } from "../../../lib/api-config";

// API URL is resolved inside the effect so configuration failures are shown in the page.
// If this was a server component, the error would be thrown during module initialization and
// the user would see a blank page or an error page instead of the actual error.

interface ProvisionedUser {
  enrollment?: { status?: string } | null;
}

export default function ContinuePage() {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      window.location.replace("/login");
      return;
    }

    let cancelled = false;
    async function resolveDestination() {
      setError("");
      try {
        const apiUrl = getApiUrl();
        const token = await getToken();
        if (!token) throw new Error("Your session could not be verified. Please sign in again.");

        const response = await fetch(`${apiUrl}/users/provision`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error(await readApiError(response, "We couldn't create or load your student profile"));

        const user = (await response.json()) as ProvisionedUser;
        if (!cancelled) {
          const destination = user.enrollment?.status === "ACTIVE" ? "/home" : "/onboarding";
          window.location.replace(destination);
        }
      } catch (caught) {
        if (!cancelled) {
          if (caught instanceof TypeError) {
            setError("The API could not be reached. Check NEXT_PUBLIC_API_URL and Railway CORS/WEB_ORIGINS, then try again.");
          } else {
            setError(caught instanceof Error ? caught.message : "Unable to continue. Please try again.");
          }
        }
      }
    }

    void resolveDestination();
    return () => {
      cancelled = true;
    };
  }, [getToken, isLoaded, isSignedIn, retry]);

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <section className="card" style={{ width: "min(440px, 100%)", padding: 32, textAlign: "center" }}>
        <img className="app-logo-mark app-logo-mark-large" src="/assets/images/visora.png" alt="Visora" />
        <h1 style={{ margin: "20px 0 8px" }}>{error ? "Couldn't load your account" : "Welcome back"}</h1>
        <p style={{ color: "var(--muted)" }} role={error ? "alert" : undefined}>
          {error || "Taking you to the right place…"}
        </p>
        {error ? (
          <button className="button button-primary" type="button" onClick={() => setRetry((value) => value + 1)}>
            Try again
          </button>
        ) : null}
      </section>
    </main>
  );
}
