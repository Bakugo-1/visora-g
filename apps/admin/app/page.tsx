"use client";

import { type FormEvent, useCallback, useEffect, useState } from "react";
import { useAuth, useUser } from "@clerk/nextjs";
import {
  Activity, ArrowUpRight, Bell, BookOpen, Building2, ChevronDown, ClipboardCheck,
  GraduationCap, LayoutDashboard, LifeBuoy, MessageSquare, RefreshCw, Search,
  ShieldCheck, Sparkles, UsersRound,
  type LucideIcon,
} from "lucide-react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

interface AdminOverview {
  metrics: { users: number; universities: number; materials: number; questions: number; posts: number; pendingMaterials: number; pendingReports: number };
  recent: Array<{ id: string; action: string; entityType: string; entityId: string | null; createdAt: string; actorName: string }>;
}
interface MaterialRow { id: string; title: string; status: string; rejectionReason: string | null; createdAt: string; fileUrl: string | null; originalName: string | null; externalUrl: string | null; course: { code: string; title: string } | null }
interface ReportRow { id: string; reason: string; description: string | null; status: string; createdAt: string; post: { id: string; content: string; status: string } | null }

const sections: Array<{ label: string; icon: LucideIcon; group: "Workspace" | "Governance" }> = [
  { label: "Overview", icon: LayoutDashboard, group: "Workspace" },
  { label: "Universities", icon: Building2, group: "Workspace" },
  { label: "Academic Structure", icon: GraduationCap, group: "Workspace" },
  { label: "Learning Materials", icon: BookOpen, group: "Workspace" },
  { label: "Question Bank", icon: ClipboardCheck, group: "Workspace" },
  { label: "Community", icon: MessageSquare, group: "Workspace" },
  { label: "Users", icon: UsersRound, group: "Governance" },
  { label: "Roles", icon: ShieldCheck, group: "Governance" },
  { label: "Audit", icon: Activity, group: "Governance" },
];

const sectionDescriptions: Record<string, string> = {
  Universities: "Manage institutions and the communities connected to them.",
  "Academic Structure": "Organize programmes, levels, semesters, and course offerings.",
  "Question Bank": "Build and maintain the practice content students rely on.",
  Users: "Review member accounts, profiles, and academic enrollment.",
  Roles: "Control administrator access and keep permissions intentional.",
  Audit: "Follow important changes and moderation actions across Visora.",
};

const metricIcons: Record<string, LucideIcon> = {
  Users: UsersRound,
  Universities: Building2,
  Materials: BookOpen,
  Questions: ClipboardCheck,
  "Community posts": MessageSquare,
  Reports: ShieldCheck,
};

export default function AdminHome() {
  const { getToken, isSignedIn } = useAuth();
  const { user } = useUser();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [materials, setMaterials] = useState<MaterialRow[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bootstrapSecret, setBootstrapSecret] = useState("");
  const [bootstrapMessage, setBootstrapMessage] = useState("");
  const [bootstrapping, setBootstrapping] = useState(false);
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

  async function bootstrapFirstAdmin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBootstrapMessage("");
    setBootstrapping(true);
    try {
      const token = await getToken();
      if (!token) throw new Error("Your sign-in session expired. Sign in again and retry.");
      const headers = { Authorization: `Bearer ${token}` };
      const provisionResponse = await fetch(`${apiUrl}/users/provision`, { method: "POST", headers });
      if (!provisionResponse.ok) {
        const result = await provisionResponse.json().catch(() => null) as { message?: string } | null;
        throw new Error(result?.message || "Could not provision your Visora account.");
      }

      const response = await fetch(`${apiUrl}/users/admin-bootstrap`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ secret: bootstrapSecret }),
      });
      const result = await response.json().catch(() => null) as { message?: string } | null;
      if (!response.ok) {
        if (result?.message === "A super administrator already exists") {
          throw new Error("Initial setup is already complete. Ask an existing super administrator to invite your account.");
        }
        throw new Error(result?.message || "Could not complete first administrator setup.");
      }

      setBootstrapSecret("");
      setBootstrapMessage("First administrator setup succeeded. Remove ADMIN_BOOTSTRAP_SECRET from the API environment now, then refresh this page.");
      await load();
    } catch (reason) {
      setBootstrapMessage(reason instanceof Error ? reason.message : "Could not complete first administrator setup.");
    } finally {
      setBootstrapping(false);
    }
  }

  const actorInitials = user?.fullName?.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "AD";
  const ActiveSectionIcon = sections.find((section) => section.label === tab)?.icon ?? LayoutDashboard;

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
        <div className="admin-brand"><img className="admin-logo-mark" src="/assets/images/visora.png" alt="Visora" /><div><strong>Visora</strong><small>Administration</small></div></div>
        <nav className="admin-nav" aria-label="Admin navigation">
          {(["Workspace", "Governance"] as const).map((group) => (
            <div className="admin-nav-group" key={group}>
              <span className="admin-nav-heading">{group}</span>
              {sections.filter((section) => section.group === group).map(({ label, icon: SectionIcon }) => (
                <button type="button" key={label} className={tab === label ? "active" : ""} aria-current={tab === label ? "page" : undefined} onClick={() => setTab(label)}>
                  <SectionIcon className="admin-nav-icon" size={18} strokeWidth={1.8} aria-hidden="true" />
                  <span>{label}</span>
                  {label === "Learning Materials" && overview?.metrics.pendingMaterials ? <span className="admin-nav-count">{overview.metrics.pendingMaterials}</span> : null}
                  {label === "Community" && overview?.metrics.pendingReports ? <span className="admin-nav-count">{overview.metrics.pendingReports}</span> : null}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="admin-sidebar-bottom">
          <div className="admin-help-card"><span><LifeBuoy size={16} /></span><div><strong>Need a hand?</strong><small>Platform support</small></div><ArrowUpRight size={14} /></div>
          <div className="admin-account"><span className="admin-avatar">{actorInitials}</span><div><strong>{user?.fullName || "Administrator"}</strong><small>Platform admin</small></div><ChevronDown size={15} /></div>
        </div>
      </aside>

      <section className="admin-main" id="admin-main-content">
        <header className="admin-topbar">
          <div className="admin-breadcrumb"><span>Workspace</span><span>/</span><strong>{tab}</strong></div>
          <div className="admin-top-actions"><button type="button" className="admin-search" aria-label="Search administration"><Search size={16} /><span>Search anything…</span><kbd>⌘ K</kbd></button><button type="button" className="admin-icon-button" aria-label="Notifications"><Bell size={17} /></button><button type="button" className="admin-profile-button" aria-label={`Signed in as ${user?.fullName || "administrator"}`}>{actorInitials}</button></div>
        </header>

        <div className="admin-content">
          <header className="admin-page-heading"><div><p className="admin-eyebrow"><Sparkles size={13} /> VISORA ADMINISTRATION</p><h1>{tab === "Overview" ? `Good afternoon, ${user?.firstName || "Administrator"}` : tab}<span className="admin-heading-period">.</span></h1><span>{tab === "Overview" ? "Here’s what’s happening across your platform today." : sectionDescriptions[tab] || `Review and manage ${tab.toLowerCase()} across Visora.`}</span></div><button type="button" className="admin-primary-button" onClick={load} disabled={loading}><RefreshCw size={15} className={loading ? "admin-spin" : ""} />{loading ? "Refreshing" : "Refresh data"}</button></header>

          {error && error !== "Administrator role required" && <div className="admin-alert" role="alert"><strong>Unable to complete the request</strong><p>{error}</p></div>}

          {error === "Administrator role required" ? (
            <section className="admin-panel" style={{ maxWidth: 620, margin: "48px auto", padding: 28 }}>
              <p className="admin-eyebrow">ADMIN ACCESS SETUP</p>
              <h2 style={{ margin: "8px 0" }}>This account does not have an administrator role</h2>
              <p style={{ color: "var(--muted)", lineHeight: 1.6 }}>If this is the first administrator for Visora, enter the one-time bootstrap secret configured on the API. This works only before the first super administrator is created. Otherwise, ask an existing administrator to invite your account.</p>
              <form onSubmit={(event) => void bootstrapFirstAdmin(event)} style={{ display: "grid", gap: 12, marginTop: 20 }}>
                <label style={{ display: "grid", gap: 6, fontSize: 13, fontWeight: 700 }}>
                  One-time bootstrap secret
                  <input type="password" autoComplete="off" required value={bootstrapSecret} onChange={(event) => setBootstrapSecret(event.target.value)} style={{ minHeight: 42, border: "1px solid var(--line)", borderRadius: 9, padding: "0 12px" }} />
                </label>
                <button className="admin-primary-button" type="submit" disabled={bootstrapping || !bootstrapSecret}>{bootstrapping ? "Verifying…" : "Set up first administrator"}</button>
              </form>
              {bootstrapMessage ? <p role="status" style={{ marginTop: 12, color: bootstrapMessage.includes("succeeded") ? "var(--success)" : "var(--danger)" }}>{bootstrapMessage}</p> : null}
            </section>
          ) : null}

          {loading ? <div className="admin-loading"><div /><div /><div /><div /></div> : tab === "Overview" && overview ? (
            <>
              <section className="admin-metrics" aria-label="Platform metrics">
                  {[["Users", overview.metrics.users, "Registered accounts"], ["Universities", overview.metrics.universities, "Active institutions"], ["Materials", overview.metrics.materials, `${overview.metrics.pendingMaterials} awaiting review`], ["Questions", overview.metrics.questions, "Published bank items"], ["Community posts", overview.metrics.posts, "Visible discussions"], ["Reports", overview.metrics.pendingReports, "Pending moderation"]].map(([label, value, detail]) => {
                    const MetricIcon = metricIcons[String(label)] ?? Activity;
                    return <article key={label}><div className="admin-metric-head"><span className="admin-metric-icon"><MetricIcon size={18} strokeWidth={1.8} /></span><small>Live</small></div><strong>{value}</strong><p>{label}</p><em>{detail}</em></article>;
                  })}
              </section>

              <div className="admin-overview-grid">
                <section className="admin-panel"><div className="admin-panel-heading"><div><p className="admin-eyebrow">ACTIVITY</p><h2>Recent audit history</h2></div><button type="button" onClick={() => setTab("Audit")}>View all</button></div>{overview.recent.length ? <div className="admin-audit-list">{overview.recent.slice(0, 6).map((item) => <article key={item.id}><span className="admin-audit-mark"><Activity size={16} /></span><div><strong>{item.action.replaceAll("_", " ")}</strong><p>{item.entityType}{item.entityId ? ` · ${item.entityId.slice(0, 8)}…` : ""}</p></div><div className="admin-audit-meta"><strong>{item.actorName}</strong><time>{new Date(item.createdAt).toLocaleString()}</time></div></article>)}</div> : <div className="admin-empty">No audit activity recorded.</div>}</section>

                <aside className="admin-side-panel"><div className="admin-side-accent"><p className="admin-eyebrow"><ShieldCheck size={13} /> MODERATION</p><h2>Review queue</h2></div><div className="admin-queue-item"><span className="admin-queue-icon"><BookOpen size={17} /></span><div><strong>{overview.metrics.pendingMaterials}</strong><p>Materials pending</p></div><button type="button" onClick={() => setTab("Learning Materials")}>Review</button></div><div className="admin-queue-item"><span className="admin-queue-icon"><MessageSquare size={17} /></span><div><strong>{overview.metrics.pendingReports}</strong><p>Reports pending</p></div><button type="button" onClick={() => setTab("Community")}>Review</button></div></aside>
              </div>
            </>
          ) : tab === "Learning Materials" ? (
            <section className="admin-panel"><div className="admin-panel-heading"><div><p className="admin-eyebrow">CONTENT MODERATION</p><h2>Learning materials</h2></div><span className="admin-count">{materials.length} items</span></div>{materials.length ? <div className="admin-table">{materials.map((item) => <article key={item.id}><span className="admin-row-icon"><BookOpen size={17} /></span><div className="admin-row-main"><strong>{item.title}</strong><p>{item.course ? `${item.course.code} · ${item.course.title}` : "Unassigned course"}</p></div><span className={`admin-status ${item.status.toLowerCase()}`}>{item.status.replaceAll("_", " ")}</span><div className="admin-actions">{item.fileUrl ? <a href={item.fileUrl} target="_blank" rel="noopener noreferrer">Open PDF</a> : item.externalUrl ? <a href={item.externalUrl} target="_blank" rel="noopener noreferrer">Open link</a> : null}{item.status === "PENDING_REVIEW" ? <><button type="button" className="approve" onClick={() => updateMaterial(item.id, "APPROVED")}>Approve</button><button type="button" className="reject" onClick={() => updateMaterial(item.id, "REJECTED")}>Reject</button></> : <button type="button" onClick={() => setTab("Learning Materials")}>View</button>}</div></article>)}</div> : <div className="admin-empty">No learning materials available.</div>}</section>
          ) : tab === "Community" ? (
            <section className="admin-panel"><div className="admin-panel-heading"><div><p className="admin-eyebrow">COMMUNITY MODERATION</p><h2>Reported posts</h2></div><span className="admin-count">{reports.length} reports</span></div>{reports.length ? <div className="admin-table">{reports.map((item) => <article key={item.id}><span className="admin-row-icon"><MessageSquare size={17} /></span><div className="admin-row-main"><strong>{item.reason}</strong><p>{item.post?.content || item.description || "Reported community item"}</p></div><span className={`admin-status ${item.status.toLowerCase()}`}>{item.status}</span><div className="admin-actions">{item.status === "PENDING" ? <><button type="button" className="approve" onClick={() => updateReport(item.id, "RESOLVED")}>Resolve</button><button type="button" className="reject" onClick={() => updateReport(item.id, "DISMISSED")}>Dismiss</button></> : <span className="admin-complete">Complete</span>}</div></article>)}</div> : <div className="admin-empty">No community reports.</div>}</section>
          ) : (
            <section className="admin-panel admin-placeholder"><span className="admin-placeholder-icon"><ActiveSectionIcon size={25} strokeWidth={1.7} /></span><div><p className="admin-eyebrow">{tab.toUpperCase()}</p><h2>{tab}</h2><p>{sectionDescriptions[tab] || `Review and manage ${tab.toLowerCase()} across Visora.`}</p><span className="admin-placeholder-note">This workspace is ready for its next management tools.</span></div></section>
          )}
        </div>
      </section>
    </main>
  );
}
