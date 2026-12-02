import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Search, Loader2 } from "lucide-react";
import academy from "../../services/academy";

const rows = value => Array.isArray(value) ? value : value?.results || [];
export default function CourseCatalog() {
    const [courses, setCourses] = useState([]);
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    useEffect(() => { let alive = true; academy.courses({ search: query }).then(data => { if (alive) setCourses(rows(data)); }).catch(e => { if (alive) setError(e.response?.data?.detail || "Could not load courses."); }).finally(() => alive && setLoading(false)); return () => { alive = false; }; }, [query]);
    return <main className="mx-auto max-w-6xl space-y-6 p-6"><header><h1 className="text-3xl font-bold">Explore courses</h1><p className="mt-2 text-slate-500">Find structured courses and continue learning.</p></header><label className="flex max-w-xl items-center gap-2 rounded-xl border bg-white px-4 py-3"><Search size={18}/><input className="w-full outline-none" placeholder="Search courses" value={query} onChange={e=>setQuery(e.target.value)}/></label>{error && <p className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}{loading ? <Loader2 className="animate-spin"/> : <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{courses.map(c=><article key={c.id} className="overflow-hidden rounded-2xl border bg-white">{c.image && <img src={c.image} alt="" className="h-40 w-full object-cover"/>}<div className="space-y-3 p-5"><h2 className="text-xl font-semibold">{c.title}</h2><p className="line-clamp-3 text-sm text-slate-600">{c.description}</p><p className="text-xs text-slate-500">{c.instructor_name} · {c.enrollment_count ?? 0} enrolled</p><Link className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-white" to={`/courses/${c.slug}`}><BookOpen size={16}/> View course</Link></div></article>)}</div>}</main>;
}
