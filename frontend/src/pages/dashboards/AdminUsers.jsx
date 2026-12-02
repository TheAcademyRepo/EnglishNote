import { useEffect, useState } from "react";

import administration from "../../services/administration";

const roles = [
    "student",
    "contributor",
    "author",
    "editor",
    "administrator",
    "super_administrator",
];

export default function AdminUsers({ isSuperAdmin }) {

    const [users, setUsers] = useState([]);
    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const loadUsers = async () => {

        try {

            setLoading(true);
            setError("");

            const data = await administration.users({
                search,
                role: roleFilter,
            });

            setUsers(data.results || []);

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to load users."
            );

        } finally {

            setLoading(false);

        }
    };

    useEffect(() => {
        loadUsers();
    }, [search, roleFilter]);

    const changeRole = async (userId) => {

        const confirmed = window.confirm(
            "Are you sure you want to change this user's role to Student?"
        );

        if (!confirmed) return;

        try {

            setError("");
            setMessage("");

            await administration.updateRole(
                userId,
                "student"
            );

            setMessage(
                "User has been changed to Student successfully."
            );

            await loadUsers();

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to update user role."
            );

        }
    };

    const toggleAccount = async (user) => {

        const action = user.is_active
            ? "deactivate"
            : "activate";

        const confirmed = window.confirm(
            `Are you sure you want to ${action} this account?`
        );

        if (!confirmed) return;

        try {

            setError("");
            setMessage("");

            await administration.updateAccountStatus(
                user.id,
                !user.is_active
            );

            setMessage(
                `Account ${action}d successfully.`
            );

            await loadUsers();

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to update account."
            );

        }
    };

    if (loading) {
        return <p>Loading users...</p>;
    }

    return (

        <section className="space-y-6">

            <div>

                <h2 className="text-2xl font-bold">
                    User Management
                </h2>

                <p className="text-gray-500">
                    Manage platform users, account status and permitted role changes.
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

            <div className="flex flex-col gap-3 md:flex-row">

                <input
                    type="text"
                    placeholder="Search username or email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full rounded border p-3"
                />

                <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="rounded border p-3"
                >

                    <option value="">
                        All roles
                    </option>

                    {roles.map((role) => (

                        <option key={role} value={role}>
                            {role.replaceAll("_", " ")}
                        </option>

                    ))}

                </select>

            </div>

            <div className="overflow-x-auto rounded-lg border">

                <table className="w-full text-left text-sm">

                    <thead className="bg-gray-100">

                        <tr>
                            <th className="p-3">User</th>
                            <th className="p-3">Role</th>
                            <th className="p-3">Email</th>
                            <th className="p-3">Status</th>
                            <th className="p-3">Actions</th>
                        </tr>

                    </thead>

                    <tbody>

                        {users.map((user) => {

                            const protectedAccount =
                                user.is_superuser ||
                                user.role === "super_administrator";

                            const isAdministrator =
                                user.role === "administrator";

                            const canModify =
                                !protectedAccount &&
                                (!isAdministrator || isSuperAdmin);

                            const canDemote =
                                canModify &&
                                user.role !== "student";

                            return (

                                <tr
                                    key={user.id}
                                    className="border-t"
                                >

                                    <td className="p-3">

                                        <p className="font-semibold">
                                            {user.username}
                                        </p>

                                        <p className="text-gray-500">
                                            ID: {user.id}
                                        </p>

                                    </td>

                                    <td className="p-3 capitalize">

                                        {user.role?.replaceAll("_", " ")}

                                    </td>

                                    <td className="p-3">

                                        <p>{user.email}</p>

                                        <span
                                            className={
                                                user.email_verified
                                                    ? "text-green-600"
                                                    : "text-orange-600"
                                            }
                                        >
                                            {user.email_verified
                                                ? "Verified"
                                                : "Unverified"}
                                        </span>

                                    </td>

                                    <td className="p-3">

                                        <span
                                            className={
                                                user.is_active
                                                    ? "text-green-600"
                                                    : "text-red-600"
                                            }
                                        >
                                            {user.is_active
                                                ? "Active"
                                                : "Inactive"}
                                        </span>

                                    </td>

                                    <td className="space-y-2 p-3">

                                        {protectedAccount ? (

                                            <span className="text-gray-500">
                                                Protected account
                                            </span>

                                        ) : canModify ? (

                                            <>

                                                {canDemote && (

                                                    <button
                                                        type="button"
                                                        onClick={() => changeRole(user.id)}
                                                        className="block rounded bg-orange-600 px-3 py-2 text-white hover:bg-orange-700"
                                                    >
                                                        Demote to Student
                                                    </button>

                                                )}

                                                <button
                                                    type="button"
                                                    onClick={() => toggleAccount(user)}
                                                    className="rounded bg-gray-800 px-3 py-2 text-white"
                                                >
                                                    {user.is_active
                                                        ? "Deactivate"
                                                        : "Activate"}
                                                </button>

                                            </>

                                        ) : (

                                            <span className="text-gray-500">
                                                Restricted account
                                            </span>

                                        )}

                                    </td>

                                </tr>

                            );

                        })}

                    </tbody>

                </table>

                {users.length === 0 && (

                    <p className="p-6 text-center text-gray-500">
                        No users found.
                    </p>

                )}

            </div>

        </section>

    );

}