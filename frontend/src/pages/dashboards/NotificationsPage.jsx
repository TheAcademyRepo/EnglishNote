import { useCallback, useEffect, useMemo, useState } from "react";
import { Bell, Check, CheckCheck, ChevronLeft, ChevronRight, Inbox, LoaderCircle, Trash2 } from "lucide-react";

import notifications from "../../services/notifications";

const PAGE_SIZE = 15;

function relativeDate(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
    if (seconds < 60) return "Just now";
    if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;
    return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function notificationLabel(type) {
    const labels = {
        like: "Like",
        comment: "Comment",
        reply: "Reply",
        published: "Publication",
        review: "Editorial review",
        follow: "New follower",
        system: "System",
    };
    return labels[type] || "Notification";
}

export default function NotificationsPage() {
    const [filter, setFilter] = useState("all");
    const [page, setPage] = useState(1);
    const [items, setItems] = useState([]);
    const [count, setCount] = useState(0);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const params = { page, page_size: PAGE_SIZE };
            if (filter === "unread") params.unread = "true";
            if (filter === "read") params.unread = "false";

            const [list, countData] = await Promise.all([
                notifications.getAll(params),
                notifications.getUnreadCount(),
            ]);

            setItems(Array.isArray(list) ? list : (list.results || []));
            setCount(Array.isArray(list) ? list.length : (list.count || 0));
            setUnreadCount(countData.unread_count || 0);
        } catch (err) {
            setError(err.response?.data?.detail || "We couldn't load your notifications. Please try again.");
        } finally {
            setLoading(false);
        }
    }, [filter, page]);

    useEffect(() => { load(); }, [load]);

    const totalPages = useMemo(() => Math.max(1, Math.ceil(count / PAGE_SIZE)), [count]);

    const changeFilter = (value) => {
        setFilter(value);
        setPage(1);
        setSuccess("");
    };

    const markRead = async (item) => {
        if (item.is_read) return;
        setBusyId(item.id);
        setError("");
        try {
            await notifications.markRead(item.id);
            setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, is_read: true } : entry));
            setUnreadCount((current) => Math.max(0, current - 1));
        } catch (err) {
            setError(err.response?.data?.detail || "Unable to mark this notification as read.");
        } finally {
            setBusyId(null);
        }
    };

    const markAllRead = async () => {
        setBusyId("all");
        setError("");
        setSuccess("");
        try {
            await notifications.markAllRead();
            setItems((current) => current.map((entry) => ({ ...entry, is_read: true })));
            setUnreadCount(0);
            setSuccess("All notifications have been marked as read.");
        } catch (err) {
            setError(err.response?.data?.detail || "Unable to update your notifications.");
        } finally {
            setBusyId(null);
        }
    };

    const deleteNotification = async (item) => {
        setBusyId(item.id);
        setError("");
        try {
            await notifications.delete(item.id);
            setItems((current) => current.filter((entry) => entry.id !== item.id));
            setCount((current) => Math.max(0, current - 1));
            if (!item.is_read) setUnreadCount((current) => Math.max(0, current - 1));
            setSuccess("Notification deleted.");
        } catch (err) {
            setError(err.response?.data?.detail || "Unable to delete this notification.");
        } finally {
            setBusyId(null);
        }
    };

    return (
        <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
            <div className="space-y-6">
                <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="flex items-center gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600"><Bell size={23} /></div>
                        <div>
                            <h2 className="text-lg font-bold text-slate-900">Your notifications</h2>
                            <p className="mt-1 text-sm text-slate-500">{unreadCount} unread {unreadCount === 1 ? "notification" : "notifications"}</p>
                        </div>
                    </div>
                    <button type="button" onClick={markAllRead} disabled={!unreadCount || busyId === "all"} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">
                        {busyId === "all" ? <LoaderCircle size={16} className="animate-spin" /> : <CheckCheck size={16} />}
                        Mark all as read
                    </button>
                </section>

                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
                        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Notification filters">
                            {[ ["all", "All"], ["unread", "Unread"], ["read", "Read"] ].map(([value, label]) => (
                                <button key={value} type="button" role="tab" aria-selected={filter === value} onClick={() => changeFilter(value)} className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${filter === value ? "bg-indigo-600 text-white" : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"}`}>
                                    {label}
                                </button>
                            ))}
                        </div>
                        <span className="text-xs text-slate-400">{count} {count === 1 ? "notification" : "notifications"}</span>
                    </div>

                    {error && <div role="alert" className="m-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
                    {success && <div role="status" className="m-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div>}

                    {loading ? (
                        <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-slate-500"><LoaderCircle size={19} className="animate-spin" /> Loading notifications...</div>
                    ) : items.length === 0 ? (
                        <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
                            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400"><Inbox size={26} /></div>
                            <h3 className="mt-4 font-semibold text-slate-800">You're all caught up</h3>
                            <p className="mt-1 max-w-sm text-sm text-slate-500">There are no {filter === "all" ? "notifications" : `${filter} notifications`} to display right now.</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {items.map((item) => (
                                <article key={item.id} className={`flex gap-3 px-4 py-5 transition hover:bg-slate-50/80 sm:gap-4 sm:px-6 ${!item.is_read ? "bg-indigo-50/35" : ""}`}>
                                    <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.is_read ? "bg-slate-100 text-slate-500" : "bg-indigo-100 text-indigo-700"}`}>
                                        <Bell size={18} />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">{notificationLabel(item.notification_type)}</span>
                                            {!item.is_read && <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" aria-label="Unread" />}
                                        </div>
                                        <p className={`mt-1 text-sm leading-6 ${item.is_read ? "text-slate-600" : "font-semibold text-slate-900"}`}>{item.message}</p>
                                        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                                            {item.actor_username && <span>From {item.actor_username}</span>}
                                            {item.actor_username && <span>·</span>}
                                            <time dateTime={item.created_at}>{relativeDate(item.created_at)}</time>
                                        </div>
                                    </div>
                                    <div className="flex shrink-0 items-start gap-1">
                                        {!item.is_read && (
                                            <button type="button" title="Mark as read" aria-label="Mark as read" onClick={() => markRead(item)} disabled={busyId === item.id} className="rounded-lg p-2 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-50">
                                                <Check size={17} />
                                            </button>
                                        )}
                                        <button type="button" title="Delete notification" aria-label="Delete notification" onClick={() => deleteNotification(item)} disabled={busyId === item.id} className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50">
                                            <Trash2 size={17} />
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}

                    {!loading && count > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-4 sm:px-6">
                            <p className="text-xs text-slate-500">Page {page} of {totalPages}</p>
                            <div className="flex items-center gap-2">
                                <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft size={16} /> Previous</button>
                                <button type="button" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">Next <ChevronRight size={16} /></button>
                            </div>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}
