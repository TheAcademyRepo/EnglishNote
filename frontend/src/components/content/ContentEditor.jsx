import { useEffect, useState } from "react";

import publishing from "../../services/publishing";
import discovery from "../../services/discovery";
import { useAuth } from "../../context/AuthContext";

const INITIAL_FORM = {
    content_type: "blog",
    title: "",
    excerpt: "",
    body: "",
    category: "",
    topic: "",
};

function getErrorMessage(error) {
    const data = error.response?.data;

    if (!data) {
        return "Something went wrong. Please try again.";
    }

    if (typeof data === "string") {
        return data;
    }

    if (data.detail) {
        return data.detail;
    }

    return Object.entries(data)
        .map(([field, messages]) => {
            const text = Array.isArray(messages)
                ? messages.join(", ")
                : typeof messages === "object"
                    ? JSON.stringify(messages)
                    : messages;

            return `${field}: ${text}`;
        })
        .join(" | ");
}

export default function ContentEditor() {
    const { user } = useAuth();

    const [form, setForm] = useState(INITIAL_FORM);
    const [imageFile, setImageFile] = useState(null);

    const [categories, setCategories] = useState([]);
    const [topics, setTopics] = useState([]);

    const [loadingFilters, setLoadingFilters] = useState(true);
    const [loading, setLoading] = useState(false);

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const role = String(user?.role || "").toLowerCase();

    const canCreateDaily = [
        "author",
        "administrator",
        "super_administrator",
    ].includes(role);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    useEffect(() => {
        const loadFilters = async () => {
            try {
                const data = await discovery.getFilters();

                setCategories(data.categories || []);
                setTopics(data.topics || []);
            } catch (err) {
                setError(
                    "Unable to load categories and topics. You can still write content without selecting them."
                );
            } finally {
                setLoadingFilters(false);
            }
        };

        loadFilters();
    }, []);

    const handleSubmit = async (event) => {
        event.preventDefault();

        setMessage("");
        setError("");

        if (!form.title.trim()) {
            setError("Please enter a title.");
            return;
        }

        if (!form.body.trim()) {
            setError("Please enter the main content.");
            return;
        }

        setLoading(true);

        try {
            const payload = new FormData();

            payload.append("content_type", form.content_type);
            payload.append("title", form.title.trim());
            payload.append("excerpt", form.excerpt.trim());
            payload.append("body", form.body);

            if (form.category) {
                payload.append("category", form.category);
            }

            if (form.topic) {
                payload.append("topic", form.topic);
            }

            if (imageFile) {
                payload.append("image", imageFile);
            }

            const created = await publishing.create(payload);

            // Contributors cannot publish directly.
            // Their content is created as a draft by Django.
            if (role === "contributor") {
                await publishing.submit(created.id);

                setMessage(
                    "Your content has been submitted successfully for editorial review."
                );
            } else {
                setMessage(
                    created.status === "published"
                        ? "Your content has been published successfully."
                        : "Your content has been saved successfully."
                );
            }

            setForm(INITIAL_FORM);
            setImageFile(null);

            const fileInput = document.getElementById(
                "content-featured-image"
            );

            if (fileInput) {
                fileInput.value = "";
            }
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="space-y-6 rounded-2xl bg-white p-6 shadow"
        >
            <div>
                <h2 className="text-2xl font-bold text-gray-900">
                    Create Content
                </h2>

                <p className="mt-2 text-sm text-gray-500">
                    Create educational articles, posts, and other learning
                    resources.
                </p>
            </div>

            {message && (
                <div className="rounded-lg bg-green-100 p-4 text-green-800">
                    {message}
                </div>
            )}

            {error && (
                <div className="rounded-lg bg-red-100 p-4 text-red-700">
                    {error}
                </div>
            )}

            {/* Content Type */}
            <div>
                <label className="mb-2 block font-semibold">
                    Content Type
                </label>

                <select
                    name="content_type"
                    value={form.content_type}
                    onChange={handleChange}
                    className="w-full rounded-lg border p-3"
                    required
                >
                    <option value="blog">
                        Blog Article
                    </option>

                    <option value="post">
                        Educational Post
                    </option>

                    {canCreateDaily && (
                        <option value="daily">
                            Daily Post
                        </option>
                    )}
                </select>
            </div>

            {/* Title */}
            <div>
                <label className="mb-2 block font-semibold">
                    Title
                </label>

                <input
                    type="text"
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    maxLength={255}
                    placeholder="Enter your content title"
                    required
                    className="w-full rounded-lg border p-3"
                />
            </div>

            {/* Excerpt */}
            <div>
                <label className="mb-2 block font-semibold">
                    Short Description
                </label>

                <textarea
                    name="excerpt"
                    value={form.excerpt}
                    onChange={handleChange}
                    maxLength={500}
                    rows={3}
                    placeholder="Write a short description..."
                    className="w-full rounded-lg border p-3"
                />

                <p className="mt-1 text-xs text-gray-500">
                    Maximum 500 characters.
                </p>
            </div>

            {/* Category */}
            <div>
                <label className="mb-2 block font-semibold">
                    Category
                </label>

                <select
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    className="w-full rounded-lg border p-3"
                >
                    <option value="">Select a category (optional)</option>

                    {categories.map((category) => (
                        <option
                            key={category.id}
                            value={category.id}
                        >
                            {category.name}
                        </option>
                    ))}
                </select>
            </div>

            {/* Topic */}
            <div>
                <label className="mb-2 block font-semibold">
                    Topic
                </label>

                <select
                    name="topic"
                    value={form.topic}
                    onChange={handleChange}
                    className="w-full rounded-lg border p-3"
                >
                    <option value="">Select a topic (optional)</option>

                    {topics.map((topic) => (
                        <option
                            key={topic.id}
                            value={topic.id}
                        >
                            {topic.name}
                        </option>
                    ))}
                </select>

                {loadingFilters && (
                    <p className="mt-1 text-xs text-gray-500">
                        Loading categories and topics...
                    </p>
                )}
            </div>

            {/* Featured Image */}
            <div>
                <label className="mb-2 block font-semibold">
                    Featured Image
                </label>

                <input
                    id="content-featured-image"
                    type="file"
                    accept="image/*"
                    onChange={(event) => {
                        setImageFile(event.target.files?.[0] || null);
                    }}
                    className="w-full rounded-lg border p-3"
                />

                <p className="mt-1 text-xs text-gray-500">
                    Select an image from your device.
                </p>

                {imageFile && (
                    <p className="mt-2 text-sm text-green-700">
                        Selected: {imageFile.name}
                    </p>
                )}
            </div>

            {/* Body */}
            <div>
                <label className="mb-2 block font-semibold">
                    Main Content
                </label>

                <textarea
                    name="body"
                    value={form.body}
                    onChange={handleChange}
                    rows={14}
                    placeholder="Write your article or educational content..."
                    required
                    className="w-full rounded-lg border p-3"
                />
            </div>

            {/* Submission Notice */}
            {role === "contributor" && (
                <div className="rounded-lg bg-blue-50 p-4 text-sm text-blue-800">
                    Your content will be saved as a draft and submitted for
                    editorial review. You cannot publish it directly.
                </div>
            )}

            {role === "author" && (
                <div className="rounded-lg bg-green-50 p-4 text-sm text-green-800">
                    Eligible content you create will be published immediately
                    under the current publishing rules.
                </div>
            )}

            <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
                {loading
                    ? "Processing..."
                    : role === "contributor"
                        ? "Submit for Review"
                        : "Create Content"}
            </button>
        </form>
    );
}