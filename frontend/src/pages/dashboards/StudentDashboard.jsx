import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    Bookmark, MessageCircle, BookOpen, Users, UserRoundCheck,
    ArrowUpRight, RefreshCw, Sparkles, Newspaper, Compass,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import dashboard from "../../services/dashboard";
import engagement from "../../services/engagement";
import api from "../../services/api";

const listOf = (value) => {
    if (Array.isArray(value)) return value;
    if (Array.isArray(value?.results)) return value.results;
    if (Array.isArray(value?.data)) return value.data;
    return [];
};

const tiles = [
    {
        key: "bookmarks",
        title: "Saved resources",
        description: "Articles and learning materials you've bookmarked.",
        icon: Bookmark,
        href: "/dashboard/bookmarks/",
        tone: "from-[#123b78] to-[#2563a8]",
        shape: "square",
    },
    {
        key: "comments",
        title: "Your comments",
        description: "Your contributions to conversations across EnglishNote.",
        icon: MessageCircle,
        href: "#your-comments",
        tone: "from-[#164e63] to-[#0e7490]",
        shape: "diamond",
    },
    {
        key: "library",
        title: "Learning library",
        description: "Explore subjects, topics and structured learning notes.",
        icon: BookOpen,
        href: "/notes",
        tone: "from-[#1e3a8a] to-[#4338ca]",
        shape: "square",
    },
    {
        key: "community",
        title: "Community",
        description: "Discover educational posts and join the conversation.",
        icon: Users,
        href: "/explore",
        tone: "from-[#1d4ed8] to-[#0891b2]",
        shape: "diamond",
    },
    {
        key: "following",
        title: "Following",
        description: "Keep up with authors and people whose work you enjoy.",
        icon: UserRoundCheck,
        href: "/explore",
        tone: "from-[#312e81] to-[#1d4ed8]",
        shape: "square",
    },
];

function DashboardTile({ item, value }) {
    const Icon = item.icon;
    const card = (
        <div className={`group relative flex min-h-[205px] h-full flex-col justify-between overflow-hidden rounded-[26px] bg-gradient-to-br ${item.tone} p-5 text-white shadow-[0_14px_35px_rgba(15,45,90,0.13)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_42px_rgba(15,45,90,0.2)] sm:p-6`}>
            <div aria-hidden="true" className="pointer-events-none absolute -right-7 -top-8 h-32 w-32 rotate-12 rounded-[30px] border border-white/15 bg-white/[0.07] transition duration-500 group-hover:rotate-45 group-hover:scale-110" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-12 -right-5 h-32 w-32 rounded-full bg-white/[0.07]" />
            <div className="relative flex items-start justify-between gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20 backdrop-blur">
                    <Icon size={23} strokeWidth={1.8} />
                </span>
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white/95">
                    {value ?? 0}
                </span>
            </div>
            <div className="relative mt-8">
                <h2 className="text-lg font-bold tracking-tight">{item.title}</h2>
                <p className="mt-2 max-w-[18rem] text-sm leading-6 text-white/80">{item.description}</p>
                <span className="mt-4 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-white">
                    Open section <ArrowUpRight size={15} />
                </span>
            </div>
        </div>
    );

    return item.href.startsWith("#")
        ? <a href={item.href} className="block h-full">{card}</a>
        : <Link to={item.href} className="block h-full">{card}</Link>;
}

function FeedPreview({ items }) {
    if (!items.length) {
        return (
            <div className="rounded-3xl bg-white p-8 text-center shadow-[0_8px_30px_rgba(15,45,90,0.05)]">
                <Newspaper className="mx-auto text-[#1d4ed8]" size={30} />
                <h3 className="mt-3 font-bold text-slate-900">Your community feed is getting ready</h3>
                <p className="mt-1 text-sm text-slate-500">Explore EnglishNote and discover authors and published resources.</p>
                <Link to="/explore" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#123b78] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1d4ed8]">
                    Explore content <ArrowUpRight size={15} />
                </Link>
            </div>
        );
    }

    return (
        <div className="grid gap-4 md:grid-cols-2">
            {items.slice(0, 4).map((item) => {
                const title = item.title || item.content_title || "Untitled resource";
                const slug = item.slug || item.content_slug;
                const image = item.image || item.content_image || item.thumbnail;
                const href = slug ? `/content/${slug}` : "/explore";
                return (
                    <Link key={item.id || slug || title} to={href} className="group overflow-hidden rounded-3xl bg-white shadow-[0_8px_30px_rgba(15,45,90,0.05)] transition hover:-translate-y-0.5 hover:shadow-[0_15px_35px_rgba(15,45,90,0.1)]">
                        {image && <img src={image} alt="" loading="lazy" className="h-40 w-full object-cover transition duration-500 group-hover:scale-[1.02]" />}
                        <div className="p-5">
                            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#2563a8]">{item.content_type || "EnglishNote resource"}</p>
                            <h3 className="mt-2 font-bold leading-6 text-slate-900 group-hover:text-[#1d4ed8]">{title}</h3>
                            {(item.excerpt || item.description) && <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">{item.excerpt || item.description}</p>}
                            <p className="mt-4 text-xs text-slate-400">By {item.author_username || item.author?.username || "EnglishNote creator"}</p>
                        </div>
                    </Link>
                );
            })}
        </div>
    );
}

export default function StudentDashboard() {
    const { user } = useAuth();
    const [statistics, setStatistics] = useState({});
    const [bookmarks, setBookmarks] = useState([]);
    const [feed, setFeed] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const loadDashboard = useCallback(async (refresh = false) => {
        if (refresh) setRefreshing(true);
        else setLoading(true);
        setError("");

        const results = await Promise.allSettled([
            dashboard.overview(),
            engagement.myBookmarks(),
            api.get("/community/feed/"),
        ]);

        const problems = [];

        if (results[0].status === "fulfilled") {
            setStatistics(results[0].value?.statistics || {});
        } else {
            problems.push("dashboard summary");
        }

        if (results[1].status === "fulfilled") {
            setBookmarks(listOf(results[1].value));
        } else {
            problems.push("saved resources");
        }

        if (results[2].status === "fulfilled") {
            setFeed(listOf(results[2].value?.data));
        } else {
            problems.push("community feed");
        }

        if (problems.length) {
            setError(`Some information could not be loaded: ${problems.join(", ")}. Use Refresh to try again.`);
        }

        setLoading(false);
        setRefreshing(false);
    }, []);

    useEffect(() => { loadDashboard(); }, [loadDashboard]);

    const displayName = user?.first_name || user?.username || "Student";
    const counts = {
        bookmarks: statistics.bookmarks ?? bookmarks.length,
        comments: statistics.comments ?? 0,
        library: "Explore",
        community: feed.length ? "Active" : "Discover",
        following: statistics.following ?? 0,
    };

    return (
        <div className="min-h-screen bg-[#f4f7fc]">
            <div className="mx-auto max-w-7xl space-y-9 px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
                <section className="relative isolate overflow-hidden rounded-[30px] bg-gradient-to-br from-[#0b2854] via-[#123b78] to-[#2563a8] px-6 py-8 text-white shadow-[0_20px_55px_rgba(18,59,120,0.2)] sm:px-9 sm:py-10">
                    <div aria-hidden="true" className="absolute -right-16 -top-24 -z-10 h-80 w-80 rounded-full border-[35px] border-white/[0.06]" />
                    <div aria-hidden="true" className="absolute -bottom-24 right-1/4 -z-10 h-64 w-64 rotate-45 rounded-[48px] bg-white/[0.05]" />
                    <div className="flex flex-col justify-between gap-7 md:flex-row md:items-end">
                        <div className="max-w-2xl">
                            <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl">
                                Welcome back, {displayName}!
                            </h1>
                            <p className="mt-3 max-w-xl text-sm leading-7 text-blue-100 sm:text-base">
                                Continue exploring knowledge, discover useful learning resources, save content for later and connect with authors in the EnglishNote community.
                            </p>
                            <Link to="/explore" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#123b78] shadow-lg transition hover:-translate-y-0.5 hover:bg-blue-50">
                                <Compass size={17} /> Explore content <ArrowUpRight size={16} />
                            </Link>
                        </div>
                        <div className="hidden h-36 w-36 shrink-0 items-center justify-center rounded-[34px] border border-white/20 bg-white/10 shadow-inner backdrop-blur md:flex">
                            <BookOpen size={66} strokeWidth={1.2} />
                        </div>
                    </div>
                </section>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#2563a8]">Your dashboard</p>
                        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#102b50]">Everything in one place</h2>
                        <p className="mt-1 text-sm text-slate-500">Your saved resources, learning and community activity.</p>
                    </div>
                    <button type="button" onClick={() => loadDashboard(true)} disabled={refreshing} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#123b78] shadow-sm transition hover:bg-blue-50 disabled:opacity-60">
                        <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} /> Refresh
                    </button>
                </div>

                {error && <div role="alert" className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{error}</div>}

                <section aria-label="Student dashboard shortcuts" className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {tiles.map((item) => <DashboardTile key={item.key} item={item} value={counts[item.key]} />)}
                </section>

                <section id="your-comments" className="scroll-mt-28 rounded-3xl bg-white p-6 shadow-[0_8px_30px_rgba(15,45,90,0.05)] sm:p-7">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-3">
                            <span className="rounded-2xl bg-cyan-50 p-3 text-cyan-700"><MessageCircle size={22} /></span>
                            <div>
                                <h2 className="font-bold text-slate-900">Your comment activity</h2>
                                <p className="mt-1 text-sm text-slate-500">Your comments help make EnglishNote a place for shared learning.</p>
                            </div>
                        </div>
                        <p className="text-3xl font-extrabold text-[#123b78]">{loading ? "—" : (statistics.comments ?? 0)}</p>
                    </div>
                    <p className="mt-4 text-xs leading-5 text-slate-400">This count comes from your account's comment activity. A dedicated personal comment-history view can be added when the backend exposes a user-comments endpoint.</p>
                </section>

                {/*<section className="space-y-5">
                    <div className="flex items-end justify-between gap-4">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#2563a8]">Community</p>
                            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#102b50]">From your learning community</h2>
                            <p className="mt-1 text-sm text-slate-500">Published resources shared by people across EnglishNote.</p>
                        </div>
                        <Link to="/explore" className="hidden items-center gap-2 text-sm font-bold text-[#1d4ed8] hover:text-[#123b78] sm:inline-flex">Explore all <ArrowUpRight size={16} /></Link>
                    </div>
                    {loading ? <div className="rounded-3xl bg-white p-10 text-center text-sm text-slate-500">Loading your dashboard...</div> : <FeedPreview items={feed} />}
                </section>

                {/*<section className="rounded-3xl bg-gradient-to-r from-[#e7f0ff] via-white to-[#e8f7fb] p-6 sm:p-8">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-xl font-extrabold text-[#102b50]">Keep building your knowledge</h2>
                            <p className="mt-1 text-sm text-slate-600">Your learning library is ready whenever you are.</p>
                        </div>
                        <Link to="/notes" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#123b78] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1d4ed8]">
                            Open learning library <BookOpen size={17} />
                        </Link>
                    </div>
                </section> */}
            </div>
        </div>
    );
}
