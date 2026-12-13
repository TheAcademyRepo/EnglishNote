import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, Users, UserPlus, UserCheck, ArrowUpRight, LoaderCircle, SlidersHorizontal, X } from "lucide-react";
import { getPeople, toggleFollow } from "../../services/community";
import { useAuth } from "../../context/AuthContext";

const ROLES = [
    { value: "", label: "All creators" },
    { value: "contributor", label: "Contributors" },
    { value: "author", label: "Authors" },
    { value: "editor", label: "Editors" },
    { value: "administrator", label: "Administrators" },
    { value: "super_administrator", label: "Super Administrators" },
];
const ROLE_LABELS = Object.fromEntries(ROLES.filter((r) => r.value).map((r) => [r.value, r.label.replace(/s$/, "")]));
const absolute = (value) => value?.startsWith("http") ? value : value ? `${import.meta.env.VITE_API_BASE_URL?.replace(/\/api\/?$/, "") || "http://127.0.0.1:8000"}${value}` : "";

function CreatorCard({ person, onFollow, busy, isAuthenticated }) {
    const name = person.display_name || person.full_name || person.username;
    const avatar = absolute(person.avatar);
    return (
        <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
            <div className="flex items-start justify-between gap-3">
                <Link to={`/profile/${encodeURIComponent(person.username)}`} className="flex min-w-0 items-center gap-3">
                    {avatar ? <img src={avatar} alt={name} className="h-14 w-14 shrink-0 rounded-2xl object-cover"/> : <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-xl font-bold text-blue-900">{name.slice(0,1).toUpperCase()}</div>}
                    <div className="min-w-0"><h3 className="truncate font-bold text-slate-900 hover:text-blue-800">{name}</h3><p className="truncate text-sm text-slate-500">@{person.username}</p></div>
                </Link>
                <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-800">{ROLE_LABELS[person.role] || "Creator"}</span>
            </div>
            <p className="mt-4 min-h-[3.5rem] text-sm leading-6 text-slate-600">{person.bio ? (person.bio.length > 115 ? `${person.bio.slice(0,112)}…` : person.bio) : "Discover this member's work and contributions to EnglishNote."}</p>
            <div className="mt-4 flex items-center gap-4 text-xs text-slate-500"><span><strong className="text-slate-800">{Number(person.followers_count || 0).toLocaleString()}</strong> followers</span><span><strong className="text-slate-800">{Number(person.following_count || 0).toLocaleString()}</strong> following</span></div>
            <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
                {isAuthenticated && <button type="button" disabled={busy} onClick={() => onFollow(person)} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-950 px-3 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50">{busy ? <LoaderCircle size={16} className="animate-spin"/> : person.is_following ? <UserCheck size={16}/> : <UserPlus size={16}/>}{person.is_following ? "Following" : "Follow"}</button>}
                <Link to={`/profile/${encodeURIComponent(person.username)}`} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-800">View profile <ArrowUpRight size={15}/></Link>
            </div>
        </article>
    );
}

export default function PeoplePage() {
    const { user } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const [query, setQuery] = useState(searchParams.get("q") || "");
    const [role, setRole] = useState(ROLES.some((item) => item.value === (searchParams.get("role") || "")) ? (searchParams.get("role") || "") : "");
    const [ordering, setOrdering] = useState(["newest", "most_followed", "alphabetical"].includes(searchParams.get("ordering")) ? searchParams.get("ordering") : "newest");
    const [people, setPeople] = useState([]);
    const [pagination, setPagination] = useState({ count: 0, next: null, previous: null, page: 1 });
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState("");
    const [busyIds, setBusyIds] = useState([]);
    const requestRef = useRef(0);

    const load = useCallback(async ({ page = 1, append = false } = {}) => {
        const requestId = ++requestRef.current;
        append ? setLoadingMore(true) : setLoading(true);
        setError("");
        try {
            const data = await getPeople({ q: query.trim(), role, ordering, page, page_size: 12 });
            if (requestId !== requestRef.current) return;
            const rows = Array.isArray(data) ? data : (data.results || []);
            setPeople((current) => append ? [...current, ...rows] : rows);
            setPagination({ count: data.count ?? rows.length, next: data.next || null, previous: data.previous || null, page });
        } catch (err) {
            if (requestId === requestRef.current) setError(err.response?.data?.detail || "We couldn't load the people directory. Please try again.");
        } finally {
            if (requestId === requestRef.current) { setLoading(false); setLoadingMore(false); }
        }
    }, [query, role, ordering]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setSearchParams({ ...(query.trim() ? { q: query.trim() } : {}), ...(role ? { role } : {}), ...(ordering !== "newest" ? { ordering } : {}) }, { replace: true });
            load({ page: 1 });
        }, 250);
        return () => clearTimeout(timer);
    }, [query, role, ordering, load, setSearchParams]);

    const handleFollow = async (person) => {
        if (!user) { window.location.href = "/login"; return; }
        setBusyIds((ids) => [...ids, person.id]);
        try {
            const result = await toggleFollow(person.username);
            setPeople((rows) => rows.map((row) => row.id === person.id ? { ...row, is_following: result.is_following, followers_count: Math.max(0, Number(row.followers_count || 0) + (result.is_following ? 1 : -1)) } : row));
        } catch (err) { setError(err.response?.data?.error || "Unable to update your follow status."); }
        finally { setBusyIds((ids) => ids.filter((id) => id !== person.id)); }
    };

    return <main className="min-h-screen bg-slate-50 pb-16">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-blue-950 via-blue-900 to-indigo-800 px-6 py-9 text-white shadow-sm sm:px-10 sm:py-12">
                <div className="max-w-2xl"><span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-blue-100"><Users size={14}/> ENGLISHNOTE COMMUNITY</span><h1 className="mt-4 text-3xl font-bold sm:text-4xl">Meet the people behind the ideas.</h1><p className="mt-3 max-w-xl text-sm leading-7 text-blue-100 sm:text-base">Discover contributors, authors and editors sharing knowledge and building the EnglishNote learning community.</p></div>
                {/*<div className="mt-7 flex flex-wrap gap-3 text-sm text-blue-100"><span className="rounded-full bg-white/10 px-3 py-1.5">{Number(pagination.count || 0).toLocaleString()} creators</span><span className="rounded-full bg-white/10 px-3 py-1.5">Find people. Follow ideas. Learn together.</span></div>*/}
            </section>

            <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-col gap-3 lg:flex-row">
                    <label className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-slate-200 px-4 focus-within:border-blue-400"><Search size={19} className="shrink-0 text-slate-400"/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, username or biography..." className="h-12 w-full bg-transparent text-sm text-slate-800 outline-none"/>{query && <button onClick={() => setQuery("")} aria-label="Clear search"><X size={17} className="text-slate-400"/></button>}</label>
                    <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3"><SlidersHorizontal size={17} className="text-slate-400"/><select value={ordering} onChange={(e) => setOrdering(e.target.value)} className="h-12 min-w-0 bg-transparent text-sm text-slate-700 outline-none"><option value="newest">Newest members</option><option value="most_followed">Most followed</option><option value="alphabetical">Alphabetical</option></select></label>
                </div>
                <div className="mt-4 flex gap-2 overflow-x-auto pb-1">{ROLES.map((item) => <button key={item.value || "all"} onClick={() => setRole(item.value)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${role === item.value ? "bg-blue-950 text-white" : "bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-800"}`}>{item.label}</button>)}</div>
            </section>

            <section className="mt-8">
                <div className="mb-5 flex items-end justify-between gap-3"><div><h2 className="text-xl font-bold text-slate-950">{role ? ROLES.find((r) => r.value === role)?.label : "All content creators"}</h2><p className="mt-1 text-sm text-slate-500">Search and connect with people contributing to EnglishNote.</p></div><span className="whitespace-nowrap text-sm text-slate-500">{Number(pagination.count || 0).toLocaleString()} found</span></div>
                {error && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
                {loading ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({length:6}).map((_,i)=><div key={i} className="h-56 animate-pulse rounded-2xl bg-slate-200"/>)}</div> : people.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{people.map((person)=><CreatorCard key={person.id} person={person} onFollow={handleFollow} busy={busyIds.includes(person.id)} isAuthenticated={Boolean(user)}/>)}</div> : <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center"><Users className="mx-auto text-slate-400" size={34}/><h3 className="mt-3 text-lg font-bold text-slate-900">No creators found</h3><p className="mt-1 text-sm text-slate-500">Try another name, username or role filter.</p><button onClick={() => {setQuery("");setRole("");setOrdering("newest");}} className="mt-4 rounded-xl bg-blue-950 px-4 py-2.5 text-sm font-semibold text-white">Clear filters</button></div>}
                {!loading && pagination.next && <div className="mt-8 text-center"><button disabled={loadingMore} onClick={() => load({page:pagination.page+1,append:true})} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:border-blue-400 hover:text-blue-800 disabled:opacity-60">{loadingMore && <LoaderCircle size={16} className="animate-spin"/>}{loadingMore ? "Loading..." : "Load more people"}</button></div>}
            </section>
        </div>
    </main>;
}
