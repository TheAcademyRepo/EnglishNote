import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import publishing from "../../services/publishing";
import discovery from "../../services/discovery";
import RichTextEditor from "../../components/editor/RichTextEditor";

function getErrorMessage(error) {
    const data = error.response?.data;

    if (!data) {
        return "Unable to update content. Please try again.";
    }

    if (data.detail) {
        return data.detail;
    }

    return Object.entries(data)
        .map(([field, messages]) => {
            const value = Array.isArray(messages)
                ? messages.join(", ")
                : String(messages);

            return `${field}: ${value}`;
        })
        .join(" | ");
}

export default function EditContent() {

    const { slug } = useParams();
    const navigate = useNavigate();

    const [content, setContent] = useState(null);

    const [categories, setCategories] = useState([]);
    const [topics, setTopics] = useState([]);

    const [imageFile, setImageFile] = useState(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    useEffect(() => {

        const loadContent = async () => {

            try {

                const [item, filters] = await Promise.all([
                    publishing.detail(slug),
                    discovery.getFilters(),
                ]);

                setContent({
                    content_type: item.content_type,
                    title: item.title || "",
                    excerpt: item.excerpt || "",
                    body: item.body || "",
                    category: item.category || "",
                    topic: item.topic || "",
                    tags: (item.tag_names || []).join(", "),
                });

                setCategories(filters.categories || []);
                setTopics(filters.topics || []);

            } catch (err) {

                setError(getErrorMessage(err));

            } finally {

                setLoading(false);

            }
        };

        loadContent();

    }, [slug]);

    const handleChange = (event) => {

        const { name, value } = event.target;

        setContent(previous => ({
            ...previous,
            [name]: value,
        }));

    };

    const handleSave = async (event) => {

        event.preventDefault();

        setError("");
        setMessage("");

        if ((content.content_type !== "daily" && !content.title.trim()) || !content.body.trim()) {

            setError(content.content_type === "daily" ? "Write some content before saving." : "Title and main content are required.");

            return;
        }

        setSaving(true);

        try {

            const payload = new FormData();

            Object.entries(content).forEach(([key, value]) => {

                if (key === "tags") {
                    String(value || "").split(",").map(tag => tag.trim().replace(/^#/, "")).filter(Boolean).forEach(tag => payload.append("tags", tag));
                } else if (value !== null && value !== undefined && value !== "") {
                    payload.append(key, value);
                }

            });

            if (imageFile) {

                payload.append("image", imageFile);

            }

            const updated = await publishing.update(slug, payload);

            setMessage(
                updated.status === "published" ? "Your changes have been saved and the published content remains live." : "Your changes have been saved."
            );

            setContent(previous => ({
                ...previous,
                title: updated.title,
                excerpt: updated.excerpt || "",
                body: updated.body,
            }));

            setTimeout(() => {

                navigate("/dashboard");

            }, 1500);

        } catch (err) {

            setError(getErrorMessage(err));

        } finally {

            setSaving(false);

        }

    };

    if (loading) {

        return (
            <div className="p-8 text-center">
                Loading content...
            </div>
        );

    }

    if (!content) {

        return (
            <div className="p-8">

                <p className="text-red-600">
                    {error || "Content could not be found."}
                </p>

            </div>
        );

    }

    return (

        <main className="mx-auto max-w-4xl p-6">

            <h1 className="mb-6 text-3xl font-bold">
                Edit Content
            </h1>

            {error && (
                <div className="mb-5 rounded-lg bg-red-100 p-4 text-red-700">
                    {error}
                </div>
            )}

            {message && (
                <div className="mb-5 rounded-lg bg-green-100 p-4 text-green-700">
                    {message}
                </div>
            )}

            <form
                onSubmit={handleSave}
                className="space-y-5 rounded-xl bg-white p-6 shadow"
            >

                <div>

                    <label className="mb-2 block font-semibold">
                        Content Type
                    </label>

                    <input
                        value={content.content_type}
                        disabled
                        className="w-full rounded-lg border bg-gray-100 p-3"
                    />

                </div>

                {content.content_type !== "daily" && <div>
                    <label className="mb-2 block font-semibold">Title</label>
                    <input name="title" value={content.title} onChange={handleChange} maxLength={255} required className="w-full rounded-lg border p-3"/>
                </div>}
                {content.content_type === "post" && <div>
                    <label className="mb-2 block font-semibold">Tags / hashtags</label>
                    <input name="tags" value={content.tags || ""} onChange={handleChange} placeholder="jamb, mathematics, study-tips" className="w-full rounded-lg border p-3"/>
                    <p className="mt-1 text-xs text-slate-500">Separate tags with commas.</p>
                </div>}

                <div>

                    <label className="mb-2 block font-semibold">
                        Short Description
                    </label>

                    <textarea
                        name="excerpt"
                        value={content.excerpt}
                        onChange={handleChange}
                        rows={3}
                        className="w-full rounded-lg border p-3"
                    />

                </div>

                <div>

                    <label className="mb-2 block font-semibold">
                        Category
                    </label>

                    <select
                        name="category"
                        value={content.category}
                        onChange={handleChange}
                        className="w-full rounded-lg border p-3"
                    >

                        <option value="">
                            No category
                        </option>

                        {categories.map(category => (

                            <option
                                key={category.id}
                                value={category.id}
                            >
                                {category.name}
                            </option>

                        ))}

                    </select>

                </div>

                <div>

                    <label className="mb-2 block font-semibold">
                        Topic
                    </label>

                    <select
                        name="topic"
                        value={content.topic}
                        onChange={handleChange}
                        className="w-full rounded-lg border p-3"
                    >

                        <option value="">
                            No topic
                        </option>

                        {topics.map(topic => (

                            <option
                                key={topic.id}
                                value={topic.id}
                            >
                                {topic.name}
                            </option>

                        ))}

                    </select>

                </div>

                <div>

                    <label className="mb-2 block font-semibold">
                        Replace Featured Image
                    </label>

                    <input
                        type="file"
                        accept="image/*"
                        onChange={event => {
                            setImageFile(
                                event.target.files?.[0] || null
                            );
                        }}
                        className="w-full rounded-lg border p-3"
                    />

                </div>

                <div>

                    <label className="mb-2 block font-semibold">
                        Main Content
                    </label>

                    <RichTextEditor value={content.body} onChange={body => setContent(current => ({ ...current, body }))} minHeight={500} placeholder="Continue writing your content..." />

                </div>

                <div className="rounded-lg bg-yellow-50 p-4 text-sm text-yellow-800">

                    Saving changes returns the content to draft status.
                    Contributors must submit it again for editorial review.

                </div>

                <button
                    type="submit"
                    disabled={saving}
                    className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >

                    {saving ? "Saving..." : "Save Changes"}

                </button>

            </form>

        </main>

    );

}