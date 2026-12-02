import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import publishing from "../../services/publishing";

const STATUSES = [
    { value: "", label: "All Content" },
    { value: "draft", label: "Drafts" },
    { value: "submitted", label: "Submitted" },
    { value: "in_review", label: "Under Review" },
    { value: "revision", label: "Needs Revision" },
    { value: "approved", label: "Approved" },
    { value: "published", label: "Published" },
    { value: "rejected", label: "Rejected" },
];

export default function MyContent() {

    const [items, setItems] = useState([]);
    const [statusFilter, setStatusFilter] = useState("");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadContent = useCallback(async () => {

        setLoading(true);
        setError("");

        try {

            const params = {};

            if (statusFilter) {
                params.status = statusFilter;
            }

            const response = await publishing.manage(params);

            setItems(
                Array.isArray(response)
                    ? response
                    : response.results || []
            );

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to load your content."
            );

        } finally {

            setLoading(false);

        }

    }, [statusFilter]);

    useEffect(() => {

        loadContent();

    }, [loadContent]);

    const handleDelete = async (item) => {

        const confirmed = window.confirm(
            `Are you sure you want to delete "${item.title}"?`
        );

        if (!confirmed) return;

        try {

            await publishing.delete(item.slug);

            setItems(previous =>
                previous.filter(content => content.id !== item.id)
            );

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to delete this content."
            );

        }

    };

    const statusClass = (status) => {

        const classes = {
            draft: "bg-gray-100 text-gray-700",
            submitted: "bg-blue-100 text-blue-700",
            in_review: "bg-yellow-100 text-yellow-700",
            revision: "bg-orange-100 text-orange-700",
            approved: "bg-green-100 text-green-700",
            published: "bg-green-100 text-green-700",
            rejected: "bg-red-100 text-red-700",
        };

        return classes[status] || "bg-gray-100 text-gray-700";

    };

    return (

        <section className="mt-10">

            <div className="mb-5 flex flex-wrap items-center justify-between gap-4">

                <h2 className="text-2xl font-bold">
                    My Content
                </h2>

                <Link
                    to="/create-content"
                    className="rounded-lg bg-blue-600 px-5 py-3 text-white hover:bg-blue-700"
                >
                    Create Content
                </Link>

            </div>

            <div className="mb-6">

                <label className="mb-2 block font-medium">
                    Filter by Status
                </label>

                <select
                    value={statusFilter}
                    onChange={event => setStatusFilter(event.target.value)}
                    className="w-full rounded-lg border p-3 md:w-72"
                >

                    {STATUSES.map(status => (

                        <option
                            key={status.value}
                            value={status.value}
                        >
                            {status.label}
                        </option>

                    ))}

                </select>

            </div>

            {error && (

                <div className="mb-5 rounded-lg bg-red-100 p-4 text-red-700">
                    {error}
                </div>

            )}

            {loading ? (

                <p>Loading your content...</p>

            ) : items.length === 0 ? (

                <div className="rounded-xl bg-gray-50 p-8 text-center">

                    <p className="text-gray-500">
                        No content found.
                    </p>

                </div>

            ) : (

                <div className="space-y-4">

                    {items.map(item => (

                        <article
                            key={item.id}
                            className="rounded-xl border bg-white p-5 shadow-sm"
                        >

                            <div className="flex flex-wrap items-start justify-between gap-4">

                                <div className="min-w-0 flex-1">

                                    <h3 className="text-xl font-semibold">
                                        {item.title}
                                    </h3>

                                    <p className="mt-2 text-sm text-gray-500">

                                        {item.content_type} ·

                                        {" "}

                                        {new Date(
                                            item.updated_at
                                        ).toLocaleDateString()}

                                    </p>

                                    <p className="mt-3 text-sm text-gray-600">
                                        {item.excerpt}
                                    </p>

                                    <span
                                        className={`mt-4 inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusClass(item.status)}`}
                                    >
                                        {item.status?.replaceAll("_", " ")}
                                    </span>

                                    {item.review_notes && (

                                        <div className="mt-4 rounded-lg bg-blue-50 p-3">

                                            <p className="font-semibold text-blue-800">
                                                Editorial Feedback
                                            </p>

                                            <p className="mt-1 text-sm text-blue-700">
                                                {item.review_notes}
                                            </p>

                                        </div>

                                    )}

                                    {item.rejection_reason && (

                                        <div className="mt-4 rounded-lg bg-red-50 p-3">

                                            <p className="font-semibold text-red-800">
                                                Rejection Reason
                                            </p>

                                            <p className="mt-1 text-sm text-red-700">
                                                {item.rejection_reason}
                                            </p>

                                        </div>

                                    )}

                                </div>

                                <div className="flex flex-wrap gap-2">

                                    <Link
                                        to={`/edit-content/${item.slug}`}
                                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
                                    >
                                        Edit
                                    </Link>

                                    <button
                                        type="button"
                                        onClick={() => handleDelete(item)}
                                        className="rounded-lg bg-red-100 px-4 py-2 text-sm text-red-700 hover:bg-red-200"
                                    >
                                        Delete
                                    </button>

                                </div>

                            </div>

                        </article>

                    ))}

                </div>

            )}

        </section>

    );

}