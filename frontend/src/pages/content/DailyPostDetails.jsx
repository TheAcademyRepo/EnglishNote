import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import DOMPurify from "dompurify";
import {
    ArrowLeft,
    Bookmark,
    CalendarDays,
    Eye,
    Heart,
    Share2,
    StepBack
} from "lucide-react";

import content from "../../services/content";
import publishing from "../../services/publishing";
import engagement from "../../services/engagement";
import CommentSection from "../../components/content/CommentSection";
import { useAuth } from "../../context/AuthContext";

const formatDate = (value) => {
    if (!value) return "Recently published";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Recently published";
    return date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
    });
};

const displayAuthor = (item) => {
    const value =
        item?.author_display_name ||
        item?.author_full_name ||
        item?.author_username ||
        item?.author?.username ||
        "EnglishNote";
    return String(value).replace(/[_\.]+/g, " ").trim();
};

export default function DailyPostDetails() {
    const { slug } = useParams();
    const location = useLocation();
    const { isAuthenticated } = useAuth();
    const source = useMemo(
        () => new URLSearchParams(location.search).get("source"),
        [location.search]
    );

    const [post, setPost] = useState(null);
    const [isPublishingItem, setIsPublishingItem] = useState(false);
    const [engagementData, setEngagementData] = useState({
        likes_count: 0,
        comments_count: 0,
        shares_count: 0,
        liked: false,
        bookmarked: false,
    });
    const [loading, setLoading] = useState(true);
    const [sharing, setSharing] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        const loadPost = async () => {
            setLoading(true);
            setError("");
            setPost(null);

            try {
                let result;
                let fromPublishing = false;

                if (source === "publishing") {
                    result = await publishing.publicDetail(slug);
                    fromPublishing = true;
                } else if (source === "legacy") {
                    result = await content.getDailyPost(slug);
                } else {
                    // Existing /daily-posts/:slug links historically point to
                    // the legacy Dailypost model, so try it first. Fall back
                    // to Publishing only for older unlabelled links.
                    try {
                        result = await content.getDailyPost(slug);
                    } catch {
                        result = await publishing.publicDetail(slug);
                        fromPublishing = true;
                    }
                }

                if (!active) return;
                setPost(result);
                setIsPublishingItem(fromPublishing);

                if (fromPublishing && result?.id) {
                    try {
                        await publishing.recordView(result.id);
                    } catch (viewError) {
                        console.warn("Daily post view could not be recorded.", viewError);
                    }

                    try {
                        const summary = await engagement.summary(result.id);
                        if (active) setEngagementData(summary);
                    } catch (engagementError) {
                        console.warn("Daily post engagement is unavailable.", engagementError);
                    }
                }
            } catch (loadError) {
                if (active) {
                    setError(
                        loadError?.response?.data?.detail ||
                        "Unable to load this daily post."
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
    }, [slug, source]);

    const updateEngagement = useCallback(async (action) => {
        if (!post || !isPublishingItem || !isAuthenticated) return;
        try {
            const result = await action(post.id);
            setEngagementData((current) => ({
                ...current,
                ...result,
            }));
        } catch (actionError) {
            setError(
                actionError?.response?.data?.detail ||
                "That action could not be completed."
            );
        }
    }, [post, isPublishingItem, isAuthenticated]);

    const handleLike = () => updateEngagement(engagement.like);
    const handleBookmark = () => updateEngagement(engagement.bookmark);

    const handleShare = async () => {
        if (!post || sharing) return;
        setSharing(true);
        try {
            if (navigator.share) {
                await navigator.share({
                    title: post.title,
                    text: post.excerpt || post.title,
                    url: window.location.href,
                });
            } else {
                await navigator.clipboard.writeText(window.location.href);
                window.alert("Daily post link copied.");
            }
            if (isPublishingItem) {
                try {
                    const result = await engagement.share(post.id, "link");
                    setEngagementData((current) => ({ ...current, ...result }));
                } catch (shareError) {
                    console.warn("Share event could not be recorded.", shareError);
                }
            }
        } catch (shareError) {
            if (shareError?.name !== "AbortError") {
                setError("Sharing is not available right now.");
            }
        } finally {
            setSharing(false);
        }
    };

    if (loading) {
        return (
            <div className="mx-auto max-w-4xl px-5 py-20 text-center text-slate-500">
                Loading daily post…
            </div>
        );
    }

    if (!post) {
        return (
            <div className="mx-auto max-w-3xl px-5 py-20">
                <p className="text-rose-600">{error || "This daily post could not be found."}</p>
                <Link to="/" className="mt-5 inline-flex font-semibold text-blue-700">
                    Return to For You
                </Link>
            </div>
        );
    }

    const body = post.body || post.content || "";
    const image = post.image_url || post.image || post.featured_image || "";
    const author = displayAuthor(post);
    const likes = isPublishingItem
        ? (engagementData.likes_count ?? post.likes ?? 0)
        : (post.likes ?? 0);
    const views = post.views ?? 0;
    const createdAt = post.published_at || post.created_at;

    return (
        <main className="min-h-screen bg-[#f5f8fd] px-4 py-8 sm:px-6 sm:py-12">
            <div className="mx-auto max-w-4xl">
                <Link
                    to="/"
                    className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-blue-800 transition hover:text-blue-600"
                >
                    <ArrowLeft size={27} />
                    
                </Link>

                <article className="overflow-hidden rounded-[1.7rem] bg-white shadow-[0_12px_45px_rgba(15,40,80,.08)]">
                    <div className="p-6 pb-0 sm:p-10 sm:pb-0">

                        {/*<span className="inline-flex rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold uppercase tracking-[.14em] text-blue-800">
                            Daily Post
                        </span>

                        <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-[#102d57] sm:text-4xl md:text-5xl">
                            {post.title}
                        </h1>*/}

                        <div className=" flex flex-wrap items-center justify-between gap-5">

                        <div className="flex items-center gap-3">

                            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-blue-100 text-lg font-bold text-blue-800">
                                {author.slice(0, 1).toUpperCase()}
                            </div>

                            <div>
                                <p className="text-sm font-bold text-slate-800">
                                    {author}
                                </p>

                                <p className="mt-1 text-xs text-slate-500">
                                    Published {formatDate(createdAt)}
                                </p>
                            </div>

                        </div>

                        {/*<div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">

                            <span className="inline-flex items-center gap-2">
                                <Eye size={17} />
                                {views} views
                            </span>

                            <span className="inline-flex items-center gap-2">
                                <Heart size={17} />
                                {likes} likes
                            </span>

                        </div>*/}

                    </div>

                    </div>

                    <div className=" sm:pt-4 sm:px-10">
                        <div
                            className="prose prose-lg mt-1 max-w-none leading-8 text-slate-700 prose-headings:text-[#102d57] prose-a:text-blue-700 prose-img:rounded-2xl prose-pre:rounded-xl"
                            dangerouslySetInnerHTML={{
                                __html: DOMPurify.sanitize(body),
                            }}
                        />
                    </div>

                    {image && (
                        <img
                            src={image}
                            alt={post.title || "Daily post image"}
                            className="mt-8  w-full object-cover"
                            onError={(event) => {
                                event.currentTarget.style.display = "none";
                            }}
                        />
                    )}

                    <div className="p-6 sm:p-10">
                        {/*<div
                            className="prose prose-lg mt-1 max-w-none leading-8 text-slate-700 prose-headings:text-[#102d57] prose-a:text-blue-700 prose-img:rounded-2xl prose-pre:rounded-xl"
                            dangerouslySetInnerHTML={{
                                __html: DOMPurify.sanitize(body),
                            }}
                        />*/}


                        <div className="py-2 pb-0 sm:pt-4 sm:pb-0">

                        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-slate-500">
                            
                            <span className="inline-flex items-center gap-2">
                                <CalendarDays size={16} />
                                {formatDate(createdAt)}
                            </span>
                            <span className="inline-flex items-center gap-2">
                                <Eye size={16} />
                                {views} views
                            </span>
                            <span className="inline-flex items-center gap-2">
                                <Heart size={16} />
                                {likes} likes
                            </span>
                        </div>
                    </div>


                        <div className="mt-10 flex flex-wrap items-center justify-between border-t border-slate-100 pt-6">
                            {isPublishingItem && (
                                <>
                                    <button
                                        type="button"
                                        onClick={handleLike}
                                        disabled={!isAuthenticated}
                                        className="inline-flex items-center gap-2 rounded-xl borde px-4 py-2.5 text-sm font-semibold text-slate-700 transition disabled:cursor-not-allowed disabled:opacity-50"
                                        title={!isAuthenticated ? "Log in to like this post" : "Like this post"}
                                    >
                                        <Heart size={26} className={engagementData.liked ? "fill-rose-500 text-rose-500" : ""} />
                                        {likes}
                                    </button>
                                    
                                    <button
                                        type="button"
                                        onClick={handleBookmark}
                                        disabled={!isAuthenticated}
                                        className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 transition disabled:cursor-not-allowed disabled:opacity-50"
                                        title={!isAuthenticated ? "Log in to save this post" : "Save this post"}
                                    >
                                        <Bookmark size={26} className={engagementData.bookmarked ? "fill-blue-600 text-blue-600" : ""} />
                                        
                                    </button>
                                </>
                            )}
                            <span className="inline-flex items-center gap-2 text-sm text-slate-500">
                                <Eye size={26} />
                                {views}
                            </span>
                            <button
                                type="button"
                                onClick={handleShare}
                                disabled={sharing}
                                className="inline-flex items-center gap-2 rounded-xl  px-4 py-2.5 text-sm font-semibold text-white transition  disabled:opacity-60"
                            >
                                <Share2 size={26}  className="text-slate-700" />
                            </button>
                        </div>

                        {error && <p className="mt-4 text-sm text-rose-600">{error}</p>}
                    </div>
                </article>

                {isPublishingItem && (
                    <div className="mt-10 rounded-[1.5rem] bg-white p-6 shadow-sm sm:p-8">
                        <CommentSection contentId={post.id} />
                    </div>
                )}
            </div>
        </main>
    );
}
