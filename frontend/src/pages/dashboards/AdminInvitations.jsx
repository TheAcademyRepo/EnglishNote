import { useCallback, useEffect, useState } from "react";

import administration from "../../services/administration";

export default function AdminInvitations({ isSuperAdmin }) {

    const [email, setEmail] = useState("");
    const [role, setRole] = useState("contributor");

    const [invitations, setInvitations] = useState([]);

    const [statusFilter, setStatusFilter] = useState("");

    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [revoking, setRevoking] = useState(null);

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const loadInvitations = useCallback(async () => {

        setLoading(true);

        try {

            const params = statusFilter
                ? { status: statusFilter }
                : {};

            const data = await administration.invitations(params);

            setInvitations(data.results || []);

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to load invitations."
            );

        } finally {

            setLoading(false);

        }

    }, [statusFilter]);

    useEffect(() => {

        loadInvitations();

    }, [loadInvitations]);

    const handleSubmit = async (e) => {

        e.preventDefault();

        setSubmitting(true);
        setMessage("");
        setError("");

        try {

            const response = await administration.invite({
                email: email.trim().toLowerCase(),
                role,
            });

            setMessage(
                response.detail ||
                "Invitation sent successfully."
            );

            setEmail("");

            await loadInvitations();

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to send invitation."
            );

        } finally {

            setSubmitting(false);

        }

    };

    const handleRevoke = async (id) => {

        const confirmed = window.confirm(
            "Are you sure you want to revoke this invitation?"
        );

        if (!confirmed) return;

        setRevoking(id);
        setError("");
        setMessage("");

        try {

            const response = await administration.revokeInvitation(id);

            setMessage(response.detail);

            await loadInvitations();

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to revoke invitation."
            );

            await loadInvitations();

        } finally {

            setRevoking(null);

        }

    };

    const formatDate = (value) => {

        if (!value) return "—";

        return new Date(value).toLocaleString();

    };

    return (

        <section className="space-y-8">

            <div>

                <h2 className="text-2xl font-bold">
                    Platform Invitations
                </h2>

                <p className="text-gray-500">
                    Invite trusted people to join EnglishNote
                    with privileged platform roles.
                </p>

            </div>

            {message && (
                <div className="rounded bg-green-100 p-3 text-green-700">
                    {message}
                </div>
            )}

            {error && (
                <div className="rounded bg-red-100 p-3 text-red-700">
                    {error}
                </div>
            )}

            {/* CREATE INVITATION */}

            <form
                onSubmit={handleSubmit}
                className="max-w-xl space-y-4 rounded-lg border bg-white p-5"
            >

                <h3 className="text-lg font-semibold">
                    Create Invitation
                </h3>

                <div>

                    <label className="mb-2 block font-medium">
                        Email Address
                    </label>

                    <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full rounded border p-3"
                        placeholder="person@example.com"
                    />

                </div>

                <div>

                    <label className="mb-2 block font-medium">
                        Assign Role
                    </label>

                    <select
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="w-full rounded border p-3"
                    >

                        <option value="contributor">
                            Contributor
                        </option>

                        <option value="author">
                            Author
                        </option>

                        <option value="editor">
                            Editor
                        </option>

                        {isSuperAdmin && (
                            <option value="administrator">
                                Administrator
                            </option>
                        )}

                    </select>

                </div>

                <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded bg-blue-600 p-3 font-semibold text-white disabled:opacity-50"
                >
                    {submitting
                        ? "Sending invitation..."
                        : "Send Invitation"}
                </button>

                <p className="text-sm text-gray-500">
                    Invitations expire after 48 hours.
                    The invited person must verify their email
                    and accept using the invited account.
                </p>

            </form>

            {/* INVITATION HISTORY */}

            <div className="space-y-4">

                <div className="flex flex-wrap items-center justify-between gap-3">

                    <h3 className="text-xl font-semibold">
                        Invitation History
                    </h3>

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="rounded border p-2"
                    >

                        <option value="">
                            All Invitations
                        </option>

                        <option value="pending">
                            Pending
                        </option>

                        <option value="accepted">
                            Accepted
                        </option>

                        <option value="expired">
                            Expired
                        </option>

                        <option value="revoked">
                            Revoked
                        </option>

                    </select>

                </div>

                {loading ? (

                    <p>Loading invitations...</p>

                ) : invitations.length === 0 ? (

                    <p className="rounded border p-5 text-gray-500">
                        No invitations found.
                    </p>

                ) : (

                    <div className="overflow-x-auto rounded-lg border">

                        <table className="w-full text-left text-sm">

                            <thead className="bg-gray-100">

                                <tr>

                                    <th className="p-3">Email</th>
                                    <th className="p-3">Role</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3">Expires</th>
                                    <th className="p-3">Action</th>

                                </tr>

                            </thead>

                            <tbody>

                                {invitations.map((invitation) => (

                                    <tr
                                        key={invitation.id}
                                        className="border-t"
                                    >

                                        <td className="p-3">
                                            {invitation.email}
                                        </td>

                                        <td className="p-3 capitalize">
                                            {invitation.role.replaceAll("_", " ")}
                                        </td>

                                        <td className="p-3">

                                            <span className="capitalize">
                                                {invitation.status}
                                            </span>

                                        </td>

                                        <td className="p-3">
                                            {formatDate(invitation.expires_at)}
                                        </td>

                                        <td className="p-3">

                                            {invitation.status === "pending" && (

                                                <button
                                                    onClick={() => handleRevoke(invitation.id)}
                                                    disabled={revoking === invitation.id}
                                                    className="rounded bg-red-600 px-3 py-2 text-white disabled:opacity-50"
                                                >
                                                    {revoking === invitation.id
                                                        ? "Revoking..."
                                                        : "Revoke"}
                                                </button>

                                            )}

                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}

            </div>

        </section>

    );

}