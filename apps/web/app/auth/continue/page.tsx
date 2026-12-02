"use client";

import { useAuth } from "@clerk/nextjs";
import { useEffect, useState } from "react";

interface ProvisionedUser {
  enrollment?: { status?: string } | null;
}

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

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
        const token = await getToken();
        if (!token) throw new Error("Your session could not be verified. Please sign in again.");

        const response = await fetch(`${apiUrl}/users/provision`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error("We couldn't load your student profile. Please try again.");

        const user = (await response.json()) as ProvisionedUser;
        if (!cancelled) {
          const destination = user.enrollment?.status === "ACTIVE" ? "/home" : "/onboarding";
          window.location.replace(destination);
        }
      } catch (caught) {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "Unable to continue. Please try again.");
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
