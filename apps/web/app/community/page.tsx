"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Bookmark, Heart, MessageCircle, MoreHorizontal, Plus, Search, Share2, Trash2, UsersRound } from "lucide-react";
import { useAuth } from "@clerk/nextjs";
import type { CommunityFeed, CommunityPost } from "@visora/shared";
import AppShell from "../../components/AppShell";
import "./community.css";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export default function CommunityPage() {
  const { getToken } = useAuth();
  const [filter, setFilter] = useState("Latest");
  const [query, setQuery] = useState("");
  const [feed, setFeed] = useState<CommunityFeed | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const [content, setContent] = useState("");
  const [commentPostId, setCommentPostId] = useState<string | null>(null);
  const [comment, setComment] = useState("");

  const authorizedFetch = useCallback(async (path: string, init?: RequestInit) => {
    const token = await getToken();
    if (!token) throw new Error("Your session could not be verified.");
    const response = await fetch(`${apiUrl}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...init?.headers },
      cache: "no-store",
    });
    if (!response.ok) throw new Error((await response.json().catch(() => null))?.message || "Community request failed.");
    return response.status === 204 ? null : response.json();
  }, [getToken]);

  const loadFeed = useCallback(async () => {
    setLoading(true); setError("");
    try { setFeed(await authorizedFetch(`/community/feed?q=${encodeURIComponent(query)}&filter=${encodeURIComponent(filter)}`)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load the community."); }
    finally { setLoading(false); }
  }, [authorizedFetch, query, filter]);

  useEffect(() => { void loadFeed(); }, [loadFeed]);

  async function createPost(event: FormEvent) {
    event.preventDefault();
    if (!content.trim()) return;
    try {
      await authorizedFetch("/community/posts", { method: "POST", body: JSON.stringify({ content }) });
      setContent(""); setComposerOpen(false); await loadFeed();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not create post."); }
  }

  async function togglePost(post: CommunityPost, action: "like" | "save") {
    try {
      if (action === "like") await authorizedFetch(`/community/posts/${post.id}/like`, { method: post.liked ? "DELETE" : "PUT" });
      else await authorizedFetch(`/community/posts/${post.id}/save`, { method: post.saved ? "DELETE" : "PUT" });
      await loadFeed();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not update post."); }
  }

  async function submitComment(event: FormEvent, postId: string) {
    event.preventDefault();
    if (!comment.trim()) return;
    try {
      await authorizedFetch(`/community/posts/${postId}/comments`, { method: "POST", body: JSON.stringify({ content: comment }) });
      setComment(""); setCommentPostId(null); await loadFeed();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not add comment."); }
  }

  async function reportPost(postId: string) {
    const reason = window.prompt("Why are you reporting this post?");
    if (!reason?.trim()) return;
    try { await authorizedFetch(`/community/posts/${postId}/report`, { method: "POST", body: JSON.stringify({ reason: reason.trim() }) }); setError(""); window.alert("Report submitted. A moderator will review it."); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "Could not report post."); }
  }

  async function deletePost(postId: string) {
    if (!window.confirm("Remove this post?")) return;
    try { await authorizedFetch(`/community/posts/${postId}`, { method: "DELETE" }); await loadFeed(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not remove post."); }
  }

  async function sharePost(post: CommunityPost) {
    const url = `${window.location.origin}/community#post-${post.id}`;
    try {
      if (navigator.share) await navigator.share({ title: "Visora community post", text: post.content, url });
      else {
        await navigator.clipboard.writeText(url);
        window.alert("Post link copied.");
      }
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === "AbortError") return;
      setError("Could not share this post.");
    }
  }

  async function toggleFollow(peerId: string, followed = false) {
    try {
      await authorizedFetch(`/community/users/${peerId}/follow`, { method: followed ? "DELETE" : "PUT" });
      await loadFeed();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not update follow state."); }
  }

  return (
    <AppShell active="Community">
      <header className="premium-page-header"><div><p className="premium-eyebrow">UNIVERSITY COMMUNITY</p><h1>Community</h1><p>Learn with your classmates and share thoughtful ideas.</p></div><button type="button" className="button button-primary premium-header-action" onClick={() => setComposerOpen(true)}><Plus size={16} /> Create post</button></header>

      {error && <div className="alert alert-danger community-alert" role="alert">{error}</div>}

      {composerOpen && <section className="community-composer card"><form onSubmit={createPost}><div><strong>Share with your community</strong><button type="button" onClick={() => setComposerOpen(false)} aria-label="Close composer">×</button></div><textarea value={content} onChange={(event) => setContent(event.target.value)} maxLength={3000} rows={5} placeholder="Ask a question or share a study insight…" /><div><span>{content.length}/3000</span><button type="submit" className="button button-primary" disabled={!content.trim()}>Post</button></div></form></section>}

      <div className="community-layout">
        <main>
          <div className="community-toolbar"><label><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search discussions" aria-label="Search discussions" /></label><div>{["Latest", "Popular", "Following"].map((item) => <button key={item} type="button" className={filter === item ? "active" : ""} onClick={() => setFilter(item)}>{item}</button>)}</div></div>

          {loading ? <div className="community-feed"><span className="skeleton community-skeleton" /><span className="skeleton community-skeleton" /></div> : !feed?.posts.length ? (
            <div className="empty-state"><span className="empty-state-icon"><UsersRound size={22} /></span><h2>No discussions found</h2><p>Start the conversation or adjust your search and feed filter.</p><button type="button" className="button button-primary" onClick={() => setComposerOpen(true)}>Create post</button></div>
          ) : (
            <section className="community-feed">
              {feed.posts.map((post) => (
                <article className="community-post-card" id={`post-${post.id}`} key={post.id}>
                  <header><span className="community-avatar">{post.author.initials}</span><div><strong>{post.author.name}</strong><span>{post.author.program || feed.university} · {new Date(post.createdAt).toLocaleString()}</span></div><div className="community-post-menu"><button type="button" aria-label="Report post" onClick={() => reportPost(post.id)}>Report</button>{post.isOwn && <button type="button" aria-label="Delete post" onClick={() => deletePost(post.id)}><Trash2 size={15} /></button>}<button type="button" aria-label="Post options"><MoreHorizontal size={18} /></button></div></header>
                  <p>{post.content}</p>
                  <footer><button type="button" className={post.liked ? "active" : ""} onClick={() => togglePost(post, "like")}><Heart size={16} fill={post.liked ? "currentColor" : "none"} /> {post.likeCount}</button><button type="button" onClick={() => setCommentPostId(commentPostId === post.id ? null : post.id)}><MessageCircle size={16} /> {post.commentCount} replies</button><button type="button" className={post.saved ? "active" : ""} aria-label="Bookmark post" onClick={() => togglePost(post, "save")}><Bookmark size={16} fill={post.saved ? "currentColor" : "none"} /></button><button type="button" aria-label="Share post" onClick={() => sharePost(post)}><Share2 size={16} /></button></footer>

                  {post.comments.length > 0 && <div className="community-comments">{post.comments.map((item) => <article key={item.id}><span>{item.author.initials}</span><div><strong>{item.author.name}</strong><p>{item.content}</p>{item.replies?.map((reply) => <div className="community-reply" key={reply.id}><strong>{reply.author.name}</strong><p>{reply.content}</p></div>)}</div></article>)}</div>}
                  {commentPostId === post.id && <form className="community-comment-form" onSubmit={(event) => submitComment(event, post.id)}><input value={comment} onChange={(event) => setComment(event.target.value)} maxLength={1500} placeholder="Write a response…" /><button type="submit" disabled={!comment.trim()}><ArrowUpRight size={16} /></button></form>}
                </article>
              ))}
            </section>
          )}
        </main>

        <aside className="community-aside">
          <section className="community-panel">
            <span className="community-panel-icon"><UsersRound size={18} /></span>
            <p className="premium-eyebrow">YOUR CIRCLE</p>
            <h2>{feed?.university || "Optometry peers"}</h2>
            <div className="community-peer-list">{feed?.peers.map((peer) => <div key={peer.id}><span className="community-avatar">{peer.initials}</span><strong title={peer.name}>{peer.name}</strong><button type="button" onClick={() => toggleFollow(peer.id, peer.followed)}>{peer.followed ? "Following" : "Follow"}</button></div>)}</div>
            <p>{feed?.peerCount || 0} classmates in your university community.</p>
          </section>
          <section className="community-guidelines"><h3>Community guidelines</h3><p>Be constructive, respectful, and clear about the sources behind your ideas.</p><button type="button">Read guidelines <ArrowUpRight size={14} /></button></section>
        </aside>
      </div>
    </AppShell>
  );
}
