import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
    Search,
    RefreshCw,
    Edit3,
    Trash2,
    Plus,
    Folder,
    Save,
    X,
    AlertTriangle,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

import DashboardLayout from "../../components/dashboards/DashboardLayout";

import { getDashboardNavigation } from "./dashboardNavigation";

import api from "../../services/api";

const CONFIG = {
    category: {
        title: "Category Management",
        description: "Organize content into categories.",
        endpoint: "/categories/",
        field: "name",
        createPath: "/dashboard/categories/create",
        allowedRoles: [
            "administrator",
            "super_administrator",
        ],
    },

    subject: {
        title: "Subject Management",
        description: "Manage subjects in the learning library.",
        endpoint: "/subjects/",
        field: "title",
        createPath: "/dashboard/subjects/create",
        allowedRoles: [
            "editor",
            "author",
            "administrator",
            "super_administrator",
        ],
    },

    topic: {
        title: "Topic Management",
        description: "Manage topics and their parent subjects.",
        endpoint: "/topics/",
        field: "name",
        createPath: "/dashboard/topics/create",
        allowedRoles: [
            "editor",
            "author",
            "administrator",
            "super_administrator",
        ],
    },
};

function normalizeList(response) {
    if (Array.isArray(response)) {
        return response;
    }

    return response?.results || [];
}

export default function TaxonomyManagementPage({ kind }) {
    const config = CONFIG[kind];

    const { user } = useAuth();

    const role = user?.role;

    const allowed = config?.allowedRoles.includes(role);

    const [items, setItems] = useState([]);
    const [subjects, setSubjects] = useState([]);

    const [search, setSearch] = useState("");

    const [editing, setEditing] = useState(null);
    const [image, setImage] = useState(null);

    const [form, setForm] = useState({
        name: "",
        title: "",
        subject: "",
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const navigation = getDashboardNavigation(role);

    const loadItems = useCallback(async (refresh = false) => {
        if (refresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {
            const response = await api.get(config.endpoint);

            setItems(normalizeList(response.data));

            if (kind === "topic") {
                const subjectResponse = await api.get("/subjects/");

                setSubjects(normalizeList(subjectResponse.data));
            }
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                `Unable to load ${kind} records.`
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [config.endpoint, kind]);

    useEffect(() => {
        if (allowed) {
            loadItems();
        } else {
            setLoading(false);
        }
    }, [allowed, loadItems]);

    const filteredItems = useMemo(() => {
        return items.filter((item) => {
            const value =
                item.name ||
                item.title ||
                "";

            return value.toLowerCase().includes(search.toLowerCase());
        });
    }, [items, search]);

    const startEditing = (item) => {
        setEditing(item);
        setImage(null);

        setForm({
            name: item.name || "",
            title: item.title || "",
            subject: item.subject ? String(item.subject) : "",
        });

        setError("");
        setMessage("");
    };

    const cancelEditing = () => {
        setEditing(null);
        setImage(null);

        setForm({
            name: "",
            title: "",
            subject: "",
        });
    };

    const saveChanges = async (event) => {
        event.preventDefault();

        if (!editing) {
            return;
        }

        const fieldValue =
            kind === "subject"
                ? form.title.trim()
                : form.name.trim();

        if (!fieldValue) {
            setError("The name field is required.");
            return;
        }

        if (kind === "topic" && !form.subject) {
            setError("Please select a parent subject.");
            return;
        }

        const payload = new FormData();
        payload.append(config.field, fieldValue);
        if (kind === "topic") payload.append("subject", String(Number(form.subject)));
        if (image) payload.append("image", image);

        setSaving(true);
        setError("");
        setMessage("");

        try {
            const response = await api.patch(
                `${config.endpoint}${editing.slug}/`,
                payload
            );

            setItems((current) =>
                current.map((item) =>
                    item.id === editing.id
                        ? response.data
                        : item
                )
            );

            setMessage("Record updated successfully.");

            cancelEditing();
        } catch (err) {
            const data = err.response?.data;

            setError(
                data?.detail ||
                Object.entries(data || {})
                    .map(([key, value]) =>
                        `${key}: ${
                            Array.isArray(value)
                                ? value.join(", ")
                                : String(value)
                        }`
                    )
                    .join(" | ") ||
                "Unable to update this record."
            );
        } finally {
            setSaving(false);
        }
    };

    const deleteItem = async (item) => {
        let warning = `Delete "${item.name || item.title}"?`;

        if (kind === "subject") {
            warning +=
                "\n\nWARNING: The backend uses cascading deletion. Topics and notes belonging to this subject may also be deleted.";
        }

        if (kind === "category") {
            warning +=
                "\n\nWARNING: Legacy posts using this category may also be deleted.";
        }

        if (!window.confirm(warning)) {
            return;
        }

        setError("");
        setMessage("");

        try {
            await api.delete(
                `${config.endpoint}${item.slug}/`
            );

            setItems((current) =>
                current.filter((record) => record.id !== item.id)
            );

            setMessage("Record deleted successfully.");
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to delete this record."
            );
        }
    };

    if (!config) {
        return (
            <div className="p-8 text-red-600">
                Unknown management resource.
            </div>
        );
    }

    return (
        <DashboardLayout
            title={config.title}
            subtitle={config.description}
            navigation={navigation}
        >
            <div className="space-y-7">

                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-bold">
                            {config.title}
                        </h2>

                        <p className="mt-2 text-sm text-slate-500">
                            {items.length} total record(s)
                        </p>
                    </div>

                    {allowed && (
                        <Link
                            to={config.createPath}
                            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
                        >
                            <Plus size={17} />
                            Create New
                        </Link>
                    )}
                </div>

                {!allowed && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
                        Your account role is not permitted to manage this resource.
                    </div>
                )}

                {error && (
                    <div
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                    >
                        {error}
                    </div>
                )}

                {message && (
                    <div
                        role="status"
                        className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
                    >
                        {message}
                    </div>
                )}

                {allowed && (
                    <>
                        <div className="flex flex-wrap gap-3 rounded-2xl border bg-white p-5">
                            <div className="relative min-w-[240px] flex-1">
                                <Search
                                    size={18}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                />

                                <input
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                    placeholder={`Search ${kind}...`}
                                    className="w-full rounded-xl border py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
                                />
                            </div>

                            <button
                                type="button"
                                onClick={() => loadItems(true)}
                                disabled={refreshing}
                                className="inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold hover:bg-slate-50"
                            >
                                <RefreshCw
                                    size={16}
                                    className={refreshing ? "animate-spin" : ""}
                                />
                                Refresh
                            </button>
                        </div>

                        {editing && (
                            <section className="rounded-2xl border border-indigo-200 bg-white p-6">
                                <div className="mb-5 flex items-center justify-between">
                                    <h3 className="text-lg font-bold">
                                        Edit {kind}
                                    </h3>

                                    <button
                                        type="button"
                                        onClick={cancelEditing}
                                        className="rounded-lg p-2 hover:bg-slate-100"
                                    >
                                        <X size={18} />
                                    </button>
                                </div>

                                <form
                                    onSubmit={saveChanges}
                                    className="space-y-5"
                                >
                                    <div>
                                        <label className="mb-2 block text-sm font-semibold">
                                            {kind === "subject"
                                                ? "Subject title"
                                                : `${kind} name`}
                                        </label>

                                        <input
                                            required
                                            value={
                                                kind === "subject"
                                                    ? form.title
                                                    : form.name
                                            }
                                            onChange={(event) =>
                                                setForm((current) => ({
                                                    ...current,
                                                    [kind === "subject"
                                                        ? "title"
                                                        : "name"]: event.target.value,
                                                }))
                                            }
                                            className="w-full rounded-xl border px-4 py-3 outline-none focus:border-indigo-500"
                                        />
                                    </div>

                                    {kind === "topic" && (
                                        <div>
                                            <label className="mb-2 block text-sm font-semibold">
                                                Parent Subject
                                            </label>

                                            <select
                                                required
                                                value={form.subject}
                                                onChange={(event) =>
                                                    setForm((current) => ({
                                                        ...current,
                                                        subject: event.target.value,
                                                    }))
                                                }
                                                className="w-full rounded-xl border bg-white px-4 py-3"
                                            >
                                                <option value="">
                                                    Select subject
                                                </option>

                                                {subjects.map((subject) => (
                                                    <option
                                                        key={subject.id}
                                                        value={subject.id}
                                                    >
                                                        {subject.title}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    )}

                                    <div>
                                        <label className="mb-2 block text-sm font-semibold">Image (optional)</label>
                                        {editing.image && <img src={editing.image} alt="Current taxonomy" className="mb-2 h-20 w-32 rounded-lg object-cover"/>}
                                        <input type="file" accept="image/*" onChange={event => setImage(event.target.files?.[0] || null)} className="block w-full text-sm text-slate-600"/>
                                    </div>

                                    <div className="flex gap-3">
                                        <button
                                            disabled={saving}
                                            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                                        >
                                            <Save size={17} />
                                            {saving ? "Saving..." : "Save Changes"}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={cancelEditing}
                                            className="rounded-xl border px-5 py-3 text-sm font-semibold"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </form>
                            </section>
                        )}

                        <section className="overflow-hidden rounded-2xl border bg-white">
                            {loading ? (
                                <div className="p-12 text-center text-slate-500">
                                    Loading records...
                                </div>
                            ) : filteredItems.length === 0 ? (
                                <div className="p-12 text-center">
                                    <Folder
                                        size={35}
                                        className="mx-auto text-slate-400"
                                    />

                                    <h3 className="mt-4 font-semibold">
                                        No records found
                                    </h3>

                                    <p className="mt-2 text-sm text-slate-500">
                                        Create a new record or change your search.
                                    </p>
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[650px] text-left text-sm">
                                        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                            <tr>
                                                <th className="px-5 py-4">Name</th>

                                                {kind === "topic" && (
                                                    <th className="px-5 py-4">
                                                        Subject
                                                    </th>
                                                )}

                                                <th className="px-5 py-4">Slug</th>

                                                <th className="px-5 py-4">Records</th>

                                                <th className="px-5 py-4 text-right">
                                                    Actions
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y">
                                            {filteredItems.map((item) => (
                                                <tr
                                                    key={item.id}
                                                    className="hover:bg-slate-50"
                                                >
                                                    <td className="px-5 py-4 font-semibold">
                                                        {item.name || item.title}
                                                    </td>

                                                    {kind === "topic" && (
                                                        <td className="px-5 py-4 text-slate-600">
                                                            {item.subject_name || "Unassigned"}
                                                        </td>
                                                    )}

                                                    <td className="px-5 py-4 text-xs text-slate-500">
                                                        {item.slug}
                                                    </td>

                                                    <td className="px-5 py-4 text-slate-600">
                                                        {kind === "subject"
                                                            ? `${item.topics_count ?? 0} topics`
                                                            : kind === "category"
                                                                ? `${item.posts_count ?? 0} posts`
                                                                : "—"}
                                                    </td>

                                                    <td className="px-5 py-4">
                                                        <div className="flex justify-end gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => startEditing(item)}
                                                                title="Edit"
                                                                className="rounded-lg border p-2 text-indigo-600 hover:bg-indigo-50"
                                                            >
                                                                <Edit3 size={16} />
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => deleteItem(item)}
                                                                title="Delete"
                                                                className="rounded-lg border p-2 text-red-600 hover:bg-red-50"
                                                            >
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>

                        {(kind === "subject" || kind === "category") && (
                            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                                <AlertTriangle size={19} className="shrink-0" />

                                <p>
                                    Be careful when deleting records. Your Django
                                    models use cascading deletion for some
                                    relationships. Deleting a subject or category
                                    may also delete related legacy learning
                                    resources or posts.
                                </p>
                            </div>
                        )}
                    </>
                )}
            </div>
        </DashboardLayout>
    );
}