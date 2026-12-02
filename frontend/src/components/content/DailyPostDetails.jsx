import { useEffect, useState } from "react";

import {
    useParams,
    Link,
} from "react-router-dom";

import {
    ArrowLeft,
    CalendarDays,
    Eye,
    Heart,
    Share2,
} from "lucide-react";

import DOMPurify from "dompurify";

import content from "../../services/content";


export default function DailyPostDetails() {

    const { slug } = useParams();

    const [post, setPost] = useState(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [sharing, setSharing] = useState(false);


    useEffect(() => {

        let active = true;

        const loadPost = async () => {

            setLoading(true);

            try {

                const data = await content.getDailyPost(slug);

                if (active) {
                    setPost(data);
                }

            } catch (err) {

                if (active) {
                    setError("Unable to load this daily post.");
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


    const handleShare = async () => {

        if (sharing) return;

        setSharing(true);

        try {

            if (navigator.share) {

                await navigator.share({
                    title: post.title,
                    text: post.title,
                    url: window.location.href,
                });

            } else {

                await navigator.clipboard.writeText(
                    window.location.href
                );

                alert("Daily post link copied!");

            }

        } catch (err) {

            if (err.name !== "AbortError") {
                setError("Unable to share this post.");
            }

        } finally {

            setSharing(false);

        }

    };


    if (loading) {

        return (
            <div className="p-10 text-center">
                Loading daily post...
            </div>
        );

    }


    if (error && !post) {

        return (
            <div className="max-w-4xl mx-auto p-10">

                <p className="text-red-600">
                    {error}
                </p>

                <Link
                    to="/"
                    className="text-blue-700 mt-5 inline-block"
                >
                    Return Home
                </Link>

            </div>
        );

    }


    if (!post) return null;


    return (

        <main className="max-w-4xl mx-auto px-5 py-10">

            <Link
                to="/"
                className="flex items-center gap-2 text-blue-700 mb-8"
            >

                <ArrowLeft size={18} />

                Back Home

            </Link>


            <article>

                <span className="inline-block bg-blue-100 text-blue-900 px-4 py-2 rounded-full text-sm mb-5">
                    Daily Learning
                </span>


                <h1 className="text-3xl md:text-5xl font-bold text-blue-950 mb-6">
                    {post.title}
                </h1>


                <div className="flex flex-wrap gap-5 text-gray-500 text-sm mb-8">

                    <span className="flex items-center gap-2">
                        <CalendarDays size={17} />

                        {new Date(
                            post.created_at
                        ).toLocaleDateString()}
                    </span>

                    <span className="flex items-center gap-2">
                        <Eye size={17} />

                        {post.views || 0} views
                    </span>

                    <span className="flex items-center gap-2">
                        <Heart size={17} />

                        {post.likes || 0} likes
                    </span>

                </div>


                {post.image && (

                    <img
                        src={post.image}
                        alt={post.title}
                        className="w-full max-h-[450px] object-cover rounded-2xl mb-8"
                    />

                )}


                <div
                    className="prose prose-lg max-w-none"
                    dangerouslySetInnerHTML={{
                        __html: DOMPurify.sanitize(
                            post.content || ""
                        ),
                    }}
                />


                <div className="border-t mt-10 pt-6">

                    <button
                        onClick={handleShare}
                        disabled={sharing}
                        className="flex items-center gap-2 bg-blue-900 text-white px-5 py-3 rounded-xl disabled:opacity-50"
                    >

                        <Share2 size={18} />

                        {sharing ? "Sharing..." : "Share Daily Post"}

                    </button>

                </div>

            </article>

        </main>

    );

}