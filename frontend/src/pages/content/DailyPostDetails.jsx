import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import DOMPurify from "dompurify";
import {
    ArrowLeft,
    Bookmark,
    CalendarDays,
    Eye,
    Heart,
    MessageCircle,
    Share2,
} from "lucide-react";

import content from "../../services/content";
import publishing from "../../services/publishing";
import engagement from "../../services/engagement";
import CommentSection from "../../components/content/CommentSection";
import { useAuth } from "../../context/AuthContext";


const API_ORIGIN = (
    import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api"
).replace(/\/api\/?$/, "").replace(/\/+$/, "");

const authorImageUrl = (item) => {
    const author = typeof item?.author === "object" ? item.author : {};
    const profile = author?.community_profile || author?.profile || item?.author_profile || {};
    const raw =
        item?.author_avatar ||
        item?.author_profile_picture ||
        item?.author_image ||
        author?.avatar ||
        author?.profile_picture ||
        author?.profile_image ||
        author?.avatar_url ||
        profile?.avatar ||
        profile?.avatar_url ||
        profile?.profile_picture ||
        profile?.avatar_url ||
        "";
    if (!raw || typeof raw !== "string") return "";
    if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
    return `${API_ORIGIN}${raw.startsWith("/") ? "" : "/"}${raw}`;
};


const mediaUrl = (raw) => {
    if (!raw || typeof raw !== "string") return "";
    if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
    return `${API_ORIGIN}${raw.startsWith("/") ? "" : "/"}${raw}`;
};

function DailyPostAuthorAvatar({ post, author }) {
    const [broken, setBroken] = useState(false);
    const image = authorImageUrl(post);
    useEffect(() => setBroken(false), [image]);
    return (
        <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-blue-100 text-lg font-bold text-blue-800 ring-2 ring-blue-50">
            {image && !broken ? (
                <img
                    src={image}
                    alt={`${author} profile`}
                    className="h-full w-full object-cover"
                    onError={() => setBroken(true)}
                />
            ) : (
                author.slice(0, 1).toUpperCase()
            )}
        </div>
    );
}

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
                        if (active) setPost((current) => current ? ({ ...current, views: (Number(current.views) || 0) + 1 }) : current);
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

    useEffect(() => {
        if (loading || !post || window.location.hash !== "#comments") return;
        const timer = window.setTimeout(() => {
            document.getElementById("comments")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 120);
        return () => window.clearTimeout(timer);
    }, [loading, post]);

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
                    title: "EnglishNote community post",
                    text: post.excerpt || post.body || post.content || "A post from the EnglishNote community",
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
    const image = mediaUrl(post.image_url || post.image || post.featured_image || "");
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

                            <DailyPostAuthorAvatar post={post} author={author} />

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
                        <div className="mt-7 w-full overflow-hidden bg-slate-950 sm:mt-9">
                            <div className="mx-auto flex max-h-[850px] min-h-[220px] w-full items-center justify-center">
                                <img
                                    src={image}
                                    alt={post.title || "Daily post image"}
                                    className="max-h-[850px] w-full object-contain"
                                    onError={(event) => {
                                        event.currentTarget.parentElement.parentElement.style.display = "none";
                                    }}
                                />
                            </div>
                        </div>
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
                            {isPublishingItem && (
                                <a href="#comments" className="inline-flex items-center gap-2 hover:text-blue-700">
                                    <MessageCircle size={16} />
                                    {engagementData.comments_count ?? 0} comments
                                </a>
                            )}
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
                            {isPublishingItem && (
                                <a
                                    href="#comments"
                                    className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                                >
                                    <MessageCircle size={22} />
                                    {engagementData.comments_count ?? 0}
                                </a>
                            )}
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
                    <div id="comments" className="mt-10 scroll-mt-24 rounded-[1.5rem] bg-white p-6 shadow-sm sm:p-8">
                        <CommentSection contentId={post.id} />
                    </div>
                )}
            </div>
        </main>
    );
}
