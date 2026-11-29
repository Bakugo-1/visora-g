"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth, useUser } from "@clerk/nextjs";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

interface AdminOverview {
  metrics: { users: number; universities: number; materials: number; questions: number; posts: number; pendingMaterials: number; pendingReports: number };
  recent: Array<{ id: string; action: string; entityType: string; entityId: string | null; createdAt: string; actorName: string }>;
}
interface MaterialRow { id: string; title: string; status: string; rejectionReason: string | null; createdAt: string; course: { code: string; title: string } | null }
interface ReportRow { id: string; reason: string; description: string | null; status: string; createdAt: string; post: { id: string; content: string; status: string } | null }

const sections = [
  ["Overview", "OV"], ["Universities", "UN"], ["Academic Structure", "AS"],
  ["Learning Materials", "LM"], ["Question Bank", "QB"], ["Community", "CM"],
  ["Users", "US"], ["Roles", "RL"], ["Audit", "AU"],
] as const;

export default function AdminHome() {
  const { getToken, isSignedIn } = useAuth();
  const { user } = useUser();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [materials, setMaterials] = useState<MaterialRow[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("Overview");

  const authorizedFetch = useCallback(async (path: string, init?: RequestInit) => {
    const token = await getToken();
    if (!token) throw new Error("Sign in with an administrator account.");
    const response = await fetch(`${apiUrl}${path}`, { ...init, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...init?.headers }, cache: "no-store" });
    if (!response.ok) throw new Error((await response.json().catch(() => null))?.message || "Administrator request failed.");
    return response.json();
  }, [getToken]);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [overviewData, materialData, reportData] = await Promise.all([
        authorizedFetch("/admin/overview") as Promise<AdminOverview>,
        authorizedFetch("/admin/materials") as Promise<MaterialRow[]>,
        authorizedFetch("/admin/reports") as Promise<ReportRow[]>,
      ]);
      setOverview(overviewData); setMaterials(materialData); setReports(reportData);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load administration data."); }
    finally { setLoading(false); }
  }, [authorizedFetch]);

  useEffect(() => {
    if (isSignedIn) void load();
    else setLoading(false);
  }, [isSignedIn, load]);

  async function updateMaterial(materialId: string, status: "APPROVED" | "REJECTED") {
    const reason = status === "REJECTED" ? window.prompt("Rejection reason") || "Rejected by administrator" : undefined;
    try { await authorizedFetch(`/admin/materials/${materialId}/status`, { method: "PUT", body: JSON.stringify({ status, reason }) }); await load(); }
    catch (reasonError) { setError(reasonError instanceof Error ? reasonError.message : "Could not update material."); }
  }

  async function updateReport(reportId: string, status: "RESOLVED" | "DISMISSED") {
    try { await authorizedFetch(`/admin/reports/${reportId}/status`, { method: "PUT", body: JSON.stringify({ status }) }); await load(); }
    catch (reasonError) { setError(reasonError instanceof Error ? reasonError.message : "Could not update report."); }
  }

  const actorInitials = user?.fullName?.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "AD";

  if (!isSignedIn) {
    return (
      <main className="admin-shell">
        <div className="admin-signin-prompt">
          <h1>Sign in required</h1>
          <p>You must be signed in to access the administration panel.</p>
          <button onClick={() => void (window.location.href = "/sign-in")}>Sign in</button>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand"><span className="admin-mark">V</span><div><strong>Visora</strong><small>Administration</small></div></div>
        <nav className="admin-nav" aria-label="Admin navigation">
          {sections.map(([label, code]) => <button type="button" key={label} className={tab === label ? "active" : ""} onClick={() => setTab(label)}><span className="admin-nav-mark">{code}</span><span>{label}</span></button>)}
        </nav>
        <div className="admin-account"><span className="admin-avatar">{actorInitials}</span><div><strong>{user?.fullName || "Administrator"}</strong><small>Platform admin</small></div></div>
      </aside>

      <section className="admin-main" id="admin-main-content">
        <header className="admin-topbar">
          <button type="button" className="admin-search" aria-label="Search administration"><span>⌕</span><span>Search users, materials, questions…</span><kbd>Ctrl K</kbd></button>
          <div className="admin-top-actions"><button type="button" className="admin-icon-button" aria-label="Notifications">◉</button><button type="button" className="admin-profile-button">{actorInitials}</button></div>
        </header>

        <div className="admin-content">
          <header className="admin-page-heading"><div><p className="admin-eyebrow">VISORA ADMINISTRATION</p><h1>{tab === "Overview" ? "Platform overview" : tab}</h1><span>{tab === "Overview" ? "Monitor activity, moderation, and platform health." : `Manage ${tab.toLowerCase()} across Visora.`}</span></div><button type="button" className="admin-primary-button" onClick={load}>{loading ? "Refreshing…" : "Refresh data"}</button></header>

          {error && <div className="admin-alert" role="alert"><strong>Unable to complete the request</strong><p>{error}</p></div>}

          {loading ? <div className="admin-loading"><div /><div /><div /><div /></div> : tab === "Overview" && overview ? (
            <>
              <section className="admin-metrics" aria-label="Platform metrics">
                {[["Users", overview.metrics.users, "Registered accounts"],["Universities", overview.metrics.universities, "Active institutions"],["Materials", overview.metrics.materials, `${overview.metrics.pendingMaterials} awaiting review`],["Questions", overview.metrics.questions, "Published bank items"],["Community posts", overview.metrics.posts, "Visible discussions"],["Reports", overview.metrics.pendingReports, "Pending moderation"]].map(([label, value, detail]) => <article key={label}><div className="admin-metric-head"><span>{String(label).slice(0, 1)}</span><small>Current</small></div><strong>{value}</strong><p>{label}</p><em>{detail}</em></article>)}
              </section>

              <div className="admin-overview-grid">
                <section className="admin-panel"><div className="admin-panel-heading"><div><p className="admin-eyebrow">ACTIVITY</p><h2>Recent audit history</h2></div><button type="button" onClick={() => setTab("Audit")}>View all</button></div>{overview.recent.length ? <div className="admin-audit-list">{overview.recent.slice(0, 6).map((item) => <article key={item.id}><span className="admin-audit-mark">{item.action.slice(0, 1)}</span><div><strong>{item.action.replaceAll("_", " ")}</strong><p>{item.entityType}{item.entityId ? ` · ${item.entityId.slice(0, 8)}…` : ""}</p></div><div className="admin-audit-meta"><strong>{item.actorName}</strong><time>{new Date(item.createdAt).toLocaleString()}</time></div></article>)}</div> : <div className="admin-empty">No audit activity recorded.</div>}</section>

                <aside className="admin-side-panel"><div className="admin-side-accent"><p className="admin-eyebrow">MODERATION</p><h2>Review queue</h2></div><div className="admin-queue-item"><span>LM</span><div><strong>{overview.metrics.pendingMaterials}</strong><p>Materials pending</p></div><button type="button" onClick={() => setTab("Learning Materials")}>Review</button></div><div className="admin-queue-item"><span>CM</span><div><strong>{overview.metrics.pendingReports}</strong><p>Reports pending</p></div><button type="button" onClick={() => setTab("Community")}>Review</button></div></aside>
              </div>
            </>
          ) : tab === "Learning Materials" ? (
            <section className="admin-panel"><div className="admin-panel-heading"><div><p className="admin-eyebrow">CONTENT MODERATION</p><h2>Learning materials</h2></div><span className="admin-count">{materials.length} items</span></div>{materials.length ? <div className="admin-table">{materials.map((item) => <article key={item.id}><span className="admin-row-icon">LM</span><div className="admin-row-main"><strong>{item.title}</strong><p>{item.course ? `${item.course.code} · ${item.course.title}` : "Unassigned course"}</p></div><span className={`admin-status ${item.status.toLowerCase()}`}>{item.status.replaceAll("_", " ")}</span><div className="admin-actions">{item.status === "PENDING_REVIEW" ? <><button type="button" className="approve" onClick={() => updateMaterial(item.id, "APPROVED")}>Approve</button><button type="button" className="reject" onClick={() => updateMaterial(item.id, "REJECTED")}>Reject</button></> : <button type="button" onClick={() => setTab("Learning Materials")}>View</button>}</div></article>)}</div> : <div className="admin-empty">No learning materials available.</div>}</section>
          ) : tab === "Community" ? (
            <section className="admin-panel"><div className="admin-panel-heading"><div><p className="admin-eyebrow">COMMUNITY MODERATION</p><h2>Reported posts</h2></div><span className="admin-count">{reports.length} reports</span></div>{reports.length ? <div className="admin-table">{reports.map((item) => <article key={item.id}><span className="admin-row-icon">CM</span><div className="admin-row-main"><strong>{item.reason}</strong><p>{item.post?.content || item.description || "Reported community item"}</p></div><span className={`admin-status ${item.status.toLowerCase()}`}>{item.status}</span><div className="admin-actions">{item.status === "PENDING" ? <><button type="button" className="approve" onClick={() => updateReport(item.id, "RESOLVED")}>Resolve</button><button type="button" className="reject" onClick={() => updateReport(item.id, "DISMISSED")}>Dismiss</button></> : <span className="admin-complete">Complete</span>}</div></article>)}</div> : <div className="admin-empty">No community reports.</div>}</section>
          ) : (
            <section className="admin-panel admin-placeholder"><span>{String(tab).slice(0, 2).toUpperCase()}</span><div><p className="admin-eyebrow">{tab.toUpperCase()}</p><h2>{tab}</h2><p>Dedicated management tools for this section are ready to connect to their existing API workflows.</p></div></section>
          )}
        </div>
      </section>
    </main>
  );
}
