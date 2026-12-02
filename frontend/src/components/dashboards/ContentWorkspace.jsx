import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
    FileText,
    Eye,
    Clock3,
    Send,
    CheckCircle2,
    XCircle,
    AlertCircle,
    Plus,
    Search,
    RefreshCw,
    MoreHorizontal,
    Trash2,
    Archive,
    Pencil,
    BarChart3,
    MessageSquare,
    Heart,
    Loader2,
} from "lucide-react";

import dashboard from "../../services/dashboard";
import publishing from "../../services/publishing";


const STATUS_CONFIG = {
    draft: {
        label: "Draft",
        className: "bg-slate-100 text-slate-700",
    },

    submitted: {
        label: "Submitted",
        className: "bg-blue-100 text-blue-700",
    },

    in_review: {
        label: "Under Review",
        className: "bg-purple-100 text-purple-700",
    },

    revision: {
        label: "Revision Requested",
        className: "bg-orange-100 text-orange-700",
    },

    approved: {
        label: "Approved",
        className: "bg-emerald-100 text-emerald-700",
    },

    published: {
        label: "Published",
        className: "bg-green-100 text-green-700",
    },

    rejected: {
        label: "Rejected",
        className: "bg-red-100 text-red-700",
    },

    archived: {
        label: "Archived",
        className: "bg-gray-100 text-gray-600",
    },
};


const CONTENT_LABELS = {
    blog: "Article",
    post: "Educational Post",
    daily: "Daily Post",
};


function extractItems(response) {
    if (Array.isArray(response)) {
        return response;
    }

    if (Array.isArray(response?.results)) {
        return response.results;
    }

    if (Array.isArray(response?.data)) {
        return response.data;
    }

    return [];
}


function formatDate(value) {
    if (!value) return "—";

    return new Date(value).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}


function StatCard({
    title,
    value,
    icon: Icon,
    description,
}) {
    return (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

            <div className="flex items-start justify-between">

                <div>
                    <p className="text-sm font-medium text-gray-500">
                        {title}
                    </p>

                    <h3 className="mt-3 text-3xl font-bold text-gray-900">
                        {value ?? 0}
                    </h3>

                    {description && (
                        <p className="mt-2 text-xs text-gray-500">
                            {description}
                        </p>
                    )}
                </div>

                <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                    <Icon size={22} />
                </div>

            </div>

        </div>
    );
}


function StatusBadge({ status }) {
    const config = STATUS_CONFIG[status] || {
        label: status || "Unknown",
        className: "bg-gray-100 text-gray-600",
    };

    return (
        <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${config.className}`}
        >
            {config.label}
        </span>
    );
}


export default function ContentWorkspace({
    mode = "contributor",
    user,
}) {

    const isAuthor = mode === "author";

    const [statistics, setStatistics] = useState({});
    const [content, setContent] = useState([]);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [typeFilter, setTypeFilter] = useState("all");

    const [page, setPage] = useState(1);

    const [actionLoading, setActionLoading] = useState(null);
    const [openMenu, setOpenMenu] = useState(null);

    const pageSize = 8;


    const loadWorkspace = useCallback(async (showRefresh = false) => {

        try {

            if (showRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const [overviewResponse, contentResponse] =
                await Promise.all([
                    dashboard.overview(),
                    publishing.manage(),
                ]);

            const stats =
                overviewResponse?.statistics || {};

            setStatistics(stats);

            setContent(extractItems(contentResponse));

        } catch (err) {

            setError(
                err?.response?.data?.detail ||
                err?.response?.data?.message ||
                "Unable to load your dashboard. Please try again."
            );

        } finally {

            setLoading(false);
            setRefreshing(false);

        }

    }, []);


    useEffect(() => {
        loadWorkspace();
    }, [loadWorkspace]);


    const filteredContent = useMemo(() => {

        return content.filter((item) => {

            const matchesSearch =
                !search ||
                item.title?.toLowerCase().includes(search.toLowerCase());

            const matchesStatus =
                statusFilter === "all" ||
                item.status === statusFilter;

            const matchesType =
                typeFilter === "all" ||
                item.content_type === typeFilter;

            return (
                matchesSearch &&
                matchesStatus &&
                matchesType
            );

        });

    }, [content, search, statusFilter, typeFilter]);


    const totalPages = Math.max(
        1,
        Math.ceil(filteredContent.length / pageSize)
    );


    const paginatedContent = filteredContent.slice(
        (page - 1) * pageSize,
        page * pageSize
    );


    useEffect(() => {
        setPage(1);
    }, [search, statusFilter, typeFilter]);


    async function performAction(action, item) {

        const confirmed = window.confirm(
            action === "delete"
                ? `Are you sure you want to permanently delete "${item.title}"?`
                : action === "submit"
                    ? `Submit "${item.title}" for editorial review?`
                    : action === "publish"
                        ? `Publish "${item.title}"?`
                        : `Archive "${item.title}"?`
        );

        if (!confirmed) return;

        try {

            setActionLoading(item.id);
            setError("");
            setSuccess("");

            if (action === "submit") {

                await publishing.submit(item.id);

                setSuccess("Content submitted for editorial review.");

            } else if (action === "publish") {

                await publishing.publish(item.id);

                setSuccess("Content published successfully.");

            } else if (action === "archive") {

                await publishing.archive(item.id);

                setSuccess("Content archived successfully.");

            } else if (action === "delete") {

                await publishing.delete(item.slug);

                setSuccess("Content deleted successfully.");

            }

            await loadWorkspace(true);

        } catch (err) {

            setError(
                err?.response?.data?.detail ||
                err?.response?.data?.message ||
                "The requested action could not be completed."
            );

        } finally {

            setActionLoading(null);
            setOpenMenu(null);

        }

    }


    const createLinks = isAuthor
        ? [
            {
                label: "Create Article",
                path: "/dashboard/articles/create/",
            },
            {
                label: "Create Educational Post",
                path: "/dashboard/posts/create/",
            },
            {
                label: "Create Daily Post",
                path: "/dashboard/daily-posts/create/",
            },
        ]
        : [
            {
                label: "Create Article",
                path: "/dashboard/articles/create/",
            },
            {
                label: "Create Educational Post",
                path: "/dashboard/posts/create/",
            },
        ];


    if (loading) {

        return (
            <div className="flex min-h-[350px] items-center justify-center">

                <Loader2 className="animate-spin text-indigo-600" size={35} />

            </div>
        );

    }


    return (

        <div className="space-y-8">

            {/* Welcome */}

            <section className="rounded-3xl bg-gradient-to-r from-indigo-700 to-violet-700 p-7 text-white md:p-9">

                <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">

                    <div>

                        <p className="text-sm font-medium text-indigo-100">
                            {isAuthor ? "Author Workspace" : "Contributor Workspace"}
                        </p>

                        <h1 className="mt-2 text-3xl font-bold">
                            Welcome back, {user?.username || "Creator"}!
                        </h1>

                        <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100">
                            {isAuthor
                                ? "Manage your publications, create educational content, and monitor how readers engage with your work."
                                : "Create educational articles, manage your drafts, submit your work for review, and follow editorial feedback."
                            }
                        </p>

                    </div>

                    <div className="flex flex-wrap gap-3">

                        {createLinks.map((link) => (

                            <Link
                                key={link.path}
                                to={link.path}
                                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
                            >
                                <Plus size={17} />
                                {link.label}
                            </Link>

                        ))}

                    </div>

                </div>

            </section>


            {/* Messages */}

            {error && (

                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">

                    <AlertCircle size={19} />

                    <p>{error}</p>

                </div>

            )}


            {success && (

                <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                    {success}
                </div>

            )}


            {/* Statistics */}

            <section>

                <div className="mb-5 flex items-center justify-between">

                    <div>

                        <h2 className="text-xl font-bold text-gray-900">
                            Performance Overview
                        </h2>

                        <p className="mt-1 text-sm text-gray-500">
                            Your content performance and activity.
                        </p>

                    </div>

                    <button
                        onClick={() => loadWorkspace(true)}
                        disabled={refreshing}
                        className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium hover:bg-gray-50"
                    >
                        <RefreshCw
                            size={15}
                            className={refreshing ? "animate-spin" : ""}
                        />

                        Refresh
                    </button>

                </div>


                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                    <StatCard
                        title="Total Content"
                        value={statistics.total_content}
                        icon={FileText}
                    />

                    <StatCard
                        title="Published"
                        value={statistics.published}
                        icon={CheckCircle2}
                    />

                    <StatCard
                        title="Drafts"
                        value={statistics.drafts}
                        icon={Clock3}
                    />

                    {isAuthor ? (

                        <StatCard
                            title="Total Views"
                            value={statistics.total_views}
                            icon={Eye}
                        />

                    ) : (

                        <StatCard
                            title="Submitted"
                            value={statistics.submitted}
                            icon={Send}
                        />

                    )}

                </div>

            </section>


            {/* Additional Statistics */}

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                {isAuthor ? (

                    <>
                        <StatCard
                            title="Comments"
                            value={statistics.comments_on_content}
                            icon={MessageSquare}
                        />

                        <StatCard
                            title="Likes"
                            value={statistics.likes_on_content}
                            icon={Heart}
                        />

                        <StatCard
                            title="Followers"
                            value={statistics.followers}
                            icon={BarChart3}
                        />

                        <StatCard
                            title="Rejected"
                            value={statistics.rejected}
                            icon={XCircle}
                        />
                    </>

                ) : (

                    <>
                        <StatCard
                            title="Under Review"
                            value={statistics.in_review}
                            icon={Eye}
                        />

                        <StatCard
                            title="Approved"
                            value={statistics.approved}
                            icon={CheckCircle2}
                        />

                        <StatCard
                            title="Revision Requested"
                            value={statistics.revision_requested ?? content.filter(item => item.status === "revision").length}
                            icon={AlertCircle}
                        />

                        <StatCard
                            title="Rejected"
                            value={statistics.rejected}
                            icon={XCircle}
                        />
                    </>

                )}

            </section>


            {/* Content Management */}

            <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">

                <div className="border-b border-gray-200 p-5 md:p-6">

                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">

                        <div>

                            <h2 className="text-xl font-bold text-gray-900">
                                Content Management
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                                Manage your articles and educational publications.
                            </p>

                        </div>

                        <div className="flex flex-col gap-3 sm:flex-row">

                            <div className="relative">

                                <Search
                                    size={17}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                />

                                <input
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Search content..."
                                    className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500 sm:w-56"
                                />

                            </div>


                            <select
                                value={statusFilter}
                                onChange={(event) => setStatusFilter(event.target.value)}
                                className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                            >

                                <option value="all">All statuses</option>
                                <option value="draft">Draft</option>
                                <option value="submitted">Submitted</option>
                                <option value="in_review">Under Review</option>
                                <option value="revision">Revision Requested</option>
                                <option value="approved">Approved</option>
                                <option value="published">Published</option>
                                <option value="rejected">Rejected</option>
                                <option value="archived">Archived</option>

                            </select>


                            <select
                                value={typeFilter}
                                onChange={(event) => setTypeFilter(event.target.value)}
                                className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                            >

                                <option value="all">All content types</option>
                                <option value="blog">Articles</option>
                                <option value="post">Educational Posts</option>
                                {isAuthor && <option value="daily">Daily Posts</option>}

                            </select>

                        </div>

                    </div>

                </div>


                {/* Table */}

                <div className="overflow-x-auto">

                    <table className="w-full min-w-[850px] text-left">

                        <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">

                            <tr>

                                <th className="px-6 py-4">Content</th>
                                <th className="px-6 py-4">Type</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4">Views</th>
                                <th className="px-6 py-4">Created</th>
                                <th className="px-6 py-4">Actions</th>

                            </tr>

                        </thead>


                        <tbody className="divide-y divide-gray-100">

                            {paginatedContent.map((item) => (

                                <tr key={item.id} className="transition hover:bg-gray-50">

                                    <td className="px-6 py-4">

                                        <div className="max-w-xs">

                                            <p className="truncate font-semibold text-gray-900">
                                                {item.title}
                                            </p>

                                            <p className="mt-1 truncate text-xs text-gray-500">
                                                {item.excerpt || "No excerpt provided"}
                                            </p>

                                        </div>

                                    </td>


                                    <td className="px-6 py-4 text-sm text-gray-600">
                                        {CONTENT_LABELS[item.content_type] || item.content_type}
                                    </td>


                                    <td className="px-6 py-4">
                                        <StatusBadge status={item.status} />
                                    </td>


                                    <td className="px-6 py-4 text-sm text-gray-600">
                                        {item.views ?? 0}
                                    </td>


                                    <td className="px-6 py-4 text-sm text-gray-600">
                                        {formatDate(item.created_at)}
                                    </td>


                                    <td className="px-6 py-4">

                                        <div className="relative">

                                            <button
                                                onClick={() => setOpenMenu(openMenu === item.id ? null : item.id)}
                                                className="rounded-lg p-2 hover:bg-gray-100"
                                                aria-label="Content actions"
                                            >
                                                <MoreHorizontal size={19} />
                                            </button>


                                            {openMenu === item.id && (

                                                <div className="absolute right-0 z-20 mt-2 w-52 rounded-xl border border-gray-200 bg-white p-2 shadow-xl">

                                                    <Link
                                                        to={`/edit-content/${item.slug}`}
                                                        className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                                                    >
                                                        <Pencil size={15} />
                                                        Edit content
                                                    </Link>


                                                    {!isAuthor && ["draft", "revision", "rejected"].includes(item.status) && (

                                                        <button
                                                            onClick={() => performAction("submit", item)}
                                                            disabled={actionLoading === item.id}
                                                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-blue-700 hover:bg-blue-50"
                                                        >
                                                            <Send size={15} />
                                                            Submit for review
                                                        </button>

                                                    )}


                                                    {isAuthor && item.status !== "published" && item.status !== "archived" && (

                                                        <button
                                                            onClick={() => performAction("publish", item)}
                                                            disabled={actionLoading === item.id}
                                                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-green-700 hover:bg-green-50"
                                                        >
                                                            <CheckCircle2 size={15} />
                                                            Publish
                                                        </button>

                                                    )}


                                                    {isAuthor && item.status === "published" && (

                                                        <button
                                                            onClick={() => performAction("archive", item)}
                                                            disabled={actionLoading === item.id}
                                                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-orange-700 hover:bg-orange-50"
                                                        >
                                                            <Archive size={15} />
                                                            Archive
                                                        </button>

                                                    )}


                                                    <button
                                                        onClick={() => performAction("delete", item)}
                                                        disabled={actionLoading === item.id}
                                                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                                                    >
                                                        <Trash2 size={15} />
                                                        Delete
                                                    </button>

                                                </div>

                                            )}

                                        </div>

                                    </td>

                                </tr>

                            ))}


                            {paginatedContent.length === 0 && (

                                <tr>

                                    <td colSpan="6" className="px-6 py-16 text-center">

                                        <FileText
                                            size={35}
                                            className="mx-auto text-gray-300"
                                        />

                                        <h3 className="mt-3 font-semibold text-gray-800">
                                            No content found
                                        </h3>

                                        <p className="mt-1 text-sm text-gray-500">
                                            Try changing your filters or create new content.
                                        </p>

                                    </td>

                                </tr>

                            )}

                        </tbody>

                    </table>

                </div>


                {/* Pagination */}

                <div className="flex flex-col justify-between gap-3 border-t border-gray-200 px-6 py-4 sm:flex-row sm:items-center">

                    <p className="text-sm text-gray-500">
                        Showing {filteredContent.length === 0 ? 0 : (page - 1) * pageSize + 1}
                        {" "}to{" "}
                        {Math.min(page * pageSize, filteredContent.length)}
                        {" "}of {filteredContent.length} items
                    </p>


                    <div className="flex items-center gap-2">

                        <button
                            disabled={page <= 1}
                            onClick={() => setPage(value => value - 1)}
                            className="rounded-lg border border-gray-200 px-3 py-2 text-sm disabled:opacity-40"
                        >
                            Previous
                        </button>

                        <span className="px-2 text-sm text-gray-600">
                            Page {page} of {totalPages}
                        </span>

                        <button
                            disabled={page >= totalPages}
                            onClick={() => setPage(value => value + 1)}
                            className="rounded-lg border border-gray-200 px-3 py-2 text-sm disabled:opacity-40"
                        >
                            Next
                        </button>

                    </div>

                </div>

            </section>


            {/* Contributor editorial information */}

            {!isAuthor && (

                <section className="rounded-2xl border border-blue-100 bg-blue-50 p-6">

                    <div className="flex items-start gap-4">

                        <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
                            <AlertCircle size={22} />
                        </div>

                        <div>

                            <h3 className="font-bold text-blue-900">
                                Your editorial workflow
                            </h3>

                            <p className="mt-2 text-sm leading-6 text-blue-800">
                                Your submitted articles are reviewed by the editorial team.
                                If an editor requests revisions, open your content, review
                                the feedback, make the necessary changes, and submit it again.
                                Contributors cannot publish directly.
                            </p>

                        </div>

                    </div>

                </section>

            )}

        </div>

    );

}