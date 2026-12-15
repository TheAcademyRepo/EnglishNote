import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import engagement from "../services/engagement";
import { useAuth } from "../context/AuthContext";

import {
  BookOpen,
  Heart,
  MessageCircle,
  Share2,
  Eye,
  Search,
  Grid2X2,
  RectangleHorizontal,
  ChevronRight,
  RefreshCw,
  Library,
} from "lucide-react";

import api from "../services/api";

const API_ORIGIN = (
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api"
)
  .replace(/\/api\/?$/, "")
  .replace(/\/+$/, "");

const SHAPE_STORAGE_KEY = "englishnote_library_card_shape";

const asList = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.results)) return value.results;
  return [];
};

const cleanText = (html = "") =>
  String(html)
    .replace(/<script\b[^<]*[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^<]*[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

const excerpt = (value, limit = 115) => {
  const text = cleanText(value || "");

  if (!text) return "";

  return text.length > limit
    ? `${text.slice(0, limit).trim()}…`
    : text;
};

const getItemExcerpt = (item, limit = 115) =>
  excerpt(
    item?.excerpt ||
      item?.content ||
      item?.body ||
      item?.description ||
      item?.summary ||
      "",
    limit
  );

const dateText = (value) => {
  if (!value) return "Recently";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Recently";

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
};

/*
|--------------------------------------------------------------------------
| Correct content detail URL
|--------------------------------------------------------------------------
*/

const contentPath = (item) => {
  if (item?.url) return item.url;

  // Both the newer Publishing Daily content and legacy Dailypost records
  // use one public detail page. The source query selects the correct API.
  if (item?.content_type === "daily") {
    return `/daily-posts/${item.slug}?source=publishing`;
  }

  if (item?.content_type === "legacy_daily") {
    return `/daily-posts/${item.slug}?source=legacy`;
  }

  if (item?.content_type === "legacy_post") {
    return `/posts/${item.slug}`;
  }

  return `/content/${item.slug}`;
};

/*
|--------------------------------------------------------------------------
| Image URL
|--------------------------------------------------------------------------
*/

const imageUrl = (item) => {
  const raw =
    item?.image_url ||
    item?.image ||
    item?.featured_image ||
    item?.cover_image ||
    item?.thumbnail;

  if (!raw || typeof raw !== "string") return "";

  if (/^(https?:|data:|blob:)/i.test(raw)) {
    return raw;
  }

  return `${API_ORIGIN}${raw.startsWith("/") ? "" : "/"}${raw}`;
};

/*
|--------------------------------------------------------------------------
| Author name
|--------------------------------------------------------------------------
*/

const authorName = (item) => {
  const author =
    typeof item?.author === "object"
      ? item.author
      : {};

  const fullName =
    item?.author_full_name ||
    item?.author_name ||
    author?.full_name ||
    [author?.first_name, author?.last_name]
      .filter(Boolean)
      .join(" ") ||
    author?.name ||
    author?.username ||
    item?.author_username ||
    (typeof item?.author === "string" ? item.author : "") ||
    "EnglishNote";

  return String(fullName)
    .replace(/[_\.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (letter) => letter.toLowerCase());
};

const authorAvatarUrl = (item) => {
  const author = typeof item?.author === "object" ? item.author : {};
  const profile = author?.community_profile || author?.profile || {};
  const raw =
    item?.author_avatar ||
    item?.author_profile_picture ||
    item?.author_image ||
    item?.author_photo ||
    author?.avatar ||
    author?.profile_picture ||
    author?.profile_image ||
    author?.image ||
    profile?.avatar ||
    profile?.profile_picture ||
    profile?.image ||
    "";

  if (!raw || typeof raw !== "string") return "";
  if (/^(https?:|data:|blob:)/i.test(raw)) return raw;

  return `${API_ORIGIN}${raw.startsWith("/") ? "" : "/"}${raw}`;
};

function AuthorAvatar({ item, size = "h-9 w-9" }) {
  const [broken, setBroken] = useState(false);
  const image = authorAvatarUrl(item);
  const name = authorName(item);

  useEffect(() => setBroken(false), [image]);

  return (
    <div
      className={`${size} flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e9edff] text-xs font-bold text-[#33458e]`}
    >
      {image && !broken ? (
        <img
          src={image}
          alt={`${name} profile`}
          loading="lazy"
          onError={() => setBroken(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        name.slice(0, 1).toUpperCase()
      )}
    </div>
  );
}

const categoryName = (item) =>
  item?.category_name ||
  item?.category?.name ||
  "Other articles";

const categoryKey = (item) =>
  String(
    item?.category_id ||
      item?.category?.id ||
      item?.category_slug ||
      categoryName(item)
  ).toLowerCase();

/*
|--------------------------------------------------------------------------
| Reusable image component
|--------------------------------------------------------------------------
*/

function Image({ item, className = "" }) {
  const [broken, setBroken] = useState(false);

  const src = imageUrl(item);

  useEffect(() => {
    setBroken(false);
  }, [src]);

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-[#e8efff] to-[#d7e4f7] ${className}`}
    >
      {src && !broken ? (
        <img
          src={src}
          alt={item?.title || "EnglishNote"}
          loading="lazy"
          onError={() => setBroken(true)}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full min-h-24 items-center justify-center text-[#315b94]">
          <BookOpen size={34} />
        </div>
      )}
    </div>
  );
}

/*
|--------------------------------------------------------------------------
| Library shape switcher
|--------------------------------------------------------------------------
*/

function ShapeToggle({ shape, onChange }) {
  return (
    <div
      className="flex items-center gap-1 rounded-full bg-[#eaf0fa] p-1"
      aria-label="Change Library card layout"
    >
      <button
        type="button"
        onClick={() => onChange("square")}
        aria-label="Square card layout"
        aria-pressed={shape === "square"}
        className={`grid h-9 w-9 place-items-center rounded-full transition ${
          shape === "square"
            ? "bg-[#1b2b5b] text-white shadow"
            : "text-[#536586] hover:bg-white"
        }`}
      >
        <Grid2X2 size={17} />
      </button>

      <button
        type="button"
        onClick={() => onChange("rectangle")}
        aria-label="Rectangle card layout"
        aria-pressed={shape === "rectangle"}
        className={`grid h-9 w-9 place-items-center rounded-full transition ${
          shape === "rectangle"
            ? "bg-[#1b2b5b] text-white shadow"
            : "text-[#536586] hover:bg-white"
        }`}
      >
        <RectangleHorizontal size={18} />
      </button>
    </div>
  );
}

/*
|--------------------------------------------------------------------------
| DailyPost card
|--------------------------------------------------------------------------
*/

function DailyPostCard({ item }) {
  const { isAuthenticated } = useAuth();
  const isPublishingItem = item?.content_type === "daily";
  const [stats, setStats] = useState({
    likes_count: item?.likes_count ?? item?.likes ?? 0,
    comments_count: item?.comments_count ?? 0,
    shares_count: item?.shares_count ?? 0,
    liked: Boolean(item?.liked),
  });
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    setStats({
      likes_count: item?.likes_count ?? item?.likes ?? 0,
      comments_count: item?.comments_count ?? 0,
      shares_count: item?.shares_count ?? 0,
      liked: Boolean(item?.liked),
    });
  }, [item?.id, item?.likes_count, item?.likes, item?.comments_count, item?.shares_count, item?.liked]);

  useEffect(() => {
    let active = true;
    if (!isPublishingItem || !item?.id) return undefined;
    engagement.summary(item.id)
      .then((result) => {
        if (active) setStats((current) => ({ ...current, ...result }));
      })
      .catch(() => {});
    return () => { active = false; };
  }, [isPublishingItem, item?.id]);

  const handleLike = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isAuthenticated || !isPublishingItem) return;
    try {
      const result = await engagement.like(item.id);
      setStats((current) => ({ ...current, ...result }));
    } catch (error) {
      console.error("Could not like DailyPost.", error);
    }
  };

  const handleShare = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (sharing) return;
    setSharing(true);
    const url = `${window.location.origin}${contentPath(item)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: item.title || "EnglishNote DailyPost", text: getItemExcerpt(item, 150), url });
      } else {
        await navigator.clipboard.writeText(url);
        window.alert("DailyPost link copied.");
      }
      if (isPublishingItem && item?.id) {
        try {
          const result = await engagement.share(item.id, "link");
          setStats((current) => ({ ...current, ...result }));
        } catch (error) {
          console.warn("Share count could not be updated.", error);
        }
      }
    } catch (error) {
      if (error?.name !== "AbortError") console.error("Sharing failed.", error);
    } finally {
      setSharing(false);
    }
  };

  const detailUrl = contentPath(item);
  const image = imageUrl(item);
  const views = item?.views_count ?? item?.views ?? 0;

  return (
    <article className="group w-[310px] shrink-0 snap-start overflow-hidden rounded-[22px] border border-slate-100 bg-white shadow-[0_8px_28px_rgba(18,39,82,.08)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_38px_rgba(18,39,82,.13)] sm:w-[350px]">
      <div className="flex items-center justify-between px-4 py-4 sm:px-5">
        <Link to={detailUrl} className="flex min-w-0 items-center gap-3">
          <AuthorAvatar item={item} size="h-11 w-11" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#18284e]">{authorName(item)}</p>
            <p className="mt-0.5 text-xs text-slate-400">{dateText(item.published_at || item.created_at)}</p>
          </div>
        </Link>
        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-blue-700">DailyPost</span>
      </div>

      <Link to={detailUrl} className="block">
        {item.title && (
          <h3 className="px-4 pb-2 text-base font-extrabold leading-6 text-[#17284d] sm:px-5">{item.title}</h3>
        )}
        {getItemExcerpt(item, 240) && (
          <p className="px-4 pb-3 text-sm leading-6 text-slate-600 sm:px-5">
            {getItemExcerpt(item, 240)}
          </p>
        )}
        {image ? (
          <div className="mx-3 overflow-hidden rounded-xl bg-slate-100 sm:mx-4">
            <div className="relative aspect-[4/5] max-h-[390px] w-full">
              <img
                src={image}
                alt={item.title || "DailyPost image"}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                onError={(event) => { event.currentTarget.parentElement.style.display = "none"; }}
              />
            </div>
          </div>
        ) : null}
        <div className="flex items-center justify-between px-4 py-3 text-xs text-slate-400 sm:px-5">
          <span>{Number(stats.likes_count || 0).toLocaleString()} likes</span>
          <span>{Number(stats.comments_count || 0).toLocaleString()} comments</span>
        </div>
      </Link>

      <div className="mx-4 border-t border-slate-100 sm:mx-5" />
      <div className="grid grid-cols-4 gap-1 px-3 py-2">
        <button type="button" onClick={handleLike} disabled={!isPublishingItem || !isAuthenticated}
          title={!isAuthenticated ? "Log in to like this DailyPost" : "Like"}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-semibold transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 ${stats.liked ? "text-rose-600" : "text-slate-600"}`}>
          <Heart size={17} className={stats.liked ? "fill-rose-500" : ""} /> Like
        </button>
        <Link to={`${detailUrl}#comments`} className="flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50">
          <MessageCircle size={17} /> Comment
        </Link>
        <button type="button" onClick={handleShare} disabled={sharing}
          className="flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60">
          <Share2 size={17} /> Share
        </button>
        <Link to={detailUrl} className="flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50" title={`${views} views`}>
          <Eye size={17} /> {Number(views).toLocaleString()}
        </Link>
      </div>
    </article>
  );
}

/*
|--------------------------------------------------------------------------
| Recent blog post card
|--------------------------------------------------------------------------
*/

function RecentPostCard({ item }) {
  return (
    <Link
      to={contentPath(item)}
      className="group flex w-[290px] shrink-0 items-center gap-3 rounded-2xl bg-white p-3 shadow-[0_4px_18px_rgba(18,39,82,.07)] transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <Image item={item} className="h-20 w-24 shrink-0 rounded-xl" />

      <div className="min-w-0">
        <p className="line-clamp-1 text-[10px] font-bold uppercase tracking-wider text-[#5367a4]">
          {categoryName(item)}
        </p>

        <h3 className="mt-1 line-clamp-2 text-sm font-bold leading-5 text-[#17284d] group-hover:text-blue-700">
          {item.title}
        </h3>

        {/*<p className="mt-1 line-clamp-2 text-xs leading-4 text-slate-500">
          {getItemExcerpt(item, 85) || "Open this article to read more."}
        </p>*/}

        <div className="mt-2 flex min-w-0 items-center gap-1.5">
          <AuthorAvatar item={item} size="h-5 w-5" />
          <p className="truncate text-[11px] text-slate-400">
            {authorName(item)} · {dateText(item.published_at || item.created_at)}
          </p>
        </div>
      </div>
    </Link>
  );
}

/*
|--------------------------------------------------------------------------
| Featured article
|--------------------------------------------------------------------------
*/

function ArticleFeature({ item }) {
  return (
    <Link
      to={contentPath(item)}
      className="group block min-w-0 overflow-hidden rounded-2xl bg-white shadow-[0_5px_22px_rgba(18,39,82,.08)] transition hover:-translate-y-1 hover:shadow-lg"
    >
      <Image item={item} className="h-56 w-full" />

      <div className="p-4">
        <span className="text-[10px] font-bold uppercase tracking-widest text-[#5367a4]">
          {categoryName(item)}
        </span>

        <h3 className="mt-1 line-clamp-2 text-lg font-extrabold leading-6 text-[#17284d] group-hover:text-blue-700">
          {item.title}
        </h3>

        <p className="mt-2 min-h-10 line-clamp-1 text-sm leading-5 text-slate-500">
          {getItemExcerpt(item, 100) || "Open this article to read more."}
        </p>

        <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
          <div className="flex justify-center items-center gap-2">
            <AuthorAvatar item={item} />
            <span>
              {authorName(item)} · {dateText(item.published_at || item.created_at)}
            </span>
          </div>
          

          <span className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <Heart size={13} />
              {item.likes ?? 0}
            </span>

            <span className="flex items-center gap-1">
              <Eye size={13} />
              {item.views ?? 0}
            </span>
          </span>
        </div>
      </div>
    </Link>
  );
}

/*
|--------------------------------------------------------------------------
| Smaller article card
|--------------------------------------------------------------------------
*/

function ArticleMini({ item }) {
  return (
    <Link
      to={contentPath(item)}
      className="group flex min-w-0 items-center gap-3 rounded-xl bg-white p-2.5 shadow-[0_3px_14px_rgba(18,39,82,.06)] transition hover:shadow-md"
    >
      <Image
        item={item}
        className="h-[82px] w-[92px] shrink-0 rounded-lg"
      />

      <div className="min-w-0 grid">
        <span className="text-[10px] font-bold uppercase tracking-widest text-[#5367a4]">
          {categoryName(item)}
        </span>
        <h4 className="line-clamp-2 text-sm font-bold leading-5 text-[#17284d] group-hover:text-blue-700">
          {item.title}
        </h4>

        <p className="mt-1 line-clamp-1 text-xs leading-4 text-slate-500">
          {getItemExcerpt(item, 90) || "Open this article to read more."}
        </p>

        <div className="mt-2 flex min-w-0 items-center gap-1.5">
          <AuthorAvatar item={item} size="h-5 w-5" />
          <p className="truncate text-[11px] text-slate-400">
            {authorName(item)} · {dateText(item.published_at || item.created_at)}
          </p>
        </div>

        

        {/*<p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
          <Heart size={12} />
          {item.likes ?? 0}
        </p>*/}
      </div>
    </Link>
  );
}

/*
|--------------------------------------------------------------------------
| Subject card
|--------------------------------------------------------------------------
*/

function SubjectCard({ subject, shape }) {
  const rectangle = shape === "rectangle";

  return (
    <Link
      to={`/notes/${subject.slug}`}
      className={`group relative flex overflow-hidden bg-gradient-to-br from-[#1b2d60] to-[#315f9d] text-white shadow-[0_6px_22px_rgba(18,39,82,.12)] transition hover:-translate-y-1 hover:shadow-lg ${
        rectangle
          ? "min-h-[135px] flex-row items-center gap-5 rounded-2xl p-4"
          : "min-h-[210px] flex-col justify-end rounded-2xl p-5"
      }`}
    >
      <div
        className={`grid shrink-0 place-items-center rounded-xl bg-white/15 ${
          rectangle ? "h-20 w-24" : "mb-5 h-14 w-14"
        }`}
      >
        <BookOpen size={rectangle ? 30 : 25} />
      </div>

      <div className="relative min-w-0">
        <h3 className="text-lg font-extrabold">
          {subject.title}
        </h3>

        <p className="mt-1 text-xs text-blue-100">
          {subject.topics_count ?? 0} topics
        </p>
      </div>

      <ChevronRight
        size={18}
        className={`absolute text-white/70 transition group-hover:translate-x-1 ${
          rectangle ? "right-4 top-1/2 -translate-y-1/2" : "right-4 top-4"
        }`}
      />
    </Link>
  );
}

/*
|--------------------------------------------------------------------------
| Main Homepage
|--------------------------------------------------------------------------
*/

export default function Homepage() {
  const [tab, setTab] = useState("home");

  const [shape, setShape] = useState(() => {
    const saved = localStorage.getItem(SHAPE_STORAGE_KEY);

    return saved === "rectangle" ? "rectangle" : "square";
  });

  const [posts, setPosts] = useState([]);
  const [dailyPosts, setDailyPosts] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [subjectSearch, setSubjectSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const touchX = useRef(null);
  const touchY = useRef(null);

  /*
  |--------------------------------------------------------------------------
  | Save Library card preference
  |--------------------------------------------------------------------------
  */

  const changeShape = (newShape) => {
    setShape(newShape);
    localStorage.setItem(SHAPE_STORAGE_KEY, newShape);
  };

  /*
  |--------------------------------------------------------------------------
  | Load homepage content
  |--------------------------------------------------------------------------
  */

  const load = async () => {
    setLoading(true);
    setError("");

    const responses = await Promise.allSettled([
      api.get("/discovery/unified/", {
        params: {
          ordering: "newest",
          page: 1,
          page_size: 50,
        },
      }),

      api.get("/subjects/", {
        params: {
          ordering: "title",
        },
      }),
    ]);

    if (responses[0].status === "fulfilled") {
      const allContent = asList(responses[0].value.data);

      /*
       * New daily content + old daily posts.
       */

      const daily = allContent.filter((item) =>
        ["daily", "legacy_daily"].includes(item.content_type)
      );

      /*
       * New blogs, new posts and old legacy posts.
       */

      const articles = allContent.filter((item) =>
        ["blog", "post", "legacy_post"].includes(item.content_type)
      );

      setDailyPosts(daily);
      setPosts(articles);
    }

    if (responses[1].status === "fulfilled") {
      setSubjects(asList(responses[1].value.data));
    }

    if (responses.every((response) => response.status === "rejected")) {
      setError(
        "We couldn't load EnglishNote content. Please try again."
      );
    }

    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  /*
  |--------------------------------------------------------------------------
  | Recent blog posts
  |--------------------------------------------------------------------------
  */

  const recentPosts = useMemo(() => {
    return [...posts]
      .sort(
        (a, b) =>
          new Date(b.published_at || b.created_at || 0) -
          new Date(a.published_at || a.created_at || 0)
      )
      .slice(0, 12);
  }, [posts]);

  /*
  |--------------------------------------------------------------------------
  | Group articles by category
  |--------------------------------------------------------------------------
  */

  const grouped = useMemo(() => {
    const groups = new Map();

    [...posts]
      .sort(
        (a, b) =>
          new Date(b.published_at || b.created_at || 0) -
          new Date(a.published_at || a.created_at || 0)
      )
      .forEach((post) => {
        const key = categoryKey(post);

        if (!groups.has(key)) {
          groups.set(key, {
            name: categoryName(post),
            posts: [],
          });
        }

        groups.get(key).posts.push(post);
      });

    return [...groups.values()]
      .filter((group) => group.posts.length)
      .map((group) => ({
        ...group,
        posts: group.posts.slice(0, 4),
      }));
  }, [posts]);

  /*
  |--------------------------------------------------------------------------
  | Library subject search
  |--------------------------------------------------------------------------
  */

  const visibleSubjects = useMemo(() => {
    return subjects.filter((subject) =>
      (subject.title || "")
        .toLowerCase()
        .includes(subjectSearch.toLowerCase())
    );
  }, [subjects, subjectSearch]);

  /*
  |--------------------------------------------------------------------------
  | Horizontal swipe navigation
  |--------------------------------------------------------------------------
  */

  const touchStart = (event) => {
    touchX.current = event.touches[0].clientX;
    touchY.current = event.touches[0].clientY;
  };

  const touchEnd = (event) => {
    if (touchX.current === null) return;

    const dx =
      event.changedTouches[0].clientX - touchX.current;

    const dy =
      event.changedTouches[0].clientY - touchY.current;

    if (
      Math.abs(dx) > 65 &&
      Math.abs(dx) > Math.abs(dy) * 1.25
    ) {
      setTab(dx < 0 ? "library" : "home");
    }

    touchX.current = null;
    touchY.current = null;
  };

  /*
  |--------------------------------------------------------------------------
  | Render
  |--------------------------------------------------------------------------
  */

  return (
    <main
      className="min-h-screen bg-[#f5f7fc] text-[#17284d]"
      onTouchStart={touchStart}
      onTouchEnd={touchEnd}
    >
      {/* MAIN HOMEPAGE NAVIGATION */}

      <div className="sticky top-0 z-30 bg-[#f5f7fc]/95 px-4 backdrop-blur sm:px-6">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between">
          <div
            role="tablist"
            aria-label="EnglishNote homepage navigation"
            className="flex w-full items-center justify-around"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "home"}
              onClick={() => setTab("home")}
              className={`relative py-5 text-sm font-extrabold transition sm:text-base ${
                tab === "home"
                  ? "text-[#1b2b5b]"
                  : "text-slate-500 hover:text-[#1b2b5b]"
              }`}
            >
              For You

              {tab === "home" && (
                <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-[#3458dc]" />
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === "library"}
              onClick={() => setTab("library")}
              className={`relative py-5 text-sm font-extrabold transition sm:text-base ${
                tab === "library"
                  ? "text-[#1b2b5b]"
                  : "text-slate-500 hover:text-[#1b2b5b]"
              }`}
            >
              Library

              {tab === "library" && (
                <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-[#3458dc]" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* PAGE CONTENT */}

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9">
        {error && (
          <div className="mb-6 flex items-center justify-between rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
            <span>{error}</span>

            <button
              type="button"
              onClick={load}
              className="flex items-center gap-2 font-bold"
            >
              <RefreshCw size={15} />
              Retry
            </button>
          </div>
        )}

        {/* =====================================================
            FOR YOU
        ===================================================== */}

        {tab === "home" ? (
          <>
            {/* DAILY POSTS */}

            <section className="mb-9">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-extrabold sm:text-2xl">
                    DailyPosts
                  </h2>

                  {/*<p className="mt-1 text-sm text-slate-500">
                    Short ideas and learning moments from the community.
                  </p>*/}
                </div>
                <Link to="/daily-posts" className="shrink-0 rounded-full bg-blue-50 px-3 py-2 text-xs font-extrabold text-blue-700 transition hover:bg-blue-100">See all</Link>
              </div>

              {loading ? (
                <div className="flex gap-4 overflow-hidden">
                  {[1, 2, 3].map((number) => (
                    <div
                      key={number}
                      className="h-80 w-[260px] shrink-0 animate-pulse rounded-2xl bg-white"
                    />
                  ))}
                </div>
              ) : dailyPosts.length ? (
                <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3">
                  {dailyPosts.map((item, index) => (
                    <div
                      className="snap-start"
                      key={item.id || item.slug || index}
                    >
                      <DailyPostCard item={item} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl bg-white p-7 text-sm text-slate-500">
                  No DailyPosts have been published yet.
                </div>
              )}
            </section>

            {/* RECENT BLOG POSTS */}

            <section className="mb-10">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-extrabold sm:text-2xl">
                    Recent Blog Posts
                  </h2>

                  {/*<p className="mt-1 text-sm text-slate-500">
                    The latest educational articles.
                  </p>*/}
                </div>
              </div>

              {loading ? (
                <div className="flex gap-3 overflow-hidden">
                  {[1, 2, 3].map((number) => (
                    <div
                      key={number}
                      className="h-28 w-72 shrink-0 animate-pulse rounded-2xl bg-white"
                    />
                  ))}
                </div>
              ) : recentPosts.length ? (
                <div className="flex snap-x gap-3 overflow-x-auto hide-scrollbar pb-3">
                  {recentPosts.map((post, index) => (
                    <div
                      key={post.id || post.slug || index}
                      className="snap-start"
                    >
                      <RecentPostCard item={post} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl bg-white p-7 text-sm text-slate-500">
                  No articles have been published yet.
                </div>
              )}
            </section>

            {/* ARTICLES BY CATEGORY */}

            <section>
              <div className="mb-5">
                <h2 className="text-xl font-extrabold sm:text-2xl">
                  Explore category
                </h2>

                {/*<p className="mt-1 text-sm text-slate-500">
                  Discover educational articles grouped by their categories.
                </p>*/}
              </div>

              {loading ? (
                <div className="h-80 animate-pulse rounded-2xl bg-white" />
              ) : grouped.length ? (
                <div className="space-y-9">
                  {grouped.map((group, index) => (
                    <section key={`${group.name}-${index}`}>
                      <div className="mb-3 flex items-center justify-between">
                        <h3 className="text-lg font-extrabold text-[#1b2b5b]">
                          {group.name}
                        </h3>

                        <span className="text-xs font-semibold text-slate-400">
                          {group.posts.length} articles
                        </span>
                      </div>

                      <div className="grid gap-3 lg:grid-cols-[1.08fr_.92fr]">
                        <ArticleFeature item={group.posts[0]} />

                        <div className="grid content-start gap-3">
                          {group.posts.slice(1, 4).map((post) => (
                            <ArticleMini
                              key={post.id || post.slug}
                              item={post}
                            />
                          ))}

                          {group.posts.length < 4 && (
                            <p className="px-2 py-3 text-xs text-slate-400">
                              More articles in this category will appear
                              here as they are published.
                            </p>
                          )}
                        </div>
                      </div>
                    </section>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl bg-white p-8 text-sm text-slate-500">
                  Published articles will appear here, grouped by their
                  assigned categories.
                </div>
              )}
            </section>
          </>
        ) : (
          /* =====================================================
             LIBRARY
          ===================================================== */

          <>
            <section className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-[#5367a4]">
                  <Library size={15} />
                  EnglishNote Library
                </div>

                <h2 className="mt-2 text-2xl font-extrabold text-[#1b2b5b] sm:text-3xl">
                  Explore Subjects
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Choose a subject to discover its topics and learning notes.
                </p>
              </div>

              <div className="flex w-full items-center gap-3 sm:w-auto">
                <label className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-xl bg-white px-4 shadow-sm sm:w-72">
                  <Search size={18} className="shrink-0 text-slate-400" />

                  <input
                    value={subjectSearch}
                    onChange={(event) =>
                      setSubjectSearch(event.target.value)
                    }
                    placeholder="Search subjects..."
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </label>

                <ShapeToggle
                  shape={shape}
                  onChange={changeShape}
                />
              </div>
            </section>

            {loading ? (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                {[1, 2, 3, 4].map((number) => (
                  <div
                    key={number}
                    className="h-48 animate-pulse rounded-2xl bg-white"
                  />
                ))}
              </div>
            ) : visibleSubjects.length ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visibleSubjects.map((subject) => (
                  <SubjectCard
                    key={subject.id || subject.slug}
                    subject={subject}
                    shape={shape}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500">
                {subjects.length
                  ? "No subjects match your search."
                  : "Subjects added to EnglishNote will appear here."}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}