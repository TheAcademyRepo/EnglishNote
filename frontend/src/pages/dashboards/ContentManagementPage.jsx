import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import {
    FileText,
    Search,
    RefreshCw,
    Edit3,
    Trash2,
    Send,
    Eye,
    Archive,
    Plus,
    Filter,
    AlertCircle,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

import DashboardLayout from "../../components/dashboards/DashboardLayout";

import { getDashboardNavigation } from "./dashboardNavigation";

import publishing from "../../services/publishing";

const STATUS_OPTIONS = [
    "all",
    "draft",
    "submitted",
    "in_review",
    "revision",
    "approved",
    "published",
    "rejected",
    "archived",
];

const TYPE_OPTIONS = [
    "all",
    "blog",
    "post",
    "daily",
];

function normalizeList(response) {
    if (Array.isArray(response)) {
        return response;
    }

    if (Array.isArray(response?.results)) {
        return response.results;
    }

    return [];
}

function statusLabel(status) {
    return String(status || "")
        .replaceAll("_", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function StatusBadge({ status }) {
    const colors = {
        draft: "bg-slate-100 text-slate-700",
        submitted: "bg-blue-100 text-blue-700",
        in_review: "bg-amber-100 text-amber-700",
        revision: "bg-orange-100 text-orange-700",
        approved: "bg-emerald-100 text-emerald-700",
        published: "bg-green-100 text-green-700",
        rejected: "bg-red-100 text-red-700",
        archived: "bg-gray-200 text-gray-600",
    };

    return (
        <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                colors[status] || "bg-slate-100 text-slate-600"
            }`}
        >
            {statusLabel(status)}
        </span>
    );
}

export default function ContentManagementPage() {
    const { user } = useAuth();
    const [searchParams] = useSearchParams();

    const role = user?.role;

    const isContributor = role === "contributor";
    const isAuthor = role === "author";

    const isAdministrator = [
        "administrator",
        "super_administrator",
    ].includes(role);

    const [items, setItems] = useState([]);

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const initialType = searchParams.get("type");
    const [typeFilter, setTypeFilter] = useState(
        TYPE_OPTIONS.includes(initialType) ? initialType : "all"
    );

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const loadContent = useCallback(async (refresh = false) => {
        if (refresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {
            const response = await publishing.manage();

            setItems(normalizeList(response));
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to load your content."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadContent();
    }, [loadContent]);

    const filteredItems = useMemo(() => {
        return items.filter((item) => {
            const matchesSearch =
                !search ||
                item.title?.toLowerCase().includes(search.toLowerCase()) ||
                item.slug?.toLowerCase().includes(search.toLowerCase());

            const matchesStatus =
                statusFilter === "all" ||
                item.status === statusFilter;

            const matchesType =
                typeFilter === "all" ||
                item.content_type === typeFilter;

            return matchesSearch && matchesStatus && matchesType;
        });
    }, [items, search, statusFilter, typeFilter]);

    const counts = useMemo(() => {
        return {
            total: items.length,

            drafts: items.filter(
                (item) => item.status === "draft"
            ).length,

            submitted: items.filter(
                (item) => item.status === "submitted"
            ).length,

            revision: items.filter(
                (item) => item.status === "revision"
            ).length,

            published: items.filter(
                (item) => item.status === "published"
            ).length,
        };
    }, [items]);

    const handleDelete = async (item) => {
        const confirmed = window.confirm(
            `Are you sure you want to permanently delete "${item.title}"? This action cannot be undone.`
        );

        if (!confirmed) {
            return;
        }

        setError("");
        setMessage("");

        try {
            await publishing.delete(item.slug);

            setItems((current) =>
                current.filter((record) => record.id !== item.id)
            );

            setMessage("Content deleted successfully.");
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to delete this content."
            );
        }
    };

    const handleSubmit = async (item) => {
        if (
            !window.confirm(
                `Submit "${item.title}" for editorial review?`
            )
        ) {
            return;
        }

        setError("");
        setMessage("");

        try {
            await publishing.submit(item.id);

            setMessage("Content submitted successfully.");

            await loadContent(true);
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to submit this content."
            );
        }
    };

    const handlePublish = async (item) => {
        if (
            !window.confirm(
                `Publish "${item.title}"?`
            )
        ) {
            return;
        }

        setError("");
        setMessage("");

        try {
            await publishing.publish(item.id);

            setMessage("Content published successfully.");

            await loadContent(true);
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to publish this content."
            );
        }
    };

    const handleArchive = async (item) => {
        if (
            !window.confirm(
                `Archive "${item.title}"?`
            )
        ) {
            return;
        }

        setError("");
        setMessage("");

        try {
            await publishing.archive(item.id);

            setMessage("Content archived successfully.");

            await loadContent(true);
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to archive this content."
            );
        }
    };

    const canSubmit = (item) =>
        isContributor &&
        ["draft", "revision", "rejected"].includes(item.status);

    const canPublish = (item) => {
        if (isAuthor) {
            return ["draft", "approved"].includes(item.status);
        }

        if (isAdministrator) {
            return item.status === "approved";
        }

        return false;
    };

    const canArchive = (item) =>
        isAdministrator &&
        ["published", "approved", "rejected", "draft"].includes(item.status);

    const canDelete = (item) =>
        isContributor ||
        isAuthor ||
        isAdministrator;

    const createPath = isContributor
        ? "/dashboard/articles/create"
        : "/dashboard/articles/create";

    const navigation = getDashboardNavigation(role);

    return (
        <DashboardLayout
            title="Content Management"
            subtitle="Manage your educational publications and editorial workflow."
            navigation={navigation}
        >
            <div className="space-y-7">

                <section className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900">
                            Content Library
                        </h2>

                        <p className="mt-2 text-sm text-slate-500">
                            Search, filter and manage your content records.
                        </p>
                    </div>

                    <Link
                        to={createPath}
                        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                        <Plus size={17} />
                        Create Content
                    </Link>
                </section>

                {error && (
                    <div
                        role="alert"
                        className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                    >
                        <AlertCircle size={18} />
                        {error}
                    </div>
                )}

                {message && (
                    <div
                        role="status"
                        className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
                    >
                        {message}
                    </div>
                )}

                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                    {[
                        ["Total Content", counts.total],
                        ["Drafts", counts.drafts],
                        ["Submitted", counts.submitted],
                        ["Revision Requested", counts.revision],
                        ["Published", counts.published],
                    ].map(([label, value]) => (
                        <div
                            key={label}
                            className="rounded-2xl border bg-white p-5"
                        >
                            <p className="text-sm text-slate-500">
                                {label}
                            </p>

                            <p className="mt-3 text-3xl font-bold">
                                {value}
                            </p>
                        </div>
                    ))}
                </section>

                <section className="rounded-2xl border bg-white p-5">
                    <div className="grid gap-4 lg:grid-cols-[1fr_190px_190px_auto]">

                        <div className="relative">
                            <Search
                                size={18}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                            />

                            <input
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search by title or slug..."
                                className="w-full rounded-xl border py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(event) => setStatusFilter(event.target.value)}
                            className="rounded-xl border bg-white px-3 py-3 text-sm"
                        >
                            {STATUS_OPTIONS.map((status) => (
                                <option key={status} value={status}>
                                    {status === "all"
                                        ? "All statuses"
                                        : statusLabel(status)}
                                </option>
                            ))}
                        </select>

                        <select
                            value={typeFilter}
                            onChange={(event) => setTypeFilter(event.target.value)}
                            className="rounded-xl border bg-white px-3 py-3 text-sm"
                        >
                            {TYPE_OPTIONS.map((type) => (
                                <option key={type} value={type}>
                                    {type === "all"
                                        ? "All content types"
                                        : type.toUpperCase()}
                                </option>
                            ))}
                        </select>

                        <button
                            type="button"
                            onClick={() => loadContent(true)}
                            disabled={refreshing}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold hover:bg-slate-50"
                        >
                            <RefreshCw
                                size={16}
                                className={refreshing ? "animate-spin" : ""}
                            />
                            Refresh
                        </button>
                    </div>
                </section>

                <section className="overflow-hidden rounded-2xl border bg-white">

                    <div className="flex items-center justify-between border-b p-5">
                        <div>
                            <h3 className="font-bold text-slate-900">
                                Content Records
                            </h3>

                            <p className="mt-1 text-xs text-slate-500">
                                {filteredItems.length} matching record(s)
                            </p>
                        </div>

                        <Filter size={19} className="text-slate-400" />
                    </div>

                    {loading ? (
                        <div className="p-12 text-center text-sm text-slate-500">
                            Loading content...
                        </div>
                    ) : filteredItems.length === 0 ? (
                        <div className="p-12 text-center">
                            <FileText
                                size={35}
                                className="mx-auto text-slate-400"
                            />

                            <h3 className="mt-4 font-semibold">
                                No content found
                            </h3>

                            <p className="mt-2 text-sm text-slate-500">
                                Try changing your search or filters.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[900px] text-left text-sm">
                                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                    <tr>
                                        <th className="px-5 py-4">Content</th>
                                        <th className="px-5 py-4">Type</th>
                                        <th className="px-5 py-4">Status</th>
                                        <th className="px-5 py-4">Views</th>
                                        <th className="px-5 py-4">Updated</th>
                                        <th className="px-5 py-4 text-right">Actions</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y">
                                    {filteredItems.map((item) => (
                                        <tr key={item.id} className="hover:bg-slate-50">
                                            <td className="px-5 py-4">
                                                <p className="max-w-xs truncate font-semibold text-slate-900">
                                                    {item.title}
                                                </p>

                                                {(item.review_notes || item.rejection_reason) && (
                                                    <p className="mt-1 max-w-xs truncate text-xs text-amber-700">
                                                        Feedback:{" "}
                                                        {item.review_notes || item.rejection_reason}
                                                    </p>
                                                )}
                                            </td>

                                            <td className="px-5 py-4 uppercase text-slate-600">
                                                {item.content_type}
                                            </td>

                                            <td className="px-5 py-4">
                                                <StatusBadge status={item.status} />
                                            </td>

                                            <td className="px-5 py-4 text-slate-600">
                                                {item.views ?? 0}
                                            </td>

                                            <td className="px-5 py-4 text-slate-500">
                                                {item.updated_at
                                                    ? new Date(item.updated_at).toLocaleDateString()
                                                    : "—"}
                                            </td>

                                            <td className="px-5 py-4">
                                                <div className="flex justify-end gap-2">

                                                    <Link
                                                        to={`/edit-content/${item.slug}`}
                                                        title="Edit content"
                                                        className="rounded-lg border p-2 text-indigo-600 hover:bg-indigo-50"
                                                    >
                                                        <Edit3 size={16} />
                                                    </Link>

                                                    {canPublish(item) && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handlePublish(item)}
                                                            title="Publish"
                                                            className="rounded-lg border p-2 text-green-600 hover:bg-green-50"
                                                        >
                                                            <Eye size={16} />
                                                        </button>
                                                    )}

                                                    {canSubmit(item) && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleSubmit(item)}
                                                            title="Submit for review"
                                                            className="rounded-lg border p-2 text-blue-600 hover:bg-blue-50"
                                                        >
                                                            <Send size={16} />
                                                        </button>
                                                    )}

                                                    {canArchive(item) && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleArchive(item)}
                                                            title="Archive"
                                                            className="rounded-lg border p-2 text-amber-600 hover:bg-amber-50"
                                                        >
                                                            <Archive size={16} />
                                                        </button>
                                                    )}

                                                    {canDelete(item) && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(item)}
                                                            title="Delete"
                                                            className="rounded-lg border p-2 text-red-600 hover:bg-red-50"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
        </DashboardLayout>
    );
}