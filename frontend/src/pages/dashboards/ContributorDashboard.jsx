import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    FileText,
    FileEdit,
    Send,
    Clock,
    CheckCircle,
    XCircle,
    RefreshCw,
    ArrowRight,
    Plus,
    MessageSquare,
    BookOpen,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import dashboard from "../../services/dashboard";
import publishing from "../../services/publishing";
import MyContent from "../../components/content/MyContent";

const cards = [
    {
        key: "total_content",
        label: "Total Content",
        icon: FileText,
        description: "All your created content",
    },
    {
        key: "drafts",
        label: "Drafts",
        icon: FileEdit,
        description: "Content not yet submitted",
    },
    {
        key: "submitted",
        label: "Submitted",
        icon: Send,
        description: "Waiting for editorial review",
    },
    {
        key: "in_review",
        label: "Under Review",
        icon: Clock,
        description: "Currently being reviewed",
    },
    {
        key: "approved",
        label: "Approved",
        icon: CheckCircle,
        description: "Content approved by editors",
    },
    {
        key: "rejected",
        label: "Rejected",
        icon: XCircle,
        description: "Content requiring attention",
    },
];

function StatCard({ item, value }) {
    const Icon = item.icon;

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm text-slate-500">
                        {item.label}
                    </p>

                    <h3 className="mt-3 text-3xl font-bold text-slate-900">
                        {value ?? 0}
                    </h3>
                </div>

                <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                    <Icon size={22} />
                </div>
            </div>

            <p className="mt-3 text-xs text-slate-500">
                {item.description}
            </p>
        </div>
    );
}

export default function ContributorDashboard() {
    const { user } = useAuth();

    const [statistics, setStatistics] = useState({});
    const [recentContent, setRecentContent] = useState([]);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const loadDashboard = useCallback(async (refresh = false) => {
        if (refresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {
            const [overview, content] = await Promise.all([
                dashboard.overview(),
                publishing.manage(),
            ]);

            setStatistics(overview.statistics || {});

            const items = Array.isArray(content)
                ? content
                : content.results || [];

            setRecentContent(items.slice(0, 5));
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                err.response?.data?.error ||
                "Unable to load your contributor dashboard."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadDashboard();
    }, [loadDashboard]);

    if (loading) {
        return (
            <div className="p-10 text-center text-slate-500">
                Loading contributor workspace...
            </div>
        );
    }

    return (
        <div className="space-y-8">

            <section className="rounded-3xl bg-gradient-to-br from-indigo-700 to-violet-600 p-7 text-white">
                <div className="flex flex-wrap items-center justify-between gap-5">
                    <div>
                        <span className="rounded-full bg-white/15 px-3 py-1 text-xs">
                            Contributor workspace
                        </span>

                        <h1 className="mt-4 text-3xl font-bold">
                            Welcome, {user?.username || "Contributor"}
                        </h1>

                        <p className="mt-3 max-w-2xl text-sm leading-7 text-indigo-100">
                            Create educational articles, manage your drafts,
                            submit your work for editorial review and respond
                            to feedback from the editorial team.
                        </p>

                        <Link
                            to="/create-content"
                            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
                        >
                            <Plus size={17} />
                            Create new content
                        </Link>
                    </div>

                    <FileText
                        size={70}
                        strokeWidth={1.2}
                        className="hidden opacity-70 md:block"
                    />
                </div>
            </section>

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {error}
                </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-xl font-bold text-slate-900">
                        Contribution overview
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Your content and editorial progress.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => loadDashboard(true)}
                    disabled={refreshing}
                    className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm hover:bg-slate-50 disabled:opacity-50"
                >
                    <RefreshCw
                        size={15}
                        className={refreshing ? "animate-spin" : ""}
                    />
                    Refresh
                </button>
            </div>

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {cards.map((item) => (
                    <StatCard
                        key={item.key}
                        item={item}
                        value={statistics[item.key]}
                    />
                ))}
            </section>

            <section className="grid gap-5 md:grid-cols-2">
                <div className="rounded-2xl border bg-white p-6">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                            <Send size={21} />
                        </div>

                        <h3 className="font-bold">
                            Editorial submissions
                        </h3>
                    </div>

                    <p className="mt-3 text-sm leading-6 text-slate-500">
                        Submitted content enters the editorial workflow.
                        Editors may approve it, request revisions or reject it
                        with feedback.
                    </p>

                    <Link
                        to="/dashboard"
                        className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600"
                    >
                        View your submissions
                        <ArrowRight size={15} />
                    </Link>
                </div>

                <div className="rounded-2xl border bg-white p-6">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                            <MessageSquare size={21} />
                        </div>

                        <h3 className="font-bold">
                            Editorial feedback
                        </h3>
                    </div>

                    <p className="mt-3 text-sm leading-6 text-slate-500">
                        Check your content records for review notes and
                        rejection explanations. Update eligible content
                        before resubmitting it.
                    </p>

                    <Link
                        to="/explore"
                        className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600"
                    >
                        Explore published work
                        <ArrowRight size={15} />
                    </Link>
                </div>
            </section>

            <section>
                <div className="mb-5 flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-bold">
                            Recent contributions
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Your latest content records.
                        </p>
                    </div>

                    <Link
                        to="/dashboard"
                        className="text-sm font-semibold text-indigo-600"
                    >
                        Manage all
                    </Link>
                </div>

                {recentContent.length === 0 ? (
                    <div className="rounded-2xl border border-dashed p-10 text-center">
                        <BookOpen className="mx-auto text-slate-400" />

                        <h3 className="mt-3 font-semibold">
                            No contributions yet
                        </h3>

                        <p className="mt-2 text-sm text-slate-500">
                            Create your first educational contribution.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {recentContent.map((item) => (
                            <article
                                key={item.id}
                                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-white p-5"
                            >
                                <div>
                                    <h3 className="font-semibold">
                                        {item.title}
                                    </h3>

                                    <p className="mt-1 text-xs text-slate-500">
                                        {item.content_type} ·{" "}
                                        {item.status?.replaceAll("_", " ")}
                                    </p>
                                </div>

                                <Link
                                    to={`/edit-content/${item.slug}`}
                                    className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-slate-50"
                                >
                                    Manage
                                </Link>
                            </article>
                        ))}
                    </div>
                )}
            </section>

            <section>
                <h2 className="mb-4 text-xl font-bold">
                    Content management
                </h2>

                <MyContent />
            </section>
        </div>
    );
}