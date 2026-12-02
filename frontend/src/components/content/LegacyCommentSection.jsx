import { useEffect, useState } from "react";

import content from "../../services/content";


export default function LegacyCommentSection({ slug, user }) {

    const [comments, setComments] = useState([]);

    const [form, setForm] = useState({
        name: user?.username || "",
        email: user?.email || "",
        content: "",
    });

    const [loading, setLoading] = useState(true);

    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");

    const [success, setSuccess] = useState("");


    const loadComments = async () => {

        try {

            const data = await content.getPostComments(slug);

            setComments(
                Array.isArray(data)
                    ? data
                    : data.results || []
            );

        } catch (err) {

            setError("Unable to load comments.");

        } finally {

            setLoading(false);

        }

    };


    useEffect(() => {

        loadComments();

    }, [slug]);


    const handleChange = (e) => {

        setForm({
            ...form,
            [e.target.name]: e.target.value,
        });

    };


    const handleSubmit = async (e) => {

        e.preventDefault();

        setError("");

        setSuccess("");

        if (!form.content.trim()) {

            setError("Please enter a comment.");

            return;

        }

        if (!form.name.trim()) {

            setError("Please enter your name.");

            return;

        }

        setSubmitting(true);

        try {

            await content.createPostComment(slug, {
                name: form.name,
                email: form.email,
                content: form.content,
            });

            setForm({
                ...form,
                content: "",
            });

            setSuccess("Your comment was submitted successfully.");

            await loadComments();

        } catch (err) {

            const data = err.response?.data;

            setError(
                data?.detail ||
                "Unable to submit your comment."
            );

        } finally {

            setSubmitting(false);

        }

    };


    return (

        <section className="mt-14">

            <h2 className="text-2xl font-bold text-blue-950 mb-7">
                Comments ({comments.length})
            </h2>


            {/* COMMENT FORM */}

            <form
                onSubmit={handleSubmit}
                className="bg-gray-50 p-6 rounded-2xl mb-10"
            >

                <h3 className="font-semibold text-lg mb-5">
                    Leave a Comment
                </h3>


                <div className="grid md:grid-cols-2 gap-4 mb-4">

                    <input
                        type="text"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        placeholder="Your name"
                        required
                        className="border p-3 rounded-xl w-full"
                    />

                    <input
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        placeholder="Your email"
                        className="border p-3 rounded-xl w-full"
                    />

                </div>


                <textarea
                    name="content"
                    value={form.content}
                    onChange={handleChange}
                    placeholder="Write your comment..."
                    rows={5}
                    required
                    className="w-full border p-4 rounded-xl"
                />


                {error && (

                    <p className="text-red-600 mt-3">
                        {error}
                    </p>

                )}


                {success && (

                    <p className="text-green-600 mt-3">
                        {success}
                    </p>

                )}


                <button
                    type="submit"
                    disabled={submitting}
                    className="mt-5 bg-blue-900 text-white px-6 py-3 rounded-xl disabled:opacity-50"
                >

                    {submitting
                        ? "Submitting..."
                        : "Post Comment"
                    }

                </button>

            </form>


            {/* COMMENTS LIST */}

            {loading ? (

                <p>Loading comments...</p>

            ) : comments.length === 0 ? (

                <p className="text-gray-500">
                    No comments yet. Be the first to comment!
                </p>

            ) : (

                <div className="space-y-6">

                    {comments.map((comment) => (

                        <div
                            key={comment.id}
                            className="border-b pb-5"
                        >

                            <div className="flex justify-between flex-wrap gap-3">

                                <h4 className="font-bold text-blue-950">
                                    {comment.name}
                                </h4>

                                <span className="text-sm text-gray-400">
                                    {new Date(
                                        comment.created_at
                                    ).toLocaleDateString()}
                                </span>

                            </div>


                            <p className="text-gray-700 mt-3 leading-7">
                                {comment.content}
                            </p>


                            {/* REPLIES */}

                            {comment.replies?.length > 0 && (

                                <div className="ml-6 mt-5 space-y-4 border-l-2 pl-5">

                                    {comment.replies.map((reply) => (

                                        <div key={reply.id}>

                                            <p className="font-semibold">
                                                {reply.name}
                                            </p>

                                            <p className="text-gray-600 mt-2">
                                                {reply.content}
                                            </p>

                                        </div>

                                    ))}

                                </div>

                            )}

                        </div>

                    ))}

                </div>

            )}

        </section>

    );

}