import { useEffect, useState } from "react";

import dashboard from "../../services/dashboard";


const actionLabels = {

    invitation_sent: "Invitation Sent",

    user_role_changed: "User Role Changed",

    user_activated: "User Activated",

    user_deactivated: "User Deactivated",

    content_reviewed: "Content Reviewed",

    content_approved: "Content Approved",

    content_published: "Content Published",

    content_archived: "Content Archived",

};


export default function AdminActivityLogs() {

    const [logs, setLogs] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [action, setAction] = useState("");

    const loadLogs = async () => {

        try {

            setLoading(true);

            const data = await dashboard.activityLogs({
                action,
                page: 1,
            });

            setLogs(
                Array.isArray(data)
                    ? data
                    : data.results || []
            );

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to load activity logs."
            );

        } finally {

            setLoading(false);

        }

    };

    useEffect(() => {

        loadLogs();

    }, [action]);

    return (

        <section className="space-y-6">

            <div>

                <h2 className="text-2xl font-bold">
                    Administrative Activity Logs
                </h2>

                <p className="text-gray-500">
                    Review important actions performed on the platform.
                </p>

            </div>

            <div className="flex flex-wrap gap-3">

                <select
                    value={action}
                    onChange={(e) => setAction(e.target.value)}
                    className="rounded border p-3"
                >

                    <option value="">
                        All Activities
                    </option>

                    {Object.entries(actionLabels).map(
                        ([value, label]) => (

                            <option key={value} value={value}>
                                {label}
                            </option>

                        )
                    )}

                </select>

                <button
                    onClick={loadLogs}
                    className="rounded bg-blue-600 px-4 py-2 text-white"
                >
                    Refresh
                </button>

            </div>

            {error && (

                <p className="rounded bg-red-100 p-3 text-red-700">
                    {error}
                </p>

            )}

            {loading ? (

                <p>Loading activity history...</p>

            ) : (

                <div className="space-y-3">

                    {logs.map((log) => (

                        <article
                            key={log.id}
                            className="rounded-lg border bg-white p-5"
                        >

                            <div className="flex flex-wrap items-center justify-between gap-3">

                                <h3 className="font-semibold">
                                    {actionLabels[log.action] || log.action}
                                </h3>

                                <span className="text-sm text-gray-500">
                                    {new Date(
                                        log.created_at
                                    ).toLocaleString()}
                                </span>

                            </div>

                            <p className="mt-2">
                                {log.description}
                            </p>

                            <div className="mt-3 text-sm text-gray-500">

                                <p>
                                    Performed by: {log.actor_username || "System"}
                                </p>

                                {log.target_type && (

                                    <p>
                                        Target: {log.target_type}
                                        {log.target_id
                                            ? ` #${log.target_id}`
                                            : ""}
                                    </p>

                                )}

                            </div>

                        </article>

                    ))}

                    {logs.length === 0 && (

                        <p className="rounded border p-6 text-center text-gray-500">
                            No activity records found.
                        </p>

                    )}

                </div>

            )}

        </section>

    );

}