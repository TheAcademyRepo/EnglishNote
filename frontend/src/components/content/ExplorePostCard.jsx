import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Heart, Eye } from "lucide-react";

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api")
    .replace(/\/api\/?$/, "").replace(/\/+$/, "");

const cleanText = (html = "") => String(html)
    .replace(/<script\b[^<]*[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^<]*[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

const excerpt = (value, limit = 100) => {
    const text = cleanText(value || "");
    return text.length > limit ? `${text.slice(0, limit).trim()}…` : text;
};

const dateText = (value) => {
    if (!value) return "Recently";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Recently";
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

const contentPath = (item) => item?.url || (item?.content_type === "legacy_post" ? `/posts/${item.slug}` : `/content/${item.slug}`);
const imageUrl = (item) => {
    const raw = item?.image_url || item?.image || item?.featured_image || item?.cover_image || item?.thumbnail;
    if (!raw || typeof raw !== "string") return "";
    if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
    return `${API_ORIGIN}${raw.startsWith("/") ? "" : "/"}${raw}`;
};
const authorName = (item) => {
    const author = typeof item?.author === "object" ? item.author : {};
    const fullName = item?.author_full_name || item?.author_name || author?.full_name ||
        [author?.first_name, author?.last_name].filter(Boolean).join(" ") || author?.name ||
        author?.username || item?.author_username || (typeof item?.author === "string" ? item.author : "") || "EnglishNote";
    return String(fullName).replace(/[_\.]+/g, " ").replace(/\s+/g, " ").trim().replace(/\b\w/g, (letter) => letter.toLowerCase());
};
const categoryName = (item) => item?.category_name || item?.category?.name || "Other articles";

function Image({ item, className = "" }) {
    const [broken, setBroken] = useState(false);
    const src = imageUrl(item);
    useEffect(() => setBroken(false), [src]);
    return <div className={`relative overflow-hidden bg-gradient-to-br from-[#e8efff] to-[#d7e4f7] ${className}`}>
        {src && !broken ? <img src={src} alt={item?.title || "EnglishNote"} loading="lazy" onError={() => setBroken(true)} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> :
            <div className="flex h-full min-h-24 items-center justify-center text-[#315b94]"><BookOpen size={34} /></div>}
    </div>;
}

// This follows the same featured Post/Article card design used on Homepage.jsx.
export default function ExplorePostCard({ item }) {
    return <Link to={contentPath(item)} className="group block min-w-0 overflow-hidden rounded-2xl bg-white shadow-[0_5px_22px_rgba(18,39,82,.08)] transition hover:-translate-y-1 hover:shadow-lg">
        <Image item={item} className="h-56 w-full" />
        <div className="p-4">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#5367a4]">{categoryName(item)}</span>
            <h3 className="mt-1 line-clamp-2 text-lg font-extrabold leading-6 text-[#17284d] group-hover:text-blue-700">{item.title}</h3>
            <p className="mt-2 line-clamp-2 text-sm leading-5 text-slate-500">{excerpt(item.excerpt || item.content || item.body, 100)}</p>
            <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                <div className="flex min-w-0 items-center gap-2">
                    {item.author_avatar ? (
                        <img src={item.author_avatar} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                    ) : (
                        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#e9edff] text-xs font-bold text-[#33458e]">
                            {authorName(item).slice(0, 1).toUpperCase()}
                        </div>
                    )}
                    <span className="truncate">{authorName(item)} · {dateText(item.published_at || item.created_at)}</span>
                </div>
                <span className="flex shrink-0 items-center gap-3">
                    <span className="flex items-center gap-1"><Heart size={13} />{item.likes ?? 0}</span>
                    <span className="flex items-center gap-1"><Eye size={13} />{item.views ?? 0}</span>
                </span>
            </div>
        </div>
    </Link>;
}
