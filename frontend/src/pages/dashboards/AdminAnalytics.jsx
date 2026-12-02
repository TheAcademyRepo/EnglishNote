import { useEffect, useState } from "react";

import dashboard from "../../services/dashboard";


function StatCard({ title, value, description }) {

    return (

        <div className="rounded-xl border bg-white p-5 shadow-sm">

            <p className="text-sm text-gray-500">
                {title}
            </p>

            <h3 className="mt-3 text-3xl font-bold">
                {value ?? 0}
            </h3>

            {description && (

                <p className="mt-2 text-sm text-gray-500">
                    {description}
                </p>

            )}

        </div>

    );

}


export default function AdminAnalytics() {

    const [statistics, setStatistics] = useState(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const loadStatistics = async () => {

        try {

            setLoading(true);

            const data = await dashboard.statistics();

            setStatistics(data);

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                err.response?.data?.error ||
                "Unable to load platform statistics."
            );

        } finally {

            setLoading(false);

        }

    };

    useEffect(() => {

        loadStatistics();

    }, []);

    if (loading) {

        return <p>Loading platform analytics...</p>;

    }

    if (error) {

        return (

            <p className="rounded bg-red-100 p-4 text-red-700">
                {error}
            </p>

        );

    }

    if (!statistics) return null;

    const users = statistics.users || {};

    const content = statistics.content || {};

    const engagement = statistics.engagement || {};

    const learning = statistics.learning || {};

    return (

        <section className="space-y-8">

            <div className="flex flex-wrap items-center justify-between gap-3">

                <div>

                    <h2 className="text-2xl font-bold">
                        Platform Analytics
                    </h2>

                    <p className="text-gray-500">
                        Monitor platform growth and engagement.
                    </p>

                </div>

                <button
                    onClick={loadStatistics}
                    className="rounded bg-blue-600 px-4 py-2 text-white"
                >
                    Refresh Statistics
                </button>

            </div>


            {/* USER STATISTICS */}

            <div>

                <h3 className="mb-4 text-xl font-semibold">
                    User Statistics
                </h3>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                    <StatCard
                        title="Total Users"
                        value={users.total}
                    />

                    <StatCard
                        title="Active Users"
                        value={users.active}
                    />

                    <StatCard
                        title="Inactive Users"
                        value={users.inactive}
                    />

                </div>

            </div>


            {/* CONTENT STATISTICS */}

            <div>

                <h3 className="mb-4 text-xl font-semibold">
                    Content Statistics
                </h3>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                    <StatCard
                        title="Total Content"
                        value={content.total}
                    />

                    <StatCard
                        title="Published Content"
                        value={content.published}
                    />

                    <StatCard
                        title="Drafts"
                        value={content.drafts}
                    />

                    <StatCard
                        title="Pending Review"
                        value={content.pending}
                    />

                    <StatCard
                        title="Rejected Content"
                        value={content.rejected}
                    />

                </div>

            </div>


            {/* ENGAGEMENT STATISTICS */}

            <div>

                <h3 className="mb-4 text-xl font-semibold">
                    Platform Engagement
                </h3>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

                    <StatCard
                        title="Likes"
                        value={engagement.likes}
                    />

                    <StatCard
                        title="Comments"
                        value={engagement.comments}
                    />

                    <StatCard
                        title="Bookmarks"
                        value={engagement.bookmarks}
                    />

                    <StatCard
                        title="Shares"
                        value={engagement.shares}
                    />

                </div>

            </div>


            {/* LEARNING STATISTICS */}

            <div>

                <h3 className="mb-4 text-xl font-semibold">
                    Learning Resources
                </h3>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                    <StatCard
                        title="Subjects"
                        value={learning.subjects}
                    />

                    <StatCard
                        title="Topics"
                        value={learning.topics}
                    />

                    <StatCard
                        title="Lessons"
                        value={learning.lessons}
                    />

                </div>

            </div>

        </section>

    );

}