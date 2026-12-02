import { useEffect, useState } from "react";

import engagement from "../../services/engagement";

import { useAuth } from "../../context/AuthContext";


export default function CommentSection({ contentId }) {

    const { isAuthenticated } = useAuth();

    const [comments, setComments] = useState([]);

    const [body, setBody] = useState("");

    const [loading, setLoading] = useState(true);

    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");


    const loadComments = async () => {

        try {

            const data = await engagement.comments(contentId);

            setComments(

                Array.isArray(data)
                    ? data
                    : data.results || []

            );

        } catch (err) {

            console.error(
                "COMMENT LOADING ERROR:",
                err
            );

            setError("Unable to load comments.");

        } finally {

            setLoading(false);

        }

    };


    useEffect(() => {

        if (contentId) {
            loadComments();
        }

    }, [contentId]);


    const submitComment = async (e) => {

        e.preventDefault();

        if (!body.trim()) return;

        try {

            setSubmitting(true);

            setError("");

            await engagement.createComment(
                contentId,
                body.trim()
            );

            setBody("");

            await loadComments();

        } catch (err) {

            console.error(
                "COMMENT SUBMISSION ERROR:",
                err
            );

            setError(
                err.response?.data?.detail ||
                "Unable to submit your comment."
            );

        } finally {

            setSubmitting(false);

        }

    };


    if (loading) {

        return (
            <p className="mt-10">
                Loading comments...
            </p>
        );

    }


    return (

        <section className="mt-12">

            <h2 className="text-2xl font-bold mb-6">

                Comments ({comments.length})

            </h2>


            {error && (

                <p className="text-red-600 mb-5">

                    {error}

                </p>

            )}


            {/* COMMENT FORM */}

            {isAuthenticated ? (

                <form
                    onSubmit={submitComment}
                    className="mb-10"
                >

                    <textarea

                        value={body}

                        onChange={(e) =>
                            setBody(e.target.value)
                        }

                        placeholder="Write a comment..."

                        rows="4"

                        className="w-full border p-4 rounded-lg"

                    />


                    <button

                        type="submit"

                        disabled={submitting || !body.trim()}

                        className="mt-3 bg-blue-600 text-white px-6 py-2 rounded-lg disabled:opacity-50"

                    >

                        {submitting
                            ? "Posting..."
                            : "Post Comment"}

                    </button>

                </form>

            ) : (

                <p className="text-gray-500 mb-8">

                    Log in to participate in the discussion.

                </p>

            )}


            {/* COMMENT LIST */}

            <div className="space-y-6">

                {comments.map((comment) => (

                    <div
                        key={comment.id}
                        className="border-b pb-5"
                    >

                        <p className="font-semibold">

                            {comment.username || "Student"}

                        </p>


                        <p className="text-gray-700 mt-2 whitespace-pre-wrap">

                            {comment.body}

                        </p>


                        <p className="text-xs text-gray-400 mt-3">

                            {comment.replies_count || 0} replies

                        </p>

                    </div>

                ))}


                {!comments.length && (

                    <p className="text-gray-500">

                        No comments yet. Be the first to comment.

                    </p>

                )}

            </div>

        </section>

    );

}