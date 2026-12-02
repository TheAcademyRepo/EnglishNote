import { useEffect, useState } from "react";

import adminDashboard from "../../services/adminDashboard";

const actionLabels = {
    user_role_changed: "User role changed",
    user_activated: "User activated",
    user_deactivated: "User deactivated",
    invitation_sent: "Invitation sent",
    content_reviewed: "Content reviewed",
    content_approved: "Content approved",
    content_published: "Content published",
    content_archived: "Content archived",
};

export default function AdminActivity() {

    const [activities, setActivities] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    useEffect(() => {

        const loadActivity = async () => {

            try {

                const response =
                    await adminDashboard.activity();

                setActivities(
                    Array.isArray(response)
                        ? response
                        : response.results || []
                );

            } catch (err) {

                setError(
                    err.response?.data?.detail ||
                    "Unable to load activity records."
                );

            } finally {

                setLoading(false);

            }

        };

        loadActivity();

    }, []);

    if (loading) {

        return <p>Loading activity records...</p>;

    }

    return (

        <section className="space-y-5">

            <div>

                <h2 className="text-2xl font-bold">
                    Administrative Activity
                </h2>

                <p className="text-gray-500">
                    Review important actions performed on the platform.
                </p>

            </div>

            {error && (

                <p className="rounded bg-red-100 p-3 text-red-700">
                    {error}
                </p>

            )}

            <div className="space-y-3">

                {activities.map((item) => (

                    <article
                        key={item.id}
                        className="rounded-lg border bg-white p-5"
                    >

                        <div className="flex flex-wrap justify-between gap-3">

                            <h3 className="font-bold">
                                {actionLabels[item.action] || item.action}
                            </h3>

                            <span className="text-sm text-gray-500">
                                {new Date(
                                    item.created_at
                                ).toLocaleString()}
                            </span>

                        </div>

                        <p className="mt-2 text-gray-700">
                            {item.description}
                        </p>

                        <p className="mt-3 text-sm text-gray-500">
                            Performed by:{" "}
                            {item.actor_username || "Deleted account"}
                        </p>

                    </article>

                ))}

                {activities.length === 0 && !error && (

                    <p className="rounded-lg border p-6 text-center text-gray-500">
                        No administrative activities recorded yet.
                    </p>

                )}

            </div>

        </section>

    );

}