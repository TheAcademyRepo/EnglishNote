import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    Bookmark,
    Trash2,
    RefreshCw,
    BookOpen,
    ExternalLink,
} from "lucide-react";

import engagement from "../../services/engagement";

export default function BookmarksPage() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const loadBookmarks = useCallback(async (refresh = false) => {
        refresh ? setRefreshing(true) : setLoading(true);
        setError("");

        try {
            const response = await engagement.myBookmarks();

            setItems(
                Array.isArray(response)
                    ? response
                    : response.results || []
            );
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to load your saved resources."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadBookmarks();
    }, [loadBookmarks]);

    const removeBookmark = async (item) => {
        if (!window.confirm(
            `Remove "${item.content_title}" from your saved resources?`
        )) {
            return;
        }

        try {
            await engagement.bookmark(item.content);

            setItems((current) =>
                current.filter((bookmark) => bookmark.id !== item.id)
            );

            setMessage("Bookmark removed successfully.");
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to remove this bookmark."
            );
        }
    };

    if (loading) {
        return (
            <div className="p-10 text-center text-slate-500">
                Loading saved resources...
            </div>
        );
    }

    return (
        <div className="space-y-6">

            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        Saved Resources
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        Manage the content you have bookmarked.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => loadBookmarks(true)}
                    disabled={refreshing}
                    className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm"
                >
                    <RefreshCw
                        size={15}
                        className={refreshing ? "animate-spin" : ""}
                    />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                    {error}
                </div>
            )}

            {message && (
                <div className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
                    {message}
                </div>
            )}

            {items.length === 0 ? (
                <div className="rounded-2xl border border-dashed p-12 text-center">
                    <Bookmark
                        size={35}
                        className="mx-auto text-slate-400"
                    />

                    <h2 className="mt-4 font-semibold">
                        No saved resources
                    </h2>

                    <p className="mt-2 text-sm text-slate-500">
                        Bookmark useful content and it will appear here.
                    </p>

                    <Link
                        to="/explore"
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white"
                    >
                        Explore content
                    </Link>
                </div>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {items.map((item) => (
                        <article
                            key={item.id}
                            className="rounded-2xl border bg-white p-5"
                        >
                            <div className="flex items-center justify-between">
                                <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                                    <BookOpen size={20} />
                                </div>

                                <button
                                    type="button"
                                    onClick={() => removeBookmark(item)}
                                    className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                                    title="Remove bookmark"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>

                            <h2 className="mt-5 font-bold text-slate-900">
                                {item.content_title}
                            </h2>

                            <p className="mt-2 text-xs text-slate-500">
                                Saved{" "}
                                {item.created_at
                                    ? new Date(item.created_at).toLocaleDateString()
                                    : ""}
                            </p>

                            <Link
                                to={`/content/${item.content_slug}`}
                                className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600"
                            >
                                Read resource
                                <ExternalLink size={15} />
                            </Link>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}