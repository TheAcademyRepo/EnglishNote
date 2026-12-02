import { useEffect, useMemo, useState } from "react";

import {
    Search,
    History,
    CheckCircle2,
    XCircle,
    RefreshCw,
    Loader2,
    Clock,
} from "lucide-react";

import publishing from "../../services/publishing";


function extractItems(response) {

    if (Array.isArray(response)) {
        return response;
    }

    return response?.results || [];

}


function getDecisionStyle(decision) {

    const styles = {

        approved: {
            label: "Approved",
            className: "bg-green-100 text-green-700",
            icon: CheckCircle2,
        },

        rejected: {
            label: "Rejected",
            className: "bg-red-100 text-red-700",
            icon: XCircle,
        },

        revision: {
            label: "Revision Requested",
            className: "bg-orange-100 text-orange-700",
            icon: RefreshCw,
        },

    };

    return styles[decision] || {
        label: decision || "Unknown",
        className: "bg-gray-100 text-gray-700",
        icon: History,
    };

}


function formatDate(value) {

    if (!value) return "Date unavailable";

    return new Date(value).toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
    });

}


export default function ReviewHistory() {

    const [reviews, setReviews] = useState([]);

    const [search, setSearch] = useState("");

    const [filter, setFilter] = useState("all");

    const [loading, setLoading] = useState(true);

    const [refreshing, setRefreshing] = useState(false);

    const [error, setError] = useState("");


    async function loadHistory(refresh = false) {

        try {

            if (refresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const response = await publishing.reviewHistory();

            setReviews(extractItems(response));

        } catch (err) {

            setError(
                err?.response?.data?.detail ||
                "Unable to load editorial review history."
            );

        } finally {

            setLoading(false);
            setRefreshing(false);

        }

    }


    useEffect(() => {

        loadHistory();

    }, []);


    const filteredReviews = useMemo(() => {

        return reviews.filter(review => {

            const matchesSearch =

                !search ||

                review.reviewer_username?.toLowerCase().includes(search.toLowerCase()) ||

                review.feedback?.toLowerCase().includes(search.toLowerCase()) ||

                String(review.content).includes(search);


            const matchesDecision =

                filter === "all" ||

                review.decision === filter;


            return matchesSearch && matchesDecision;

        });

    }, [reviews, search, filter]);


    if (loading) {

        return (

            <div className="flex min-h-36 items-center justify-center">

                <Loader2
                    size={28}
                    className="animate-spin text-indigo-600"
                />

            </div>

        );

    }


    return (

        <section className="space-y-5">


            {/* Header */}

            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">

                <div>

                    <h2 className="text-xl font-bold text-gray-900">
                        Editorial Review History
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                        Review decisions and feedback recorded by the editorial team.
                    </p>

                </div>


                <button
                    type="button"
                    onClick={() => loadHistory(true)}
                    disabled={refreshing}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >

                    <RefreshCw
                        size={16}
                        className={refreshing ? "animate-spin" : ""}
                    />

                    Refresh

                </button>

            </div>


            {/* Error */}

            {error && (

                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {error}
                </div>

            )}


            {/* Search */}

            <div className="flex flex-col gap-3 sm:flex-row">

                <div className="relative flex-1">

                    <Search
                        size={17}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                        value={search}
                        onChange={event => setSearch(event.target.value)}
                        placeholder="Search reviewer, feedback or content ID..."
                        className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
                    />

                </div>


                <select
                    value={filter}
                    onChange={event => setFilter(event.target.value)}
                    className="rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                >

                    <option value="all">All decisions</option>
                    <option value="approved">Approved</option>
                    <option value="revision">Revision requested</option>
                    <option value="rejected">Rejected</option>

                </select>

            </div>


            {/* Review Records */}

            {filteredReviews.length === 0 ? (

                <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">

                    <History
                        size={36}
                        className="mx-auto text-gray-300"
                    />

                    <h3 className="mt-4 font-bold text-gray-900">
                        No review records found
                    </h3>

                    <p className="mt-2 text-sm text-gray-500">
                        Editorial decisions will appear here once reviews are recorded.
                    </p>

                </div>

            ) : (

                <div className="space-y-4">

                    {filteredReviews.map(review => {

                        const config = getDecisionStyle(review.decision);

                        const Icon = config.icon;

                        return (

                            <article
                                key={review.id}
                                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
                            >

                                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">

                                    <div>

                                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                                            Content reference
                                        </p>

                                        <h3 className="mt-1 break-all font-bold text-gray-900">
                                            {review.content}
                                        </h3>

                                        <p className="mt-2 text-sm text-gray-500">
                                            Reviewed by{" "}
                                            <strong className="text-gray-700">
                                                {review.reviewer_username || "Unknown reviewer"}
                                            </strong>
                                        </p>

                                    </div>


                                    <span
                                        className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold ${config.className}`}
                                    >

                                        <Icon size={15} />

                                        {config.label}

                                    </span>

                                </div>


                                <div className="mt-5 rounded-xl bg-gray-50 p-4">

                                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                                        Editorial feedback
                                    </p>

                                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-700">
                                        {review.feedback || "No written feedback was provided."}
                                    </p>

                                </div>


                                <div className="mt-4 flex items-center gap-2 text-xs text-gray-400">

                                    <Clock size={14} />

                                    {formatDate(review.created_at)}

                                </div>

                            </article>

                        );

                    })}

                </div>

            )}

        </section>

    );

}