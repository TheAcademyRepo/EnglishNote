import { useEffect, useRef, useState } from "react";

import {
    useParams,
    Link,
    useSearchParams,
} from "react-router-dom";

import {
    ArrowLeft,
    Bookmark,
    CalendarDays,
    Eye,
    Heart,
    Share2,
    Clock3,
} from "lucide-react";

import DOMPurify from "dompurify";

import content from "../../services/content";
import publishing from "../../services/publishing";
import engagement from "../../services/engagement";

import { useAuth } from "../../context/AuthContext";

import LegacyCommentSection from "../../components/content/LegacyCommentSection";
import CommentSection from "../../components/content/CommentSection";


// =============================================
// DATE FORMATTER
// =============================================

function formatDate(date) {
    if (!date) return "";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "";

    return parsedDate.toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
    });
}


// =============================================
// READING TIME
// =============================================

function getReadingTime(html) {
    const text = html?.replace(/<[^>]+>/g, " ") || "";

    const words = text.trim().split(/\s+/).filter(Boolean).length;

    return Math.max(1, Math.ceil(words / 200));
}


// =============================================
// AUTHOR INFORMATION
// =============================================

function getAuthor(post) {
    const author = post?.author || {};
    const profile = author?.profile || author?.user_profile || {};

    const name =
        post?.author_display_name ||
        post?.author_full_name ||
        author?.display_name ||
        author?.full_name ||
        author?.username ||
        post?.author_username ||
        "EnglishNote";

    const avatar =
        post?.author_avatar ||
        post?.author_profile_picture ||
        post?.author_image ||
        post?.author_photo ||
        author?.avatar ||
        author?.profile_picture ||
        author?.profile_image ||
        author?.image ||
        author?.photo ||
        profile?.profile_picture ||
        profile?.profile_image ||
        profile?.avatar ||
        "";

    const role =
        post?.author_role ||
        author?.role ||
        author?.role_name ||
        "EnglishNote Writer";

    return {
        name,
        avatar,
        role,
    };
}


// =============================================
// AUTHOR AVATAR
// =============================================

function AuthorAvatar({ src, name }) {
    const [imageError, setImageError] = useState(false);

    useEffect(() => {
        setImageError(false);
    }, [src]);

    return (
        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-blue-100 text-xl font-bold text-blue-900">

            {src && !imageError ? (
                <img
                    src={src}
                    alt={`${name}'s profile`}
                    className="h-full w-full object-cover"
                    onError={() => setImageError(true)}
                />
            ) : (
                name?.charAt(0)?.toUpperCase() || "E"
            )}

        </div>
    );
}


// =============================================
// MAIN BLOG DETAILS
// =============================================

export default function BlogDetails() {

    const { slug } = useParams();
    const [searchParams] = useSearchParams();
    const isPublishingContent = searchParams.get("source") === "publishing";

    const { user, isAuthenticated } = useAuth();

    const [post, setPost] = useState(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [liked, setLiked] = useState(false);

    const [likes, setLikes] = useState(0);

    const [views, setViews] = useState(0);

    const [bookmarked, setBookmarked] = useState(false);

    const [bookmarking, setBookmarking] = useState(false);

    const [sharing, setSharing] = useState(false);

    const [relatedPosts, setRelatedPosts] = useState([]);

    // Prevent React StrictMode effect replay from recording the same mount twice.
    // A real page reload creates a fresh component instance and records a new view.
    const viewRecordedRef = useRef(false);


    // =============================================
    // LOAD ARTICLE
    // =============================================

    useEffect(() => {

        let active = true;

        const loadPost = async () => {

            setLoading(true);

            setError("");

            try {

                if (isPublishingContent) {
                    const data = await publishing.publicDetail(slug);
                    if (!active) return;

                    // Adapt the new ContentItem API to this established BlogDetails UI.
                    const normalized = {
                        ...data,
                        content: data.body || data.content || "",
                        author_username: data.author_username || data.author?.username,
                    };
                    setPost(normalized);
                    setLikes(data.likes_count ?? data.likes ?? 0);
                    setViews(data.views || 0);

                    if (!viewRecordedRef.current) {
                        viewRecordedRef.current = true;
                        try {
                            const response = await publishing.recordView(data.id);
                            if (!active) return;
                            if (response?.views !== undefined) setViews(response.views);
                        } catch (viewError) {
                            viewRecordedRef.current = false;
                            console.error("Unable to record article view:", viewError);
                        }
                    }

                    try {
                        const summary = await engagement.summary(data.id);
                        if (!active) return;
                        setLikes(summary.likes_count ?? summary.likes ?? data.likes_count ?? 0);
                        setLiked(Boolean(summary.liked ?? summary.is_liked));
                        setBookmarked(Boolean(summary.bookmarked ?? summary.is_bookmarked));
                    } catch (summaryError) {
                        console.error("Unable to load article engagement:", summaryError);
                    }
                } else {
                    const data = await content.getPost(slug);
                    if (!active) return;

                    setPost(data);
                    setLikes(data.likes || 0);
                    setViews(data.views || 0);
                    setLiked(Boolean(data.is_liked));
                    setBookmarked(Boolean(data.is_bookmarked));

                    // Record legacy article views through the legacy endpoint.
                    if (!viewRecordedRef.current && typeof content.recordPostView === "function") {
                        viewRecordedRef.current = true;
                        try {
                            const response = await content.recordPostView(slug);
                            if (!active) return;
                            if (response?.views !== undefined) setViews(response.views);
                        } catch (viewError) {
                            viewRecordedRef.current = false;
                            console.error("Unable to record article view:", viewError);
                        }
                    }
                }

            } catch (err) {

                if (active) {

                    setError(
                        err.response?.data?.detail ||
                        "Unable to load this article."
                    );

                }

            } finally {

                if (active) setLoading(false);

            }

        };

        loadPost();

        return () => {

            active = false;

        };

    }, [slug, isPublishingContent]);


    // =============================================
    // LOAD RELATED ARTICLES
    // =============================================

    useEffect(() => {

        if (!post?.slug) return;

        let active = true;

        const loadRelated = async () => {

            try {

                const response = isPublishingContent
                    ? await publishing.publicList({ type: "post" })
                    : await content.getPosts();

                const rows = Array.isArray(response)
                    ? response
                    : response.results || [];

                const categoryId =
                    post.category_id ||
                    post.category?.id ||
                    post.category;

                const related = rows

                    .filter((item) => item.slug !== post.slug)

                    .sort((a, b) => {

                        const aCategory =
                            a.category_id ||
                            a.category?.id ||
                            a.category;

                        const bCategory =
                            b.category_id ||
                            b.category?.id ||
                            b.category;

                        const aMatch =
                            String(aCategory) === String(categoryId) ? 1 : 0;

                        const bMatch =
                            String(bCategory) === String(categoryId) ? 1 : 0;

                        return bMatch - aMatch;

                    })

                    .slice(0, 3);

                if (active) {

                    setRelatedPosts(related);

                }

            } catch {

                if (active) {

                    setRelatedPosts([]);

                }

            }

        };

        loadRelated();

        return () => {

            active = false;

        };

    }, [post?.slug, isPublishingContent]);


    // =============================================
    // LIKE ARTICLE
    // =============================================

    const handleLike = async () => {

        if (!isAuthenticated) {

            window.location.href = "/login";

            return;

        }

        try {

            const response = isPublishingContent
                ? await engagement.like(post.id)
                : await content.likePost(slug);

            setLiked(response.liked ?? response.is_liked ?? false);
            setLikes(response.likes ?? response.likes_count ?? 0);

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to update your like."
            );

        }

    };


    // =============================================
    // BOOKMARK ARTICLE
    // =============================================

    const handleBookmark = async () => {

        if (!isAuthenticated) {

            window.location.href = "/login";

            return;

        }

        if (bookmarking) return;

        setBookmarking(true);

        try {

            const response = isPublishingContent
                ? await engagement.bookmark(post.id)
                : await content.bookmarkPost(slug);

            setBookmarked(Boolean(response.bookmarked));

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to update your bookmark."
            );

        } finally {

            setBookmarking(false);

        }

    };


    // =============================================
    // SHARE ARTICLE
    // =============================================

    const handleShare = async () => {

        if (sharing) return;

        setSharing(true);

        try {

            const shareData = {
                title: post.title,
                text: post.title,
                url: window.location.href,
            };

            if (navigator.share) {

                await navigator.share(shareData);

            } else {

                await navigator.clipboard.writeText(
                    window.location.href
                );

                alert("Article link copied!");

            }

        } catch (err) {

            if (err.name !== "AbortError") {

                setError("Unable to share this article.");

            }

        } finally {

            setSharing(false);

        }

    };


    // =============================================
    // LOADING STATE
    // =============================================

    if (loading) {

        return (

            <div className="mx-auto max-w-5xl px-5 py-24 text-center">

                <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-800" />

                <p className="mt-5 text-gray-500">
                    Loading article...
                </p>

            </div>

        );

    }


    // =============================================
    // ERROR STATE
    // =============================================

    if (error && !post) {

        return (

            <div className="mx-auto max-w-4xl px-5 py-20 text-center">

                <h2 className="text-2xl font-bold text-slate-900">
                    Article unavailable
                </h2>

                <p className="mt-3 text-red-600">
                    {error}
                </p>

                <Link
                    to="/"
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-900 px-5 py-3 text-white"
                >

                    <ArrowLeft size={17} />

                    Return Home

                </Link>

            </div>

        );

    }


    if (!post) return null;


    // =============================================
    // ARTICLE DATA
    // =============================================

    const author = getAuthor(post);

    const safeContent = DOMPurify.sanitize(
        post.content || post.body || ""
    );


    // =============================================
    // RENDER
    // =============================================

    return (

        <main className="min-h-screen bg-white">

            <div className="mx-auto max-w-5xl px-5 py-8 sm:py-12">


                {/* TOP NAVIGATION */}

                <div className="mb-8 flex items-center justify-between">

                    <Link
                        to="/"
                        className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                    >

                        <ArrowLeft size={18} />

                        Back

                    </Link>


                    <button
                        type="button"
                        onClick={handleBookmark}
                        disabled={bookmarking}
                        aria-label="Bookmark article"
                        className={`flex h-11 w-11 items-center justify-center rounded-xl border transition ${
                            bookmarked
                                ? "border-blue-200 bg-blue-50 text-blue-800"
                                : "border-gray-200 text-gray-600 hover:bg-gray-50"
                        }`}
                    >

                        <Bookmark
                            size={20}
                            fill={bookmarked ? "currentColor" : "none"}
                        />

                    </button>

                </div>


                {/* FEATURED IMAGE */}

                {post.image && (

                    <div className="mb-8 overflow-hidden rounded-2xl bg-gray-100">

                        <img
                            src={post.image}
                            alt={post.title}
                            className="max-h-[520px] w-full object-cover"
                        />

                    </div>

                )}


                {/* CATEGORY AND ENGAGEMENT */}

                <div className="mb-8 flex flex-wrap items-center justify-between gap-5">

                    {post.category_name && (

                        <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-bold text-blue-800">
                            {post.category_name}
                        </span>

                    )}


                    <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">

                        {/* VIEWS */}

                        <span className="flex items-center gap-2">

                            <Eye size={18} />

                            <span>{views.toLocaleString()} views</span>

                        </span>


                        {/* LIKES */}

                        <button
                            type="button"
                            onClick={handleLike}
                            className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 font-semibold transition ${
                                liked
                                    ? "text-red-700"
                                    : "text-gray-600 hover:text-red-600"
                            }`}
                        >

                            <Heart
                                size={19}
                                fill={liked ? "currentColor" : "none"}
                            />

                            {likes}

                        </button>


                        {/* SHARE */}

                        <button
                            type="button"
                            onClick={handleShare}
                            disabled={sharing}
                            aria-label="Share article"
                            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-gray-600 transition hover:text-blue-800 disabled:opacity-50"
                        >

                            <Share2 size={19} />

                        </button>

                    </div>

                </div>


                {/* TITLE */}

                <h1 className="max-w-4xl text-3xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-4xl md:text-5xl">

                    {post.title}

                </h1>


                {/* PUBLICATION DETAILS */}

                <div className="mt-6 flex flex-wrap items-center gap-5 text-sm text-gray-500">

                    <span className="flex items-center gap-2">

                        <CalendarDays size={17} />

                        {formatDate(post.published_at || post.created_at)}

                    </span>


                    <span className="flex items-center gap-2">

                        <Clock3 size={17} />

                        {getReadingTime(post.content || post.body)} min read

                    </span>

                </div>


                {/* AUTHOR INFORMATION */}

                <div className="mt-5 flex items-center gap-4 border-b border-slate-100 pb-7">

                    <AuthorAvatar
                        src={author.avatar}
                        name={author.name}
                    />

                    <div>

                        <p className="font-bold text-slate-950">
                            {author.name}
                        </p>

                        <p className="mt-1 text-sm text-gray-500">
                            {author.role}
                        </p>

                    </div>

                </div>


                {/* ARTICLE CONTENT */}

                <article className="mt-10">

                    <div
                        className="
                            prose
                            prose-lg
                            max-w-none
                            text-gray-700
                            prose-headings:font-bold
                            prose-headings:text-slate-950
                            prose-a:text-blue-700
                            prose-img:rounded-2xl
                            prose-blockquote:border-blue-700
                            prose-pre:rounded-xl
                            prose-code:text-blue-800
                            leading-8
                            [&>p:first-of-type:first-letter]:float-left
                            [&>p:first-of-type:first-letter]:mr-3
                            [&>p:first-of-type:first-letter]:mt-1
                            [&>p:first-of-type:first-letter]:text-6xl
                            [&>p:first-of-type:first-letter]:font-extrabold
                            [&>p:first-of-type:first-letter]:leading-[0.85]
                            [&>p:first-of-type:first-letter]:text-blue-900
                        "
                        dangerouslySetInnerHTML={{
                            __html: safeContent,
                        }}
                    />

                </article>


                {/* ERROR MESSAGE */}

                {error && (

                    <p className="mt-4 text-sm text-red-600">
                        {error}
                    </p>

                )}


                {/* COMMENTS */}

                {isPublishingContent ? (
                    <CommentSection contentId={post.id} />
                ) : (
                    <LegacyCommentSection
                        slug={post.slug}
                        user={user}
                    />
                )}


                {/* RELATED ARTICLES */}

                {relatedPosts.length > 0 && (

                    <section className="mt-16 border-t border-gray-100 pt-12">

                        <div className="mb-7">

                            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">
                                Continue reading
                            </p>

                            <h2 className="mt-2 text-2xl font-extrabold text-slate-950 sm:text-3xl">
                                Related articles
                            </h2>

                        </div>


                        <div className="grid gap-6 sm:grid-cols-1 lg:grid-cols-2">

                            {relatedPosts.map((item) => (

                                <Link
                                    key={item.id || item.slug}
                                    to={isPublishingContent
                                        ? `/posts/${item.slug}?source=publishing`
                                        : `/posts/${item.slug}`}
                                    className="group flex min-h-40 overflow-hidden rounded-2xl border border-gray-100 bg-white transition hover:-translate-y-1 hover:shadow-lg"
                                >

                                    {item.image && (

                                        <img
                                            src={item.image}
                                            alt={item.title}
                                            className="h-40 w-1/3 shrink-0 object-cover"
                                        />

                                    )}

                                    <div className="min-w-0 p-5">

                                        <p className="text-xs font-semibold text-blue-700">
                                            {item.category_name || "Education"}
                                        </p>

                                        <h3 className="mt-2 line-clamp-2 text-lg font-bold leading-snug text-slate-950 group-hover:text-blue-800">
                                            {item.title}
                                        </h3>

                                        <p className="mt-3 line-clamp-2 text-sm leading-6 text-gray-500">
                                            {String(
                                                item.excerpt ||
                                                item.content ||
                                                ""
                                            )
                                                .replace(/<[^>]+>/g, " ")
                                                .slice(0, 130)}
                                        </p>

                                    </div>

                                </Link>

                            ))}

                        </div>

                    </section>

                )}

            </div>

        </main>

    );

}