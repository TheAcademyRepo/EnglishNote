import { Link } from "react-router-dom";
import { BookOpen, Eye, FileText, Heart, MoreVertical } from "lucide-react";
import ExplorePostCard from "./ExplorePostCard";

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api")
    .replace(/\/api\/?$/, "")
    .replace(/\/+$/, "");

const plainText = (value = "") => String(value)
    .replace(/<script\b[^<]*[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^<]*[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();

const getImage = (item) => {
    const raw = item?.image_url || item?.image || item?.featured_image || item?.thumbnail;
    if (!raw || typeof raw !== "string") return "";
    if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
    return `${API_ORIGIN}${raw.startsWith("/") ? "" : "/"}${raw}`;
};

const getAuthor = (item) => String(
    item?.author_display_name || item?.author_full_name ||
    item?.author_username || item?.author?.username || item?.author || "EnglishNote"
).replace(/[_.]+/g, " ").trim();

const formatDate = (value) => {
    if (!value) return "Recently";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Recently";
    return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
};

const destinationFor = (item) => {
    if (
        (item?.content_type === "note" || item?.content_type === "legacy_note") &&
        item?.subject_slug && item?.topic_slug
    ) {
        return `/notes/${item.subject_slug}/${item.topic_slug}/${item.slug}`;
    }
    return item?.url ||
        (item?.content_type === "legacy_post" ? `/posts/${item.slug}` :
            item?.content_type === "legacy_daily" ? `/daily-posts/${item.slug}` :
                `/content/${item.slug}`);
};

function Avatar({ item }) {
    const author = getAuthor(item);
    return item?.author_avatar ? (
        <img src={item.author_avatar} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
    ) : (
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#e9edff] text-xs font-bold text-[#33458e]">
            {author.slice(0, 1).toUpperCase()}
        </span>
    );
}

function DailyPostResultCard({ item }) {
    const image = getImage(item);
    const excerpt = plainText(item?.excerpt || item?.content || item?.body || "");
    return (
        <Link to={destinationFor(item)} className="group block min-w-0 overflow-hidden rounded-2xl bg-white shadow-[0_5px_22px_rgba(18,39,82,.09)] transition hover:-translate-y-1 hover:shadow-lg">
            <div className="flex items-center gap-3 px-4 py-3">
                <Avatar item={item} />
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[#18284e]">{getAuthor(item)}</p>
                    <p className="text-[11px] text-slate-400">{formatDate(item.published_at || item.created_at)}</p>
                </div>
                <MoreVertical size={17} className="text-slate-400" />
            </div>
            <div className="px-4 pb-4">
                <p className="mb-3 line-clamp-3 text-sm leading-6 text-slate-600">
                    {excerpt || item?.title || "Open this Daily Post to read more."}
                </p>
                {image ? (
                    <img src={image} alt={item?.title || "Daily post"} loading="lazy" className="max-h-72 w-full rounded-xl object-cover" />
                ) : (
                    <div className="flex min-h-36 items-center justify-center rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100 text-blue-400">
                        <BookOpen size={38} />
                    </div>
                )}
                <div className="mt-3 flex items-center gap-4 text-xs text-slate-400">
                    <span className="flex items-center gap-1"><Heart size={14} />{item?.likes ?? 0}</span>
                    <span className="flex items-center gap-1"><Eye size={14} />{item?.views ?? 0}</span>
                </div>
            </div>
        </Link>
    );
}

function LearningNoteResultCard({ item }) {
    const image = getImage(item);
    return (
        <Link to={destinationFor(item)} className="group flex min-h-32 min-w-0 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
            <div className="relative w-[34%] shrink-0 overflow-hidden bg-gradient-to-br from-blue-100 to-indigo-100">
                {image ? (
                    <img src={image} alt={item?.title || "Learning note"} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                ) : (
                    <div className="flex h-full items-center justify-center text-blue-700"><FileText size={38} strokeWidth={1.3} /></div>
                )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-center p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#5367a4]">
                    {item?.topic_name || item?.category_name || "Learning note"}
                </p>
                <h3 className="mt-1 line-clamp-2 text-base font-extrabold leading-6 text-[#192b55] transition group-hover:text-blue-700">
                    {item?.title || "Untitled note"}
                </h3>
                <p className="mt-2 text-xs text-slate-400">{formatDate(item?.created_at || item?.published_at)}</p>
            </div>
        </Link>
    );
}

export default function ExploreSearchResultCard({ item }) {
    const type = item?.content_type || item?.type || "";
    if (type === "daily" || type === "legacy_daily") return <DailyPostResultCard item={item} />;
    if (type === "note" || type === "legacy_note") return <LearningNoteResultCard item={item} />;
    return <ExplorePostCard item={item} />;
}
