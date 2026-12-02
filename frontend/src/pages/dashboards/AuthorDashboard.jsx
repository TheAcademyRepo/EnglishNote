import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
    FileText,
    Eye,
    Heart,
    MessageCircle,
    Users,
    AlertTriangle,
    Plus,
    RefreshCw,
    ArrowRight,
    TrendingUp,
    Newspaper,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import dashboard from "../../services/dashboard";
import publishing from "../../services/publishing";
import MyContent from "../../components/content/MyContent";


const metrics = [
    {
        key: "total_content",
        label: "Total content",
        icon: FileText,
    },
    {
        key: "published",
        label: "Published",
        icon: Newspaper,
    },
    {
        key: "total_views",
        label: "Total views",
        icon: Eye,
    },
    {
        key: "likes_on_content",
        label: "Content likes",
        icon: Heart,
    },
    {
        key: "comments_on_content",
        label: "Comments",
        icon: MessageCircle,
    },
    {
        key: "followers",
        label: "Followers",
        icon: Users,
    },
];


/**
 * Normalizes API responses.
 *
 * Supports:
 * - Normal arrays
 * - Paginated DRF responses
 * - Axios response objects
 * - Nested data responses
 */
function normalizeList(response) {
    if (Array.isArray(response)) {
        return response;
    }

    if (Array.isArray(response?.results)) {
        return response.results;
    }

    if (Array.isArray(response?.data)) {
        return response.data;
    }

    if (Array.isArray(response?.data?.results)) {
        return response.data.results;
    }

    return [];
}


/**
 * Extracts dashboard statistics safely.
 */
function normalizeStatistics(response) {
    const data = response?.data ?? response;

    return (
        data?.statistics ||
        data?.data?.statistics ||
        {}
    );
}


/**
 * Metric card.
 */
function MetricCard({ item, value }) {
    const Icon = item.icon;

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:shadow-md">

            <div className="flex items-center justify-between gap-3">

                <p className="text-sm font-medium text-slate-500">
                    {item.label}
                </p>

                <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                    <Icon size={20} />
                </div>

            </div>

            <h3 className="mt-4 text-3xl font-bold text-slate-900">
                {value ?? 0}
            </h3>

        </div>
    );
}


/**
 * Author Dashboard.
 */
export default function AuthorDashboard() {

    const { user } = useAuth();

    const [statistics, setStatistics] = useState({});

    const [recentContent, setRecentContent] = useState([]);

    const [loading, setLoading] = useState(true);

    const [refreshing, setRefreshing] = useState(false);

    const [error, setError] = useState("");


    /**
     * Loads author dashboard information.
     */
    const loadDashboard = useCallback(async (refresh = false) => {

        if (refresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {

            const [overviewResponse, contentResponse] =
                await Promise.all([
                    dashboard.overview(),
                    publishing.manage(),
                ]);


            // Dashboard statistics
            const stats = normalizeStatistics(overviewResponse);

            setStatistics(stats);


            // Recent publications
            const contentItems = normalizeList(contentResponse);

            const sortedContent = [...contentItems].sort((a, b) => {

                const dateA = new Date(
                    a.created_at || a.updated_at || 0
                ).getTime();

                const dateB = new Date(
                    b.created_at || b.updated_at || 0
                ).getTime();

                return dateB - dateA;

            });

            setRecentContent(sortedContent.slice(0, 5));


        } catch (err) {

            console.error("Author dashboard error:", err);

            setError(
                err.response?.data?.detail ||
                err.response?.data?.error ||
                err.message ||
                "Unable to load author dashboard."
            );

        } finally {

            setLoading(false);

            setRefreshing(false);

        }

    }, []);


    useEffect(() => {

        loadDashboard();

    }, [loadDashboard]);


    /**
     * Displays loading state.
     */
    if (loading) {

        return (
            <div className="flex min-h-[55vh] items-center justify-center">

                <div className="text-center">

                    <RefreshCw
                        size={30}
                        className="mx-auto animate-spin text-indigo-600"
                    />

                    <p className="mt-4 text-sm text-slate-500">
                        Loading author workspace...
                    </p>

                </div>

            </div>
        );

    }


    const displayName =
        user?.first_name ||
        user?.username ||
        "Author";


    return (

        <div className="space-y-8">


            {/* Welcome Section */}

            <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 to-indigo-800 p-7 text-white">

                <div className="flex flex-wrap items-center justify-between gap-5">

                    <div>

                        <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                            Author workspace
                        </span>

                        <h1 className="mt-4 text-3xl font-bold">
                            Welcome, {displayName}
                        </h1>

                        <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-200">
                            Manage your educational publications, monitor
                            content performance, interact with readers and
                            grow your audience on EnglishNote.
                        </p>


                        <div className="mt-6 flex flex-wrap gap-3">

                            <Link
                                to="/create-content"
                                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
                            >
                                <Plus size={17} />
                                Create content
                            </Link>


                            <Link
                                to="/explore"
                                className="rounded-xl border border-white/30 px-5 py-3 text-sm font-semibold transition hover:bg-white/10"
                            >
                                View public content
                            </Link>

                        </div>

                    </div>


                    <TrendingUp
                        size={70}
                        strokeWidth={1.2}
                        className="hidden opacity-70 md:block"
                    />

                </div>

            </section>


            {/* Error Message */}

            {error && (

                <div className="flex items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4">

                    <div>

                        <p className="font-semibold text-red-800">
                            Dashboard loading error
                        </p>

                        <p className="mt-1 text-sm text-red-700">
                            {error}
                        </p>

                    </div>


                    <button
                        type="button"
                        onClick={() => loadDashboard(true)}
                        className="shrink-0 text-sm font-semibold text-red-700 hover:underline"
                    >
                        Retry
                    </button>

                </div>

            )}


            {/* Performance Heading */}

            <div className="flex flex-wrap items-center justify-between gap-3">

                <div>

                    <h2 className="text-xl font-bold text-slate-900">
                        Publishing performance
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Statistics from your publishing records.
                    </p>

                </div>


                <button
                    type="button"
                    onClick={() => loadDashboard(true)}
                    disabled={refreshing}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                >

                    <RefreshCw
                        size={15}
                        className={refreshing ? "animate-spin" : ""}
                    />

                    {refreshing ? "Refreshing..." : "Refresh"}

                </button>

            </div>


            {/* Main Statistics */}

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

                {metrics.map((item) => (

                    <MetricCard
                        key={item.key}
                        item={item}
                        value={statistics[item.key]}
                    />

                ))}

            </section>


            {/* Additional Statistics */}

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">


                <div className="rounded-xl border border-slate-200 bg-white p-5">

                    <p className="text-sm text-slate-500">
                        Drafts
                    </p>

                    <p className="mt-2 text-2xl font-bold text-slate-900">
                        {statistics.drafts ?? 0}
                    </p>

                </div>


                <div className="rounded-xl border border-slate-200 bg-white p-5">

                    <p className="text-sm text-slate-500">
                        Submitted
                    </p>

                    <p className="mt-2 text-2xl font-bold text-slate-900">
                        {statistics.submitted ?? 0}
                    </p>

                </div>


                <div className="rounded-xl border border-slate-200 bg-white p-5">

                    <p className="text-sm text-slate-500">
                        Following
                    </p>

                    <p className="mt-2 text-2xl font-bold text-slate-900">
                        {statistics.following ?? 0}
                    </p>

                </div>


                <div className="rounded-xl border border-slate-200 bg-white p-5">

                    <p className="text-sm text-slate-500">
                        Unresolved reports
                    </p>

                    <p className="mt-2 text-2xl font-bold text-slate-900">
                        {statistics.unresolved_reports ?? 0}
                    </p>

                </div>

            </section>


            {/* Unresolved Reports Warning */}

            {Number(statistics.unresolved_reports) > 0 && (

                <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800">

                    <AlertTriangle size={20} className="shrink-0" />

                    <div>

                        <p className="font-semibold">
                            Content reports need attention
                        </p>

                        <p className="mt-1 text-sm">
                            There are {statistics.unresolved_reports} unresolved
                            report(s) associated with your content.
                        </p>

                    </div>

                </div>

            )}


            {/* Recent Publications */}

            <section>

                <div className="mb-5">

                    <h2 className="text-xl font-bold text-slate-900">
                        Recent publications
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Your five most recently updated content records.
                    </p>

                </div>


                {recentContent.length === 0 ? (

                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">

                        <FileText
                            size={35}
                            className="mx-auto text-slate-400"
                        />

                        <p className="mt-3 font-semibold text-slate-800">
                            No content created yet
                        </p>

                        <p className="mt-1 text-sm text-slate-500">
                            Your publications will appear here after you create them.
                        </p>

                        <Link
                            to="/create-content"
                            className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
                        >
                            Create your first publication
                            <ArrowRight size={15} />
                        </Link>

                    </div>

                ) : (

                    <div className="space-y-3">

                        {recentContent.map((item) => (

                            <article
                                key={item.id}
                                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 transition hover:shadow-sm"
                            >

                                <div className="min-w-0">

                                    <h3 className="truncate font-semibold text-slate-900">
                                        {item.title || "Untitled content"}
                                    </h3>

                                    <p className="mt-1 text-xs capitalize text-slate-500">
                                        {item.content_type || "Content"}
                                        {" · "}
                                        {item.status || "Unknown status"}
                                    </p>

                                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-500">

                                        <span className="inline-flex items-center gap-1">
                                            <Eye size={13} />
                                            {item.views ?? 0} views
                                        </span>

                                        <span className="inline-flex items-center gap-1">
                                            <Heart size={13} />
                                            {item.likes ?? 0} likes
                                        </span>

                                        <span>
                                            {item.created_at
                                                ? new Date(item.created_at).toLocaleDateString()
                                                : "Date unavailable"}
                                        </span>

                                    </div>

                                </div>


                                {item.slug && (

                                    <Link
                                        to={`/edit-content/${item.slug}`}
                                        className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                                    >
                                        Manage
                                        <ArrowRight size={14} />
                                    </Link>

                                )}

                            </article>

                        ))}

                    </div>

                )}

            </section>


            {/* Content Management */}

            <section>

                <div className="mb-5">

                    <h2 className="text-xl font-bold text-slate-900">
                        Content management
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Manage your articles, posts, daily publications and drafts.
                    </p>

                </div>


                <MyContent />

            </section>


        </div>

    );

}