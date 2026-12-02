import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, Eye, Heart, Share2, MessageCircle, ArrowUpRight } from "lucide-react";
import DOMPurify from "dompurify";
import content from "../../services/content";
import api from "../../services/api";

const listOf = value => Array.isArray(value) ? value : value?.results || [];
const imageOf = item => item?.image_url || item?.image || item?.cover_image || item?.featured_image || "";
const textOnly = html => String(html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

export default function DailyPostDetails() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true); setError("");
    Promise.allSettled([content.getDailyPost(slug), api.get("/dailypost/")]).then(([postResult, listResult]) => {
      if (!active) return;
      if (postResult.status === "fulfilled") {
        const current = postResult.value;
        setPost(current);
        if (listResult.status === "fulfilled") setRelated(listOf(listResult.value.data).filter(item => item.slug !== current.slug).slice(0, 3));
      } else setError(postResult.reason?.response?.data?.detail || "Unable to load this daily post.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug]);

  const share = async () => {
    if (!post || sharing) return;
    setSharing(true);
    try {
      if (navigator.share) await navigator.share({ title: post.title, text: textOnly(post.content).slice(0, 180), url: location.href });
      else { await navigator.clipboard.writeText(location.href); window.alert("Post link copied."); }
    } catch (err) { if (err.name !== "AbortError") setError("Sharing is not available right now."); }
    finally { setSharing(false); }
  };

  if (loading) return <div className="mx-auto max-w-4xl px-5 py-20 text-center text-slate-500">Loading daily post…</div>;
  if (!post) return <div className="mx-auto max-w-3xl px-5 py-20"><p className="text-rose-600">{error || "This post could not be found."}</p><Link to="/" className="mt-5 inline-flex text-blue-700">Return to For You</Link></div>;

  return <main className="min-h-screen bg-[#f5f8fd] px-4 py-8 sm:px-6 sm:py-12">
    <div className="mx-auto max-w-4xl">
      <Link to="/" className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-blue-800"><ArrowLeft size={17}/> Back to For You</Link>
      <article className="overflow-hidden rounded-[1.7rem] bg-white shadow-[0_12px_45px_rgba(15,40,80,.08)]">
        {imageOf(post) && <img src={imageOf(post)} alt={post.title || "Daily learning post"} className="max-h-[560px] w-full object-cover" onError={e => { e.currentTarget.style.display = "none"; }} />}
        <div className="p-6 sm:p-10">
          <span className="inline-flex rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-blue-800">Daily learning</span>
          <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-[#102d57] sm:text-5xl">{post.title}</h1>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500"><span className="flex items-center gap-2"><CalendarDays size={16}/>{post.created_at ? new Date(post.created_at).toLocaleDateString(undefined,{year:"numeric",month:"long",day:"numeric"}) : "Recently"}</span><span className="flex items-center gap-2"><Eye size={16}/>{post.views || 0} views</span><span className="flex items-center gap-2"><Heart size={16}/>{post.likes_count ?? post.likes ?? 0} likes</span></div>
          <div className="prose prose-lg mt-9 max-w-none prose-headings:text-[#102d57] prose-a:text-blue-700" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(post.content || "") }} />
          <div className="mt-9 flex flex-wrap gap-3 border-t border-slate-100 pt-6"><button onClick={share} disabled={sharing} className="inline-flex items-center gap-2 rounded-xl bg-[#123b78] px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"><Share2 size={17}/>{sharing ? "Sharing…" : "Share post"}</button><span className="inline-flex items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500"><MessageCircle size={17}/> Join the conversation</span></div>
          {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
        </div>
      </article>
      {related.length > 0 && <section className="mt-12"><div className="mb-5 flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-blue-700">Keep learning</p><h2 className="mt-1 text-2xl font-extrabold text-[#102d57]">More daily posts</h2></div><Link to="/" className="text-sm font-semibold text-blue-700">For You <ArrowUpRight size={15} className="inline"/></Link></div><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{related.map(item=><Link key={item.id || item.slug} to={`/daily-posts/${item.slug}`} className="group overflow-hidden rounded-2xl bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">{imageOf(item) ? <img src={imageOf(item)} alt={item.title} className="h-40 w-full object-cover"/> : <div className="h-40 bg-gradient-to-br from-blue-50 to-indigo-100"/>}<div className="p-5"><h3 className="line-clamp-2 font-bold text-slate-900 group-hover:text-blue-800">{item.title}</h3><p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">{textOnly(item.content).slice(0,120)}</p></div></Link>)}</div></section>}
    </div>
  </main>;
}
