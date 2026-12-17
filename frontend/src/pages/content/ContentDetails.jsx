import { useEffect, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import DOMPurify from "dompurify";

import publishing from "../../services/publishing";

import engagement from "../../services/engagement";

import CommentSection from "../../components/content/CommentSection";

import { useAuth } from "../../context/AuthContext";

import {
    Heart,
    Bookmark,
    Share2,
} from "lucide-react";


export default function ContentDetails() {

    const { slug } = useParams();
    const navigate = useNavigate();

    const { isAuthenticated } = useAuth();

    const [item, setItem] = useState(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [engagementData, setEngagementData] = useState({

        likes_count: 0,

        comments_count: 0,

        shares_count: 0,

        liked: false,

        bookmarked: false,

    });


    // LOAD CONTENT
    useEffect(() => {

        let active = true;

        const loadContent = async () => {

            try {

                setLoading(true);

                setError("");

                const data = await publishing.publicDetail(slug);

                if (!active) return;

                // Daily content must use the same public detail experience as
                // legacy DailyPosts. Keep /content/:slug working for old links
                // by redirecting only after the content type is confirmed.
                if (data.content_type === "daily") {
                    navigate(
                        `/daily-posts/${encodeURIComponent(data.slug || slug)}?source=publishing`,
                        { replace: true }
                    );
                    return;
                }

                // New publishing Educational Posts use the established BlogDetails
                // reading experience, while legacy posts continue to work there too.
                if (data.content_type === "post") {
                    navigate(
                        `/posts/${encodeURIComponent(data.slug || slug)}?source=publishing`,
                        { replace: true }
                    );
                    return;
                }

                setItem(data);

                // Record the view separately.
                try {

                    await publishing.recordView(data.id);

                } catch (viewError) {

                    console.error(
                        "VIEW RECORD ERROR:",
                        viewError
                    );

                }

                // Load engagement information.
                try {

                    const summary = await engagement.summary(data.id);

                    if (active) {
                        setEngagementData(summary);
                    }

                } catch (engagementError) {

                    console.error(
                        "ENGAGEMENT SUMMARY ERROR:",
                        engagementError
                    );

                }

            } catch (err) {

                console.error(
                    "CONTENT DETAILS ERROR:",
                    err
                );

                if (active) {
                    setError(
                        err.response?.data?.detail ||
                        "Unable to load this content."
                    );
                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        loadContent();

        return () => {
            active = false;
        };

    }, [slug, navigate]);


    // Apply publication-specific search metadata while this page is active.
    useEffect(() => {
        if (!item) return undefined;
        const previousTitle = document.title;
        const descriptionTag = document.querySelector('meta[name="description"]');
        const previousDescription = descriptionTag?.getAttribute("content") || "";
        const meta = descriptionTag || document.createElement("meta");
        if (!descriptionTag) {
            meta.setAttribute("name", "description");
            document.head.appendChild(meta);
        }
        document.title = item.seo_title || item.title || previousTitle;
        meta.setAttribute("content", item.seo_description || item.excerpt || previousDescription);
        return () => {
            document.title = previousTitle;
            if (previousDescription) meta.setAttribute("content", previousDescription);
            else if (!descriptionTag) meta.remove();
            else meta.removeAttribute("content");
        };
    }, [item]);

    // LIKE / UNLIKE
    const handleLike = async () => {

        if (!isAuthenticated) return;

        try {

            const data = await engagement.like(item.id);

            setEngagementData(previous => ({

                ...previous,

                liked: data.liked,

                likes_count: data.likes_count,

            }));

        } catch (err) {

            console.error(
                "LIKE ERROR:",
                err
            );

        }

    };


    // BOOKMARK
    const handleBookmark = async () => {

        if (!isAuthenticated) return;

        try {

            const data = await engagement.bookmark(item.id);

            setEngagementData(previous => ({

                ...previous,

                bookmarked: data.bookmarked,

            }));

        } catch (err) {

            console.error(
                "BOOKMARK ERROR:",
                err
            );

        }

    };


    // SHARE
    const handleShare = async () => {

        try {

            const shareUrl = window.location.href;

            if (navigator.share) {

                await navigator.share({

                    title: item.title,

                    url: shareUrl,

                });

            } else {

                await navigator.clipboard.writeText(
                    shareUrl
                );

            }

            const data = await engagement.share(
                item.id,
                "link"
            );

            setEngagementData(previous => ({

                ...previous,

                shares_count: data.shares_count,

            }));

        } catch (err) {

            if (err.name !== "AbortError") {

                console.error(
                    "SHARE ERROR:",
                    err
                );

                setError(
                    "Unable to share this content."
                );

            }

        }

    };


    if (loading) {

        return (

            <div className="p-10 text-center">

                Loading content...

            </div>

        );

    }


    if (error && !item) {

        return (

            <div className="p-10 text-center text-red-600">

                {error}

            </div>

        );

    }


    if (!item) {

        return (

            <div className="p-10 text-center">

                Content not found.

            </div>

        );

    }


    return (

        <main className="max-w-4xl mx-auto px-5 py-10">

            {/* CONTENT TYPE */}

            <span className="uppercase text-sm text-blue-600 font-semibold">

                {item.content_type}

            </span>


            {/* TITLE */}

            <h1 className="text-3xl md:text-4xl font-bold mt-3 mb-6">

                {item.title}

            </h1>


            {/* IMAGE */}

            {item.image && (

                <img
                    src={item.image}
                    alt={item.title}
                    className="w-full max-h-[450px] object-cover rounded-xl mb-7"
                />

            )}


            {/* AUTHOR INFORMATION */}

            <div className="flex flex-wrap gap-4 text-sm text-gray-500 mb-8">

                <span>
                    By {item.author_username || "Author"}
                </span>

                <span>
                    {item.views || 0} views
                </span>

            </div>


            {/* EXCERPT */}

            {item.excerpt && (

                <p className="text-lg text-gray-600 mb-8">

                    {item.excerpt}

                </p>

            )}


            {/* CONTENT BODY */}

            <article

                className="prose prose-lg max-w-none en-content-rendered"

                dangerouslySetInnerHTML={{

                    __html: DOMPurify.sanitize(
                        item.body || ""
                    ),

                }}

            />
            {item.tag_names?.length > 0 && <div className="mt-6 flex flex-wrap gap-2">{item.tag_names.map(tag => <span key={tag} className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">#{tag}</span>)}</div>}


            {/* ENGAGEMENT */}

            <div className="flex flex-wrap gap-3 mt-10 border-y py-5">

                <button
                    onClick={handleLike}
                    disabled={!isAuthenticated}
                    className="flex items-center gap-2 border rounded-lg px-4 py-2 disabled:opacity-50"
                >

                    <Heart
                        size={19}
                        className={
                            engagementData.liked
                                ? "fill-red-500 text-red-500"
                                : ""
                        }
                    />

                    {engagementData.likes_count}

                </button>


                <button
                    onClick={handleBookmark}
                    disabled={!isAuthenticated}
                    className="flex items-center gap-2 border rounded-lg px-4 py-2 disabled:opacity-50"
                >

                    <Bookmark
                        size={19}
                        className={
                            engagementData.bookmarked
                                ? "fill-blue-600 text-blue-600"
                                : ""
                        }
                    />

                    {engagementData.bookmarked
                        ? "Saved"
                        : "Save"}

                </button>


                <button
                    onClick={handleShare}
                    className="flex items-center gap-2 border rounded-lg px-4 py-2"
                >

                    <Share2 size={19} />

                    Share

                </button>

            </div>


            {!isAuthenticated && (

                <p className="text-sm text-gray-500 mt-3">

                    Log in to like, bookmark and comment.

                </p>

            )}


            {error && (

                <p className="text-red-600 mt-4">

                    {error}

                </p>

            )}


            {/* COMMENTS */}

            <CommentSection
                contentId={item.id}
            />

        </main>

    );

}