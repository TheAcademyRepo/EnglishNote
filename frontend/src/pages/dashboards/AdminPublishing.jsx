import { useEffect, useState } from "react";

import publishing from "../../services/publishing";

export default function AdminPublishing() {

    const [items, setItems] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [message, setMessage] = useState("");

    const loadContent = async () => {

        try {

            setLoading(true);

            const [inReview, approved, published] =
                await Promise.all([
                    publishing.manage({
                        status: "in_review",
                    }),
                    publishing.manage({
                        status: "approved",
                    }),
                    publishing.manage({
                        status: "published",
                    }),
                ]);

            const combined = [
                ...(inReview.results || inReview),
                ...(approved.results || approved),
                ...(published.results || published),
            ];

            const unique = Array.from(
                new Map(
                    combined.map((item) => [
                        item.id,
                        item,
                    ])
                ).values()
            );

            setItems(unique);

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to load publishing content."
            );

        } finally {

            setLoading(false);

        }

    };

    useEffect(() => {

        loadContent();

    }, []);

    const approveContent = async (item) => {

        try {

            setError("");
            setMessage("");

            await publishing.finalApproval(
                item.id,
                "Approved by the Administrator."
            );

            setMessage(
                `"${item.title}" has received final approval.`
            );

            await loadContent();

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to approve content."
            );

        }

    };

    const publishContent = async (item) => {

        try {

            setError("");
            setMessage("");

            await publishing.publish(item.id);

            setMessage(
                `"${item.title}" has been published.`
            );

            await loadContent();

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to publish content."
            );

        }

    };

    const archiveContent = async (item) => {

        const confirmed = window.confirm(
            `Are you sure you want to archive "${item.title}"?`
        );

        if (!confirmed) return;

        try {

            setError("");
            setMessage("");

            await publishing.archive(item.id);

            setMessage("Content archived successfully.");

            await loadContent();

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to archive content."
            );

        }

    };

    if (loading) {

        return <p>Loading publishing records...</p>;

    }

    return (

        <section className="space-y-6">

            <div>

                <h2 className="text-2xl font-bold">
                    Publishing Management
                </h2>

                <p className="text-gray-500">
                    Review recommendations, approve and publish content.
                </p>

            </div>

            {error && (

                <p className="rounded bg-red-100 p-3 text-red-700">
                    {error}
                </p>

            )}

            {message && (

                <p className="rounded bg-green-100 p-3 text-green-700">
                    {message}
                </p>

            )}

            <div className="space-y-4">

                {items.map((item) => (

                    <article
                        key={item.id}
                        className="space-y-3 rounded-lg border p-5"
                    >

                        <div className="flex flex-wrap items-center justify-between gap-3">

                            <h3 className="text-lg font-bold">
                                {item.title}
                            </h3>

                            <span className="rounded bg-gray-100 px-3 py-1 text-sm">
                                {item.status}
                            </span>

                        </div>

                        <p className="text-sm text-gray-500">
                            Author: {item.author_username}
                        </p>

                        <p>
                            {item.excerpt}
                        </p>

                        {item.review_notes && (

                            <div className="rounded bg-blue-50 p-3">

                                <strong>
                                    Editorial feedback
                                </strong>

                                <p>
                                    {item.review_notes}
                                </p>

                            </div>

                        )}

                        <div className="flex flex-wrap gap-3">

                            {item.status === "in_review" && (

                                <button
                                    onClick={() =>
                                        approveContent(item)
                                    }
                                    className="rounded bg-green-600 px-4 py-2 text-white"
                                >
                                    Give Final Approval
                                </button>

                            )}

                            {item.status === "approved" && (

                                <button
                                    onClick={() =>
                                        publishContent(item)
                                    }
                                    className="rounded bg-blue-600 px-4 py-2 text-white"
                                >
                                    Publish Now
                                </button>

                            )}

                            {[
                                "published",
                                "approved",
                            ].includes(item.status) && (

                                <button
                                    onClick={() =>
                                        archiveContent(item)
                                    }
                                    className="rounded bg-gray-800 px-4 py-2 text-white"
                                >
                                    Archive
                                </button>

                            )}

                        </div>

                    </article>

                ))}

                {items.length === 0 && (

                    <p className="rounded border p-6 text-center text-gray-500">
                        No content requires administrative action.
                    </p>

                )}

            </div>

        </section>

    );

}