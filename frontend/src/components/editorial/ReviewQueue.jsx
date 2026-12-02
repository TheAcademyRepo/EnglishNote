import { useCallback, useEffect, useMemo, useState } from "react";

import {
    Search,
    RefreshCw,
    FileText,
    Eye,
    X,
    Send,
    CheckCircle2,
    AlertCircle,
    Loader2,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";

import publishing from "../../services/publishing";
import { useAuth } from "../../context/AuthContext";


const DECISIONS = [
    {
        value: "approved",
        label: "Recommend Approval",
    },
    {
        value: "revision",
        label: "Request Revision",
    },
    {
        value: "rejected",
        label: "Reject Submission",
    },
];


function getError(error) {

    const data = error.response?.data;

    if (!data) {
        return "Something went wrong. Please try again.";
    }

    if (data.detail) {
        return data.detail;
    }

    return Object.entries(data)
        .map(([field, messages]) => {

            const value = Array.isArray(messages)
                ? messages.join(", ")
                : String(messages);

            return `${field}: ${value}`;

        })
        .join(" | ");

}


function extractItems(response) {

    if (Array.isArray(response)) {
        return response;
    }

    return response?.results || [];

}


function formatDate(value) {

    if (!value) return "Date unavailable";

    return new Date(value).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
    });

}


function StatusBadge({ status }) {

    const styles = {
        submitted: "bg-blue-100 text-blue-700",
        in_review: "bg-purple-100 text-purple-700",
    };

    return (

        <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                styles[status] || "bg-gray-100 text-gray-600"
            }`}
        >
            {(status || "unknown").replaceAll("_", " ")}
        </span>

    );

}


export default function ReviewQueue() {

    const { user } = useAuth();

    const role = String(user?.role || "").toLowerCase();

    const isEditor = role === "editor";


    const [items, setItems] = useState([]);

    const [selected, setSelected] = useState(null);

    const [decision, setDecision] = useState("revision");

    const [feedback, setFeedback] = useState("");

    const [search, setSearch] = useState("");

    const [statusFilter, setStatusFilter] = useState("all");

    const [page, setPage] = useState(1);

    const [loading, setLoading] = useState(true);

    const [refreshing, setRefreshing] = useState(false);

    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");

    const [message, setMessage] = useState("");


    const pageSize = 6;


    const loadQueue = useCallback(async (refresh = false) => {

        try {

            if (refresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const [submitted, inReview] = await Promise.all([

                publishing.reviewQueue(),

                publishing.inReview(),

            ]);


            const combined = [
                ...extractItems(submitted),
                ...extractItems(inReview),
            ];


            const uniqueItems = [
                ...new Map(
                    combined.map(item => [item.id, item])
                ).values(),
            ];


            setItems(uniqueItems);

        } catch (err) {

            setError(getError(err));

        } finally {

            setLoading(false);
            setRefreshing(false);

        }

    }, []);


    useEffect(() => {

        loadQueue();

    }, [loadQueue]);


    const filteredItems = useMemo(() => {

        return items.filter(item => {

            const matchesSearch =

                !search ||

                item.title?.toLowerCase().includes(search.toLowerCase()) ||

                item.author_username?.toLowerCase().includes(search.toLowerCase());


            const matchesStatus =

                statusFilter === "all" ||

                item.status === statusFilter;


            return matchesSearch && matchesStatus;

        });

    }, [items, search, statusFilter]);


    const totalPages = Math.max(
        1,
        Math.ceil(filteredItems.length / pageSize)
    );


    const paginatedItems = filteredItems.slice(
        (page - 1) * pageSize,
        page * pageSize
    );


    useEffect(() => {
        setPage(1);
    }, [search, statusFilter]);


    function openReview(item) {

        setSelected(item);

        setDecision("revision");

        setFeedback("");

        setError("");

        setMessage("");

    }


    function closeReview() {

        if (submitting) return;

        setSelected(null);

        setFeedback("");

    }


    async function submitReview(event) {

        event.preventDefault();

        if (!selected) return;


        if (
            decision !== "approved" &&
            !feedback.trim()
        ) {

            setError(
                "Editorial feedback is required for revision requests and rejections."
            );

            return;

        }


        if (
            !window.confirm(
                `Submit the decision "${decision}" for "${selected.title}"?`
            )
        ) {
            return;
        }


        try {

            setSubmitting(true);

            setError("");

            setMessage("");


            const response = await publishing.review(

                selected.id,

                {
                    decision,
                    feedback: feedback.trim(),
                }

            );


            setMessage(

                response.is_recommendation

                    ? "Your approval recommendation has been recorded."

                    : "The editorial decision has been recorded."

            );


            setSelected(null);

            setFeedback("");

            await loadQueue(true);

        } catch (err) {

            setError(getError(err));

        } finally {

            setSubmitting(false);

        }

    }


    if (loading) {

        return (

            <div className="flex min-h-52 items-center justify-center">

                <Loader2
                    size={30}
                    className="animate-spin text-indigo-600"
                />

            </div>

        );

    }


    return (

        <div className="space-y-5">


            {/* Header */}

            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">

                <div>

                    <h2 className="text-xl font-bold text-gray-900">
                        Editorial Review Queue
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                        Review submissions and manage editorial decisions.
                    </p>

                </div>


                <button
                    type="button"
                    onClick={() => loadQueue(true)}
                    disabled={refreshing}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >

                    <RefreshCw
                        size={16}
                        className={refreshing ? "animate-spin" : ""}
                    />

                    Refresh queue

                </button>

            </div>


            {/* Alerts */}

            {error && (

                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">

                    <AlertCircle size={18} />

                    {error}

                </div>

            )}


            {message && (

                <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">

                    {message}

                </div>

            )}


            {/* Filters */}

            <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 sm:flex-row">

                <div className="relative flex-1">

                    <Search
                        size={17}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                        value={search}
                        onChange={event => setSearch(event.target.value)}
                        placeholder="Search title or contributor..."
                        className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
                    />

                </div>


                <select
                    value={statusFilter}
                    onChange={event => setStatusFilter(event.target.value)}
                    className="rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                >

                    <option value="all">
                        All review statuses
                    </option>

                    <option value="submitted">
                        Submitted
                    </option>

                    <option value="in_review">
                        Under Review
                    </option>

                </select>

            </div>


            {/* Summary */}

            <div className="grid gap-3 sm:grid-cols-3">

                <div className="rounded-xl border border-gray-200 bg-white p-4">

                    <p className="text-sm text-gray-500">
                        Total in queue
                    </p>

                    <h3 className="mt-2 text-2xl font-bold">
                        {items.length}
                    </h3>

                </div>


                <div className="rounded-xl border border-gray-200 bg-white p-4">

                    <p className="text-sm text-gray-500">
                        Submitted
                    </p>

                    <h3 className="mt-2 text-2xl font-bold text-blue-700">
                        {items.filter(item => item.status === "submitted").length}
                    </h3>

                </div>


                <div className="rounded-xl border border-gray-200 bg-white p-4">

                    <p className="text-sm text-gray-500">
                        Under review
                    </p>

                    <h3 className="mt-2 text-2xl font-bold text-purple-700">
                        {items.filter(item => item.status === "in_review").length}
                    </h3>

                </div>

            </div>


            {/* Queue Items */}

            {paginatedItems.length === 0 ? (

                <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">

                    <FileText
                        size={38}
                        className="mx-auto text-gray-300"
                    />

                    <h3 className="mt-4 font-bold text-gray-900">
                        No submissions found
                    </h3>

                    <p className="mt-2 text-sm text-gray-500">
                        New eligible submissions will appear here.
                    </p>

                </div>

            ) : (

                <div className="space-y-4">

                    {paginatedItems.map(item => (

                        <article
                            key={item.id}
                            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-indigo-200 hover:shadow-md"
                        >

                            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">

                                <div className="min-w-0 flex-1">

                                    <div className="flex flex-wrap items-center gap-3">

                                        <h3 className="text-lg font-bold text-gray-900">
                                            {item.title}
                                        </h3>

                                        <StatusBadge status={item.status} />

                                    </div>


                                    <p className="mt-2 text-sm text-gray-500">
                                        Submitted by{" "}
                                        <span className="font-semibold text-gray-700">
                                            {item.author_username || "Unknown contributor"}
                                        </span>
                                    </p>


                                    <p className="mt-3 line-clamp-2 text-sm leading-6 text-gray-600">
                                        {item.excerpt || "No excerpt provided."}
                                    </p>


                                    <p className="mt-3 text-xs text-gray-400">
                                        Updated {formatDate(item.updated_at)}
                                    </p>

                                </div>


                                <button
                                    type="button"
                                    onClick={() => openReview(item)}
                                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
                                >

                                    <Eye size={17} />

                                    Review submission

                                </button>

                            </div>

                        </article>

                    ))}

                </div>

            )}


            {/* Pagination */}

            {filteredItems.length > pageSize && (

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4">

                    <p className="text-sm text-gray-500">
                        Page {page} of {totalPages}
                    </p>


                    <div className="flex gap-2">

                        <button
                            type="button"
                            disabled={page <= 1}
                            onClick={() => setPage(value => value - 1)}
                            className="rounded-lg border border-gray-200 p-2 disabled:opacity-40"
                        >

                            <ChevronLeft size={18} />

                        </button>


                        <button
                            type="button"
                            disabled={page >= totalPages}
                            onClick={() => setPage(value => value + 1)}
                            className="rounded-lg border border-gray-200 p-2 disabled:opacity-40"
                        >

                            <ChevronRight size={18} />

                        </button>

                    </div>

                </div>

            )}


            {/* Review Modal */}

            {selected && (

                <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/60 p-4">

                    <div className="my-8 w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl">


                        {/* Modal Header */}

                        <div className="flex items-center justify-between border-b border-gray-200 p-5 md:p-6">

                            <div>

                                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                                    Editorial Review
                                </p>

                                <h2 className="mt-1 text-xl font-bold text-gray-900">
                                    Review Submission
                                </h2>

                            </div>


                            <button
                                type="button"
                                onClick={closeReview}
                                disabled={submitting}
                                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                            >

                                <X size={21} />

                            </button>

                        </div>


                        {/* Modal Body */}

                        <div className="max-h-[75vh] overflow-y-auto p-5 md:p-6">

                            <div className="mb-6">

                                <div className="flex flex-wrap items-center gap-3">

                                    <h3 className="text-2xl font-bold text-gray-900">
                                        {selected.title}
                                    </h3>

                                    <StatusBadge status={selected.status} />

                                </div>


                                <p className="mt-3 text-sm text-gray-500">
                                    Contributor: {selected.author_username || "Unknown"}
                                </p>


                                <p className="mt-3 text-sm leading-6 text-gray-600">
                                    {selected.excerpt}
                                </p>


                                {selected.image && (

                                    <img
                                        src={selected.image}
                                        alt={selected.title}
                                        className="mt-5 max-h-80 w-full rounded-xl object-cover"
                                    />

                                )}

                            </div>


                            <div className="rounded-xl border border-gray-200 bg-gray-50 p-5">

                                <h4 className="mb-4 font-bold text-gray-900">
                                    Submitted Content
                                </h4>

                                <div
                                    className="prose max-w-none whitespace-pre-wrap break-words text-sm leading-7 text-gray-700"
                                >
                                    {selected.body}
                                </div>

                            </div>


                            {/* Review Form */}

                            <form
                                onSubmit={submitReview}
                                className="mt-7 space-y-5"
                            >

                                <div>

                                    <label className="mb-2 block text-sm font-semibold text-gray-800">
                                        Editorial Decision
                                    </label>

                                    <select
                                        value={decision}
                                        onChange={event => setDecision(event.target.value)}
                                        className="w-full rounded-xl border border-gray-200 p-3 outline-none focus:border-indigo-500"
                                    >

                                        {DECISIONS.map(option => (

                                            <option
                                                key={option.value}
                                                value={option.value}
                                            >
                                                {option.label}
                                            </option>

                                        ))}

                                    </select>

                                </div>


                                <div>

                                    <label className="mb-2 block text-sm font-semibold text-gray-800">
                                        Feedback to Contributor
                                    </label>

                                    <textarea
                                        value={feedback}
                                        onChange={event => setFeedback(event.target.value)}
                                        rows={6}
                                        placeholder="Explain your decision and provide constructive editorial feedback..."
                                        className="w-full resize-y rounded-xl border border-gray-200 p-4 text-sm outline-none focus:border-indigo-500"
                                    />

                                    <p className="mt-2 text-xs text-gray-500">

                                        Feedback is required when requesting revisions
                                        or rejecting a submission.

                                    </p>

                                </div>


                                {isEditor && decision === "approved" && (

                                    <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-4 text-sm leading-6 text-yellow-900">

                                        <strong>Approval recommendation:</strong>{" "}

                                        Your approval records an editorial recommendation.
                                        It does not publish the content. Final approval
                                        must follow the platform's publishing workflow.

                                    </div>

                                )}


                                {error && (

                                    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                                        {error}
                                    </div>

                                )}


                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 p-4 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >

                                    {submitting ? (

                                        <>
                                            <Loader2 size={18} className="animate-spin" />
                                            Recording decision...
                                        </>

                                    ) : (

                                        <>
                                            <Send size={18} />
                                            Submit editorial decision
                                        </>

                                    )}

                                </button>

                            </form>

                        </div>

                    </div>

                </div>

            )}

        </div>

    );

}