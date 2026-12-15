import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  CalendarDays,
  Eye,
  Heart,
  MessageCircle,
  RefreshCw,
  Share2,
  Send,
} from "lucide-react";

import api from "../../services/api";
import engagement from "../../services/engagement";
import { useAuth } from "../../context/AuthContext";

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api")
  .replace(/\/api\/?$/, "")
  .replace(/\/+$/, "");

const asList = (value) => Array.isArray(value) ? value : Array.isArray(value?.results) ? value.results : [];
const dateText = (value) => {
  if (!value) return "Recently";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Recently" : date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};
const cleanText = (value = "") => String(value)
  .replace(/<script\b[^<]*[\s\S]*?<\/script>/gi, " ")
  .replace(/<style\b[^<]*[\s\S]*?<\/style>/gi, " ")
  .replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;/g, " ")
  .replace(/&amp;/g, "&")
  .replace(/\s+/g, " ").trim();
const imageUrl = (item) => {
  const raw = item?.image_url || item?.image || item?.featured_image || item?.cover_image || item?.thumbnail;
  if (!raw || typeof raw !== "string") return "";
  if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
  return `${API_ORIGIN}${raw.startsWith("/") ? "" : "/"}${raw}`;
};
const avatarUrl = (item) => {
  const raw = item?.author_avatar || item?.author_profile_picture || item?.author_image ||
    item?.author?.avatar || item?.author?.profile_picture || item?.author?.profile_image ||
    item?.author?.avatar_url || item?.author?.community_profile?.avatar ||
    item?.author?.profile?.avatar || item?.author?.profile?.avatar_url || "";
  if (!raw || typeof raw !== "string") return "";
  if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
  return `${API_ORIGIN}${raw.startsWith("/") ? "" : "/"}${raw}`;
};
const authorName = (item) => item?.author_display_name || item?.author_full_name || item?.author_username || item?.author?.username || "EnglishNote member";
const detailPath = (item) => `/daily-posts/${item.slug}?source=${item.content_type === "legacy_daily" ? "legacy" : "publishing"}`;

function Author({ item }) {
  const [failed, setFailed] = useState(false);
  const image = avatarUrl(item);
  const name = authorName(item);
  return (
    <div className="flex min-w-0 items-center gap-3">
      {image && !failed ? (
        <img src={image} alt={`${name}'s profile`} onError={() => setFailed(true)} className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-white" />
      ) : (
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-blue-100 text-sm font-extrabold text-blue-800">{String(name).charAt(0).toUpperCase()}</div>
      )}
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-slate-900">{name}</p>
        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500"><CalendarDays size={12} />{dateText(item.published_at || item.created_at)}</p>
      </div>
    </div>
  );
}

function DailyPostCard({ item }) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [liked, setLiked] = useState(Boolean(item.liked || item.is_liked));
  const [likes, setLikes] = useState(Number(item.likes_count ?? item.likes ?? 0));
  const [comments, setComments] = useState(Number(item.comments_count ?? 0));
  const [shares, setShares] = useState(Number(item.shares_count ?? 0));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const publishingItem = item.content_type === "daily";
  const media = imageUrl(item);
  const text = cleanText(item.excerpt || item.content || item.body || item.description || "");

  // The unified discovery endpoint supplies post metadata, but it does not
  // include the signed-in viewer's like state or live engagement totals.
  // Load the same authoritative summary used by DailyPostDetails so both
  // screens display the same heart state and comment/like/share counts.
  useEffect(() => {
    let active = true;

    if (!publishingItem || !item.id) return () => { active = false; };

    engagement.summary(item.id)
      .then((summary) => {
        if (!active || !summary) return;
        setLiked(Boolean(summary.liked));
        setLikes(Number(summary.likes_count ?? 0));
        setComments(Number(summary.comments_count ?? 0));
        setShares(Number(summary.shares_count ?? 0));
      })
      .catch((error) => {
        // Keep the values returned by discovery if the summary endpoint is
        // temporarily unavailable; the feed itself should remain usable.
        console.warn("DailyPost engagement summary could not be loaded.", error);
      });

    return () => { active = false; };
  }, [item.id, publishingItem]);

  const handleLike = async () => {
    if (!isAuthenticated) return navigate("/login");
    if (!publishingItem || busy) return;
    setBusy(true); setNotice("");
    try {
      const result = await engagement.like(item.id);
      const nextLiked = Boolean(result?.liked ?? result?.is_liked ?? !liked);
      setLiked(nextLiked);
      setLikes(Number(result?.likes_count ?? result?.total_likes ?? (likes + (nextLiked ? 1 : -1))));
    } catch (error) {
      setNotice(error?.response?.data?.detail || "Unable to update your like. Please try again.");
    } finally { setBusy(false); }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}${detailPath(item)}`;
    try {
      if (navigator.share) await navigator.share({ title: item.title || "DailyPost", text, url });
      else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(url); setNotice("Link copied to clipboard."); }
      else { window.prompt("Copy this link:", url); }
      if (publishingItem) {
        const result = await engagement.share(item.id, "link");
        setShares(Number(result?.shares_count ?? result?.total_shares ?? shares + 1));
      } else setShares((count) => count + 1);
    } catch (error) {
      if (error?.name !== "AbortError") setNotice("Could not share this DailyPost right now.");
    }
  };

  return (
    <article className="mx-auto w-full max-w-[680px] overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_32px_rgba(15,35,75,.07)] sm:rounded-3xl">
      <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-5">
        <Author item={item} />
        <span className="shrink-0 rounded-full bg-blue-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-blue-700">DailyPost</span>
      </div>

      <div className="px-4 pb-3 sm:px-5">
        {item.title && <Link to={detailPath(item)} className="block text-lg font-extrabold leading-6 text-slate-900 hover:text-blue-700 sm:text-xl">{item.title}</Link>}
        {text && <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600 sm:text-[15px]">{text.length > 520 ? `${text.slice(0, 520).trim()}…` : text}</p>}
      </div>

      {media ? (
        <Link to={detailPath(item)} aria-label={`Open ${item.title || "DailyPost"}`} className="group relative block w-full overflow-hidden bg-slate-100">
          <div className="mx-auto aspect-[4/5] max-h-[820px] w-full max-w-[680px]">
            <img src={media} alt={item.image_alt || item.title || "DailyPost image"} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.015]" loading="lazy" />
          </div>
          <span className="absolute bottom-4 right-4 grid h-10 w-10 place-items-center rounded-full bg-black/45 text-white backdrop-blur"><ArrowUpRight size={19} /></span>
        </Link>
      ) : (
        <Link to={detailPath(item)} className="mx-4 mb-4 flex min-h-28 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 px-6 text-center text-sm font-semibold text-blue-800 sm:mx-5">Open this DailyPost to read the full update</Link>
      )}

      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 text-xs text-slate-500 sm:px-5">
        <span className="flex items-center gap-1.5"><Heart size={14} className={liked ? "fill-rose-500 text-rose-500" : ""} />{likes.toLocaleString()} likes</span>
        <div className="flex items-center gap-3">
          <Link to={`${detailPath(item)}#comments`} className="hover:text-blue-700">{comments.toLocaleString()} comments</Link>
          <span>{shares.toLocaleString()} shares</span>
        </div>
      </div>

      <div className="grid grid-cols-4 px-2 py-1.5 sm:px-3">
        <button type="button" onClick={handleLike} disabled={busy || !publishingItem} title={!publishingItem ? "Likes are not enabled for this older DailyPost" : "Like DailyPost"} className={`flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 ${liked ? "text-rose-600" : "text-slate-600"}`}>
          <Heart size={18} className={liked ? "fill-current" : ""} /><span className="hidden xs:inline">Like</span>
        </button>
        <Link to={`${detailPath(item)}#comments`} className="flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 hover:text-blue-700"><MessageCircle size={18} /><span>Comment</span></Link>
        <button type="button" onClick={handleShare} className="flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 hover:text-blue-700"><Share2 size={18} /><span>Share</span></button>
        <Link to={detailPath(item)} className="flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 hover:text-blue-700"><Eye size={18} /><span>Views</span></Link>
      </div>
      {notice && <p role="status" className="px-5 pb-3 text-xs text-slate-500">{notice}</p>}
      <div className="px-5 pb-4 text-[11px] text-slate-400">{Number(item.views_count ?? item.views ?? 0).toLocaleString()} views</div>
    </article>
  );
}

export default function DailyPosts() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await api.get("/discovery/unified/", { params: { ordering: "newest", page: 1, page_size: 50 } });
      const all = asList(response.data);
      setPosts(all.filter((item) => ["daily", "legacy_daily"].includes(item.content_type)));
    } catch (err) {
      const data = err?.response?.data;
      const serverMessage = data?.detail || data?.page_size || data?.page ||
        (typeof data === "string" ? data : "");
      setError(serverMessage || err?.message || "We couldn't load DailyPosts. Please try again.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <main className="min-h-screen bg-[#f4f6fb] px-3 py-7 text-slate-900 sm:px-5 sm:py-10">
      <div className="mx-auto max-w-[980px]">
        <header className="mb-7 rounded-3xl bg-gradient-to-br from-[#102b63] via-[#17418a] to-[#315fbd] px-5 py-7 text-white shadow-lg sm:px-8 sm:py-9">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[.2em] text-blue-200">EnglishNote Community</p>
              <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">DailyPosts</h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">Short updates, learning moments and ideas shared by the EnglishNote community.</p>
            </div>
            <div className="flex items-center gap-2 text-sm font-semibold text-blue-100"><span className="h-2 w-2 rounded-full bg-emerald-300" />Community feed</div>
          </div>
        </header>

        <div className="mx-auto flex max-w-[680px] items-center justify-between gap-3 pb-4">
          <div><h2 className="text-lg font-extrabold">Latest updates</h2><p className="mt-1 text-xs text-slate-500">Newest posts from the community</p></div>
          <button type="button" onClick={load} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 shadow-sm hover:bg-slate-50 disabled:opacity-50"><RefreshCw size={14} className={loading ? "animate-spin" : ""} />Refresh</button>
        </div>

        <div className="space-y-5 sm:space-y-6">
          {loading ? Array.from({ length: 3 }).map((_, index) => <div key={index} className="mx-auto h-[520px] w-full max-w-[680px] animate-pulse rounded-3xl bg-white" />) : null}
          {!loading && error && <div className="mx-auto max-w-[680px] rounded-2xl border border-rose-100 bg-rose-50 p-5 text-sm text-rose-700">{error}<button type="button" onClick={load} className="ml-3 font-bold underline">Try again</button></div>}
          {!loading && !error && posts.length === 0 && <div className="mx-auto max-w-[680px] rounded-3xl bg-white p-10 text-center shadow-sm"><Send size={28} className="mx-auto text-blue-500" /><h3 className="mt-3 text-lg font-extrabold">No DailyPosts yet</h3><p className="mt-1 text-sm text-slate-500">When community members publish DailyPosts, they will appear here.</p></div>}
          {!loading && !error && posts.map((item, index) => <DailyPostCard key={item.id || item.slug || index} item={item} />)}
        </div>
      </div>
    </main>
  );
}
