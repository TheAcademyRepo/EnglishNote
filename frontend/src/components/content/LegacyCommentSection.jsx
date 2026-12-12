import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
    MessageCircle,
    Send,
    CornerDownRight,
    UserRound,
} from "lucide-react";

import content from "../../services/content";


function formatCommentDate(date) {

    if (!date) return "";

    return new Date(date).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
    });

}


function Avatar({ src, name }) {

    return (

        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-blue-800">

            {src ? (

                <img
                    src={src}
                    alt={name || "User"}
                    className="h-full w-full object-cover"
                />

            ) : (

                <span className="font-bold">
                    {name?.charAt(0)?.toUpperCase() || "U"}
                </span>

            )}

        </div>

    );

}


function CommentItem({
    comment,
    user,
    onReply,
}) {

    const [replying, setReplying] = useState(false);

    const [replyText, setReplyText] = useState("");

    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");

    const submitReply = async (event) => {

        event.preventDefault();

        if (!replyText.trim()) return;

        setSubmitting(true);

        setError("");

        try {

            await onReply(comment.id, replyText);

            setReplyText("");

            setReplying(false);

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to submit your reply."
            );

        } finally {

            setSubmitting(false);

        }

    };


    return (

        <div className="flex gap-4">

            <Avatar
                src={comment.avatar}
                name={comment.display_name || comment.name}
            />

            <div className="min-w-0 flex-1">

                <div className="rounded-2xl bg-gray-50 p-5">

                    <div className="flex flex-wrap items-center gap-2">

                        <h4 className="font-bold text-slate-900">
                            {comment.display_name || comment.name}
                        </h4>

                        {comment.role && (

                            <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-800">
                                {comment.role}
                            </span>

                        )}

                    </div>

                    <p className="mt-1 text-xs text-gray-400">
                        {formatCommentDate(comment.created_at)}
                    </p>

                    <p className="mt-4 whitespace-pre-wrap leading-7 text-gray-700">
                        {comment.content}
                    </p>

                </div>


                {user && (

                    <button
                        type="button"
                        onClick={() => setReplying(!replying)}
                        className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900"
                    >

                        <CornerDownRight size={15} />

                        Reply

                    </button>

                )}


                {replying && (

                    <form
                        onSubmit={submitReply}
                        className="mt-4"
                    >

                        <textarea
                            value={replyText}
                            onChange={(event) =>
                                setReplyText(event.target.value)
                            }
                            placeholder="Write your reply..."
                            rows={3}
                            className="w-full rounded-xl border border-gray-200 p-4 outline-none focus:border-blue-500"
                            required
                        />

                        {error && (

                            <p className="mt-2 text-sm text-red-600">
                                {error}
                            </p>

                        )}

                        <button
                            type="submit"
                            disabled={submitting}
                            className="mt-3 rounded-xl bg-blue-900 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                        >

                            {submitting ? "Sending..." : "Send Reply"}

                        </button>

                    </form>

                )}


                {comment.replies?.length > 0 && (

                    <div className="mt-5 space-y-5 border-l-2 border-gray-100 pl-4 sm:pl-6">

                        {comment.replies.map((reply) => (

                            <CommentItem
                                key={reply.id}
                                comment={reply}
                                user={user}
                                onReply={onReply}
                            />

                        ))}

                    </div>

                )}

            </div>

        </div>

    );

}


export default function LegacyCommentSection({ slug, user }) {

    const [comments, setComments] = useState([]);

    const [message, setMessage] = useState("");

    const [loading, setLoading] = useState(true);

    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");

    const loadComments = async () => {

        try {

            const data = await content.getPostComments(slug);

            setComments(
                Array.isArray(data)
                    ? data
                    : data.results || []
            );

        } catch {

            setError("Unable to load comments.");

        } finally {

            setLoading(false);

        }

    };


    useEffect(() => {

        setLoading(true);

        loadComments();

    }, [slug]);


    const submitComment = async (event) => {

        event.preventDefault();

        if (!message.trim()) return;

        setSubmitting(true);

        setError("");

        try {

            await content.createPostComment(slug, {
                content: message.trim(),
            });

            setMessage("");

            await loadComments();

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to submit your comment."
            );

        } finally {

            setSubmitting(false);

        }

    };


    const submitReply = async (parentId, replyText) => {

        await content.createPostComment(slug, {
            parent: parentId,
            content: replyText,
        });

        await loadComments();

    };


    return (

        <section className="mt-16 pt-12">

            <div className="mb-8">

                <div className="flex items-center gap-3">

                    <MessageCircle className="text-blue-800" size={25} />

                    <h2 className="text-2xl font-extrabold text-slate-950">
                        Discussion
                    </h2>

                </div>

                <p className="mt-2 text-sm text-gray-500">
                    Share your thoughts and join the conversation.
                </p>

            </div>


            {user ? (

                <form
                    onSubmit={submitComment}
                    className="mb-10 rounded-2xl bg-white p-5 shadow-sm sm:p-6"
                >

                    <div className="mb-4 flex items-center gap-3">

                        <Avatar
                            name={user.username}
                        />

                        <div>

                            <p className="font-bold text-slate-900">
                                {user.username}
                            </p>

                            {/*<p className="text-xs text-gray-500">
                                Posting as your EnglishNote account
                            </p> */}

                        </div>

                    </div>


                    <textarea
                        value={message}
                        onChange={(event) =>
                            setMessage(event.target.value)
                        }
                        placeholder="What are your thoughts?"
                        rows={4}
                        className="w-full resize-y rounded-xl border border-gray-200 p-4 outline-none transition focus:border-blue-500"
                        required
                    />


                    {error && (

                        <p className="mt-3 text-sm text-red-600">
                            {error}
                        </p>

                    )}


                    <div className="mt-4 flex justify-end">

                        <button
                            type="submit"
                            disabled={submitting || !message.trim()}
                            className="inline-flex items-center gap-2 rounded-xl bg-blue-900 px-6 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:opacity-50"
                        >

                            <Send size={16} />

                            {submitting ? "Posting..." : "Post Comment"}

                        </button>

                    </div>

                </form>

            ) : (

                <div className="mb-10 rounded-2xl border border-blue-100 bg-blue-50 p-6">

                    <div className="flex items-center gap-3">

                        <UserRound className="text-blue-800" />

                        <h3 className="font-bold text-blue-950">
                            Join the discussion
                        </h3>

                    </div>

                    <p className="mt-2 text-sm leading-6 text-blue-900">
                        Sign in to your EnglishNote account to comment and reply to other readers.
                    </p>

                    <Link
                        to="/login"
                        className="mt-4 inline-flex rounded-xl bg-blue-900 px-5 py-3 font-semibold text-white hover:bg-blue-800"
                    >
                        Sign In
                    </Link>

                </div>

            )}


            <div className="mb-6">

                <h3 className="text-lg font-bold text-slate-900">
                    {comments.length} Comments
                </h3>

            </div>


            {loading ? (

                <p className="py-8 text-center text-gray-500">
                    Loading discussion...
                </p>

            ) : comments.length === 0 ? (

                <div className="rounded-2xl bg-gray-50 p-10 text-center">

                    <MessageCircle
                        size={35}
                        className="mx-auto text-gray-300"
                    />

                    <p className="mt-3 font-semibold text-gray-700">
                        No comments yet.
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                        Be the first to share your thoughts.
                    </p>

                </div>

            ) : (

                <div className="space-y-8">

                    {comments.map((comment) => (

                        <CommentItem
                            key={comment.id}
                            comment={comment}
                            user={user}
                            onReply={submitReply}
                        />

                    ))}

                </div>

            )}

        </section>

    );

}