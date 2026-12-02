import Link from "next/link";
import { SignIn } from "@clerk/nextjs";

export default function AdminSignInPage() {
  return (
    <main className="admin-auth-layout">
      <section className="admin-auth-panel">
        <Link href="/" className="admin-auth-brand" aria-label="Visora admin home">
          <span> <img className="admin-logo-mark" src="/assets/images/visora.png" alt="Visora" /></span>
          <div><strong>Visora</strong><small>Administration</small></div>
        </Link>

        <div className="admin-auth-card">
          <p className="admin-eyebrow">SECURE ADMIN ACCESS</p>
          <h1>Sign in to manage Visora</h1>
          <p>Use your Clerk account and accept an administrator invitation first. You can remain a student and also hold a separate administrator role.</p>
          <SignIn
            forceRedirectUrl="/"
            signUpUrl={undefined}
            appearance={{
              elements: {
                rootBox: "admin-clerk-root",
                card: "admin-clerk-card",
                headerTitle: "admin-clerk-hidden",
                headerSubtitle: "admin-clerk-hidden",
                footer: "admin-clerk-footer",
                formButtonPrimary: "admin-clerk-button",
              },
            }}
          />
        </div>

        <span className="admin-auth-copy">© 2026 Visora · Restricted platform access</span>
      </section>

      <aside className="admin-auth-feature">
        <div className="admin-auth-feature-ring"><i /><i /><i /></div>
        <div>
          <span className="admin-auth-badge">ADMIN WORKSPACE</span>
          <h2>Keep the platform clear, accurate, and safe.</h2>
          <p>Review learning content, moderate community activity, manage academic structures, and maintain platform accountability.</p>
        </div>
      </aside>
    </main>
  );
}
