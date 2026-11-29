"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { Bell, BookOpen, CheckCheck, MessageCircle, Target } from "lucide-react";
import type { StudentNotifications } from "@visora/shared";
import AppShell from "../../components/AppShell";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export default function NotificationsPage() {
  const { getToken } = useAuth();
  const [data, setData] = useState<StudentNotifications | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const authorizedFetch = useCallback(
    async (path: string, init?: RequestInit) => {
      const token = await getToken();
      if (!token) throw new Error("Your session could not be verified.");
      const response = await fetch(`${apiUrl}${path}`, {
        ...init,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...init?.headers,
        },
        cache: "no-store",
      });
      if (!response.ok)
        throw new Error(
          (await response.json().catch(() => null))?.message ||
            "Notification request failed."
        );
      return response.json();
    },
    [getToken]
  );

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await authorizedFetch("/profile/notifications") as StudentNotifications);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Could not load notifications."
      );
    } finally {
      setLoading(false);
    }
  }, [authorizedFetch]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  async function markAllRead() {
    try {
      await authorizedFetch("/profile/notifications/read", { method: "PUT" });
      await loadNotifications();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Could not update notifications."
      );
    }
  }

  const iconFor = (type: string) =>
    type === "MATERIAL_APPROVED" || type === "MATERIAL_REJECTED"
      ? BookOpen
      : type === "COMMENT" || type === "REPLY" || type === "LIKE"
      ? MessageCircle
      : Target;

  return (
    <AppShell active="notifications">
      <header className="premium-page-header">
        <div>
          <p className="premium-eyebrow">UPDATES FOR YOU</p>
          <h1>Notifications</h1>
          <p>Stay on top of learning updates and conversations.</p>
        </div>
        <button
          className="button button-secondary premium-header-action"
          type="button"
          onClick={markAllRead}
          disabled={!data?.unreadCount}
        >
          <CheckCheck size={16} /> Mark all as read
        </button>
      </header>
      {error && (
        <div
          className="alert alert-danger notification-alert"
          role="alert"
        >
          {error}
        </div>
      )}
      <section className="notification-panel">
        <div className="notification-panel-heading">
          <div>
            <span>
              <Bell size={16} />
            </span>
            <h2>Recent</h2>
          </div>
          <strong>
            {loading ? "…" : `${data?.unreadCount ?? 0} unread`}
          </strong>
        </div>
        {loading ? (
          <div className="notification-list">
            <span className="skeleton" />
            <span className="skeleton" />
          </div>
        ) : !data?.notifications.length ? (
          <div className="empty-state">
            <span className="empty-state-icon">
              <Bell size={20} />
            </span>
            <h2>You’re all caught up</h2>
            <p>
              New learning, practice, community, and account updates will appear
              here.
            </p>
          </div>
        ) : (
          <div className="notification-list">
            {data.notifications.map((notification) => {
              const Icon = iconFor(notification.type);
              return (
                <article
                  className={notification.readAt ? "" : "unread"}
                  key={notification.id}
                >
                  {notification.link ? (
                    <a
                      className="notification-list-link"
                      href={notification.link}
                    >
                      <span className="notification-list-icon">
                        <Icon size={18} />
                      </span>
                      <div>
                        <strong>{notification.title}</strong>
                        <p>{notification.message}</p>
                      </div>
                      <time>
                        {new Date(notification.createdAt).toLocaleString()}
                      </time>
                      {notification.readAt ? null : <i aria-label="Unread" />}
                    </a>
                  ) : (
                    <>
                      <span className="notification-list-icon">
                        <Icon size={18} />
                      </span>
                      <div>
                        <strong>{notification.title}</strong>
                        <p>{notification.message}</p>
                      </div>
                      <time>
                        {new Date(notification.createdAt).toLocaleString()}
                      </time>
                      {notification.readAt ? null : <i aria-label="Unread" />}
                    </>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </AppShell>
  );
}
