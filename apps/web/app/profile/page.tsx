"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { Award, BookOpen, CalendarDays, CheckCircle2, ChevronRight, Edit3, GraduationCap, Heart, Mail, MapPin, MessageCircle, Settings, ShieldCheck } from "lucide-react";
import type { ProfileSavedContent, StudentProfileOverview } from "@visora/shared";
import AppShell from "../../components/AppShell";
import "./profile.css";
import "./profile-typography.css";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export default function ProfilePage() {
  const { getToken } = useAuth();
  const [profile, setProfile] = useState<StudentProfileOverview | null>(null);
  const [saved, setSaved] = useState<ProfileSavedContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [interests, setInterests] = useState("");

  const authorizedFetch = useCallback(async (path: string, init?: RequestInit) => {
    const token = await getToken();
    if (!token) throw new Error("Your session could not be verified.");
    const response = await fetch(`${apiUrl}${path}`, { ...init, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...init?.headers }, cache: "no-store" });
    if (!response.ok) throw new Error((await response.json().catch(() => null))?.message || "Profile request failed.");
    return response.json();
  }, [getToken]);

  const loadProfile = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [overview, savedContent] = await Promise.all([
        authorizedFetch("/profile/me") as Promise<StudentProfileOverview>,
        authorizedFetch("/profile/saved") as Promise<ProfileSavedContent>,
      ]);
      setProfile(overview); setSaved(savedContent);
      setDisplayName(overview.student.displayName); setBio(overview.student.bio || ""); setPhoneNumber(overview.student.phoneNumber || ""); setInterests(overview.interests.join(", "));
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load profile."); }
    finally { setLoading(false); }
  }, [authorizedFetch]);

  useEffect(() => { void loadProfile(); }, [loadProfile]);

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    try {
      await authorizedFetch("/profile/me", { method: "PUT", body: JSON.stringify({ displayName, bio, phoneNumber, interests: interests.split(",").map((item) => item.trim()).filter(Boolean) }) });
      setEditing(false); await loadProfile();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save profile."); }
  }

  async function updatePreference(key: "emailNotifications" | "studyReminders" | "communityUpdates") {
    if (!profile) return;
    const value = !profile.preferences[key];
    try {
      const updated = await authorizedFetch("/profile/preferences", { method: "PUT", body: JSON.stringify({ [key]: value }) }) as StudentProfileOverview;
      setProfile(updated);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save preference."); }
  }

  if (loading) return <AppShell active="Profile"><div className="profile-loading"><span className="skeleton" /><span className="skeleton" /><span className="skeleton" /></div></AppShell>;
  if (!profile) return <AppShell active="Profile"><div className="alert alert-danger">{error || "Profile unavailable."}</div></AppShell>;

  const name = profile.student.displayName;
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "ST";
  const memberYear = new Date(profile.student.memberSince).getFullYear();
  const stats = [
    ["Materials viewed", String(profile.metrics.materialsViewed), BookOpen, `${profile.metrics.savedMaterials} saved`],
    ["Practice answers", String(profile.metrics.practiceAnswers), CheckCircle2, `${profile.metrics.completedAttempts} completed attempts`],
    ["Saved posts", String(profile.metrics.savedPosts), Award, "Community saves"],
    ["Community posts", String(profile.metrics.communityPosts), MessageCircle, `${profile.metrics.postReplies} replies posted`],
  ] as const;

  return (
    <AppShell active="Profile">
      {error && <div className="alert alert-danger profile-alert" role="alert">{error}</div>}
      <section className="profile-revamp">
        <div className="profile-revamp-main"><span className="profile-avatar-revamp">{initials}</span><div className="profile-revamp-identity"><p>STUDENT PROFILE</p><h1>{name}</h1><span><GraduationCap size={15} /> {profile.academic?.program || "Student"}{profile.academic ? ` · ${profile.academic.level}` : ""}</span></div></div>
        <div className="profile-revamp-details"><div className="profile-revamp-meta"><span><Mail size={14} /><small>Email</small><strong>{profile.student.email}</strong></span><span><MapPin size={14} /><small>Institution</small><strong>{profile.academic?.university || "Not enrolled"}</strong></span><span><CalendarDays size={14} /><small>Member since</small><strong>{memberYear}</strong></span></div><button className="button profile-revamp-edit" type="button" onClick={() => setEditing(true)}><Edit3 size={15} /> Edit profile</button></div>
      </section>

      {editing && <section className="profile-edit-card card"><form onSubmit={saveProfile}><div><strong>Edit profile</strong><button type="button" onClick={() => setEditing(false)} aria-label="Close profile editor">×</button></div><div className="profile-edit-grid"><label>Display name<input value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={100} /></label><label>Phone number<input value={phoneNumber} onChange={(event) => setPhoneNumber(event.target.value)} maxLength={30} /></label><label className="profile-edit-wide">Bio<textarea value={bio} onChange={(event) => setBio(event.target.value)} maxLength={500} rows={4} /></label><label className="profile-edit-wide">Interests (comma-separated)<input value={interests} onChange={(event) => setInterests(event.target.value)} placeholder="Visual Optics, Clinical Optics" /></label></div><div className="profile-edit-actions"><button type="button" className="button button-secondary" onClick={() => setEditing(false)}>Cancel</button><button type="submit" className="button button-primary">Save changes</button></div></form></section>}

      <section className="profile-stat-grid" aria-label="Learning statistics">{stats.map(([label, value, Icon, detail]) => <article key={label} className="profile-stat-card"><span className="profile-stat-icon"><Icon size={18} /></span><div><strong>{value}</strong><p>{label}</p><small>{detail}</small></div></article>)}</section>

      <div className="profile-content-grid"><main className="profile-main-column">
        <section className="profile-section-card"><div className="profile-section-heading"><div><p className="premium-eyebrow">ACTIVITY</p><h2>Saved learning</h2></div><span>{saved?.materials.length || 0} materials</span></div>{saved?.materials.length ? <div className="profile-saved-list">{saved.materials.slice(0, 6).map((item) => <a key={item.id} href={item.externalUrl || `/learn/materials/${item.id}`}><BookOpen size={15} /><div><strong>{item.title}</strong><p>{item.course ? `${item.course.code} · ${item.course.title}` : item.topic?.title || item.type}</p></div><ChevronRight size={15} /></a>)}</div> : <p className="profile-empty-copy">No saved learning materials yet.</p>}</section>
        <section className="profile-section-card"><div className="profile-section-heading"><div><p className="premium-eyebrow">COMMUNITY</p><h2>Saved posts</h2></div><span>{saved?.posts.length || 0} posts</span></div>{saved?.posts.length ? <div className="profile-saved-list">{saved.posts.slice(0, 5).map((item) => <article key={item.id}><MessageCircle size={15} /><div><strong>{item.authorName}</strong><p>{item.content}</p></div></article>)}</div> : <p className="profile-empty-copy">No saved community posts yet.</p>}</section>
      </main>

      <aside className="profile-side-column">
        <section className="profile-section-card profile-academic-card"><div className="profile-card-icon"><GraduationCap size={19} /></div><p className="premium-eyebrow">ACADEMIC PROFILE</p><h2>{profile.academic?.university || "No active enrollment"}</h2><p>{profile.academic?.program || "Complete onboarding to set your academic profile"}</p>{profile.academic && <div className="profile-academic-details"><span><small>Level</small><strong>{profile.academic.level}</strong></span><span><small>Semester</small><strong>{profile.academic.semester || "—"}</strong></span></div>}</section>
        <section className="profile-section-card"><div className="profile-section-heading compact"><div><p className="premium-eyebrow">PERSONALISE</p><h2>Learning interests</h2></div><Heart size={16} /></div><div className="profile-interest-tags">{profile.interests.length ? profile.interests.map((interest) => <span key={interest}>{interest}</span>) : <p className="profile-empty-copy">Add interests through Edit profile.</p>}</div></section>
        <section className="profile-section-card profile-preferences"><div className="profile-card-icon muted"><ShieldCheck size={18} /></div><div className="profile-preferences-heading"><h2>Account preferences</h2><p>Manage updates and reminders</p></div>{([["emailNotifications", "Email notifications"], ["studyReminders", "Study reminders"], ["communityUpdates", "Community updates"]] as const).map(([key, label]) => <label key={key}><span>{label}</span><input type="checkbox" checked={profile.preferences[key]} onChange={() => updatePreference(key)} /></label>)}</section>
      </aside></div>
    </AppShell>
  );
}
