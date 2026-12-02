import { useEffect, useState } from "react";

import {
    useParams,
    Link,
} from "react-router-dom";

import {
    CalendarDays,
    Eye,
    Heart,
    ArrowLeft,
    Share2,
} from "lucide-react";

import DOMPurify from "dompurify";

import content from "../../services/content";
import api from "../../services/api";

import { useAuth } from "../../context/AuthContext";

import CommentSection from "../../components/content/LegacyCommentSection";


function formatDate(date) {
    if (!date) return "";

    return new Date(date).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
    });
}


export default function BlogDetails() {

    const { slug } = useParams();

    const { user } = useAuth();

    const [post, setPost] = useState(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [liked, setLiked] = useState(false);

    const [likes, setLikes] = useState(0);

    const [sharing, setSharing] = useState(false);
    const [relatedPosts, setRelatedPosts] = useState([]);


    // =====================================
    // LOAD BLOG POST
    // =====================================

    useEffect(() => {

        let active = true;

        const loadPost = async () => {

            setLoading(true);

            setError("");

            try {

                const data = await content.getPost(slug);

                if (!active) return;

                setPost(data);

                setLikes(data.likes || 0);

            } catch (err) {

                if (active) {

                    setError(
                        err.response?.data?.detail ||
                        "Unable to load this article."
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        loadPost();

        return () => {
            active = false;
        };

    }, [slug]);


    useEffect(() => {
        if (!post?.slug) return;
        let active = true;
        api.get("/posts/").then((response) => {
            const rows = Array.isArray(response.data) ? response.data : response.data?.results || [];
            const categoryId = post.category?.id || post.category;
            const related = rows.filter((item) => item.slug !== post.slug).sort((a, b) => {
                const aMatch = categoryId && (a.category?.id || a.category) === categoryId ? 1 : 0;
                const bMatch = categoryId && (b.category?.id || b.category) === categoryId ? 1 : 0;
                return bMatch - aMatch;
            }).slice(0, 3);
            if (active) setRelatedPosts(related);
        }).catch(() => { if (active) setRelatedPosts([]); });
        return () => { active = false; };
    }, [post?.slug]);

    // =====================================
    // LIKE / UNLIKE
    // =====================================

    const handleLike = async () => {

        try {

            const response = await content.likePost(slug);

            setLiked(response.liked);

            setLikes(response.likes);

        } catch (err) {

            console.error(
                "Unable to like post:",
                err.response?.data || err.message
            );

            setError("Unable to update your like.");

        }

    };


    // =====================================
    // SHARE
    // =====================================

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


    // =====================================
    // LOADING
    // =====================================

    if (loading) {

        return (
            <div className="max-w-4xl mx-auto p-10 text-center">
                Loading article...
            </div>
        );

    }


    // =====================================
    // ERROR
    // =====================================

    if (error && !post) {

        return (
            <div className="max-w-4xl mx-auto p-10">

                <p className="text-red-600 mb-5">
                    {error}
                </p>

                <Link
                    to="/"
                    className="text-blue-700"
                >
                    Return Home
                </Link>

            </div>
        );

    }


    if (!post) return null;


    // =====================================
    // ARTICLE
    // =====================================

    return (

        <main className="max-w-5xl mx-auto px-5 py-10">

            <Link
                to="/"
                className="inline-flex items-center gap-2 text-blue-700 mb-8"
            >

                <ArrowLeft size={18} />

                Back to Home

            </Link>


            <article>

                {/* CATEGORY */}

                {post.category_name && (

                    <span className="inline-block bg-blue-100 text-blue-900 px-4 py-2 rounded-full text-sm mb-5">
                        {post.category_name}
                    </span>

                )}


                {/* TITLE */}

                <h1 className="text-3xl md:text-5xl font-bold text-blue-950 leading-tight mb-6">
                    {post.title}
                </h1>


                {/* METADATA */}

                <div className="flex flex-wrap gap-5 text-gray-500 text-sm mb-8">

                    <span className="flex items-center gap-2">

                        <CalendarDays size={17} />

                        {formatDate(post.created_at)}

                    </span>

                    <span className="flex items-center gap-2">

                        <Eye size={17} />

                        {post.views || 0} views

                    </span>

                    <span className="flex items-center gap-2">

                        <Heart size={17} />

                        {likes} likes

                    </span>

                </div>


                {/* FEATURED IMAGE */}

                {post.image && (

                    <img
                        src={post.image}
                        alt={post.title}
                        className="w-full max-h-[500px] object-cover rounded-2xl mb-10"
                    />

                )}


                {/* ARTICLE BODY */}

                <div
                    className="prose prose-lg max-w-none leading-8 text-gray-700"
                    dangerouslySetInnerHTML={{
                        __html: DOMPurify.sanitize(
                            post.content || ""
                        ),
                    }}
                />


                {/* ACTIONS */}

                <div className="flex flex-wrap items-center gap-4 border-y py-6 mt-10">

                    <button
                        onClick={handleLike}
                        className={`flex items-center gap-2 px-5 py-3 rounded-xl ${
                            liked
                                ? "bg-red-100 text-red-700"
                                : "bg-gray-100 text-gray-700"
                        }`}
                    >

                        <Heart
                            size={19}
                            fill={liked ? "currentColor" : "none"}
                        />

                        {liked ? "Liked" : "Like"}

                        ({likes})

                    </button>


                    <button
                        onClick={handleShare}
                        disabled={sharing}
                        className="flex items-center gap-2 px-5 py-3 rounded-xl bg-blue-100 text-blue-900 disabled:opacity-50"
                    >

                        <Share2 size={19} />

                        {sharing ? "Sharing..." : "Share"}

                    </button>

                </div>


                {error && (
                    <p className="text-red-600 mt-4">
                        {error}
                    </p>
                )}


                {relatedPosts.length > 0 && (
                    <section className="mt-12">
                        <div className="mb-5"><p className="text-xs font-bold uppercase tracking-[.18em] text-blue-700">Continue exploring</p><h2 className="mt-1 text-2xl font-extrabold text-blue-950">Related articles</h2></div>
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                            {relatedPosts.map((item) => <Link key={item.id || item.slug} to={`/posts/${item.slug}`} className="group overflow-hidden rounded-2xl bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">{item.image && <img src={item.image} alt={item.title} className="h-36 w-full object-cover" />}<div className="p-5"><h3 className="line-clamp-2 font-bold text-slate-900 group-hover:text-blue-800">{item.title}</h3><p className="mt-2 line-clamp-2 text-sm text-slate-500">{String(item.content || "").replace(/<[^>]+>/g, " ").slice(0, 120)}</p></div></Link>)}
                        </div>
                    </section>
                )}

                {/* COMMENTS */}

                <CommentSection
                    slug={post.slug}
                    user={user}
                />

            </article>

        </main>

    );

}