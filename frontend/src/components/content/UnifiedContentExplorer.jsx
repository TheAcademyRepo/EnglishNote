import { useEffect, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";

import discovery from "../../services/discovery";
import ExploreSearchResultCard from "./ExploreSearchResultCard";

const EMPTY_FILTERS = { content_types: [], categories: [], topics: [], authors: [] };

const SelectFilter = ({ label, value, onChange, options, placeholder }) => (
    <label className="block min-w-0">
        <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">{label}</span>
        <select value={value} onChange={(event) => onChange(event.target.value)}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10">
            <option value="">{placeholder}</option>
            {options.map((option) => (
                <option key={option.value ?? option.slug ?? option.id ?? option.username}
                    value={option.value ?? option.slug ?? option.username}>
                    {option.label ?? option.name ?? option.username}
                </option>
            ))}
        </select>
    </label>
);

export default function UnifiedContentExplorer() {
    const [items, setItems] = useState([]);
    const [searchInput, setSearchInput] = useState("");
    const [query, setQuery] = useState("");
    const [type, setType] = useState("");
    const [category, setCategory] = useState("");
    const [topic, setTopic] = useState("");
    const [author, setAuthor] = useState("");
    const [ordering, setOrdering] = useState("newest");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [filters, setFilters] = useState(EMPTY_FILTERS);
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState({ count: 0, total_pages: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        discovery.getFilters().then((data) => {
            if (!active) return;
            setFilters({
                content_types: data?.content_types || [],
                categories: data?.categories || [],
                topics: data?.topics || [],
                authors: data?.authors || [],
            });
        }).catch((err) => console.error("EXPLORE FILTERS ERROR:", err));
        return () => { active = false; };
    }, []);

    useEffect(() => {
        let active = true;
        const loadContent = async () => {
            try {
                setLoading(true);
                setError("");
                const data = await discovery.unified({
                    q: query || undefined,
                    type: type || undefined,
                    category: category || undefined,
                    topic: topic || undefined,
                    author: author || undefined,
                    ordering,
                    date_from: dateFrom || undefined,
                    date_to: dateTo || undefined,
                    page,
                    page_size: 12,
                });
                if (!active) return;
                setItems(data.results || []);
                setPagination({ count: data.count || 0, total_pages: data.total_pages || 0 });
            } catch (err) {
                if (!active) return;
                setError(err.response?.data?.detail || err.response?.data?.date_from?.[0] ||
                    err.response?.data?.date_to?.[0] || "Unable to load content. Please try again.");
                setItems([]);
            } finally {
                if (active) setLoading(false);
            }
        };
        loadContent();
        return () => { active = false; };
    }, [query, type, category, topic, author, ordering, dateFrom, dateTo, page]);

    const update = (setter) => (value) => { setter(value); setPage(1); };
    const submitSearch = (event) => { event.preventDefault(); setQuery(searchInput.trim()); setPage(1); };
    const resetFilters = () => {
        setType(""); setCategory(""); setTopic(""); setAuthor("");
        setOrdering("newest"); setDateFrom(""); setDateTo(""); setPage(1);
    };
    const hasFilters = Boolean(type || category || topic || author || ordering !== "newest" || dateFrom || dateTo);

    return (
        <section className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Discover EnglishNote</p>
                    <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950">Explore all content</h2>
                    <p className="mt-1 text-sm text-slate-500">Search articles, posts, learning notes and daily updates.</p>
                </div>
                <p className="text-sm text-slate-500"><strong className="text-slate-900">{pagination.count.toLocaleString()}</strong> results</p>
            </div>

            <form onSubmit={submitSearch} className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_8px_28px_rgba(15,35,70,0.05)] sm:flex-row">
                <div className="flex min-w-0 flex-1 items-center gap-3 px-3">
                    <Search size={19} className="shrink-0 text-slate-400" />
                    <input type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)}
                        placeholder="Search articles, posts, notes and topics..."
                        className="h-11 min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400" />
                </div>
                <button type="submit" className="rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-800">Search</button>
            </form>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_28px_rgba(15,35,70,0.04)] sm:p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-blue-700"><SlidersHorizontal size={18} /></span>
                        <div>
                            <h3 className="text-sm font-bold text-slate-900">Filter results</h3>
                            <p className="text-xs text-slate-500">Narrow results by type, topic, author or date.</p>
                        </div>
                    </div>
                    {hasFilters && <button type="button" onClick={resetFilters} className="text-xs font-semibold text-blue-700 hover:text-blue-900">Clear filters</button>}
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                    <SelectFilter label="Content type" value={type} onChange={update(setType)} options={filters.content_types} placeholder="All content" />
                    <SelectFilter label="Category" value={category} onChange={update(setCategory)} options={filters.categories} placeholder="All categories" />
                    <SelectFilter label="Topic" value={topic} onChange={update(setTopic)} options={filters.topics} placeholder="All topics" />
                    <SelectFilter label="Author" value={author} onChange={update(setAuthor)} options={filters.authors} placeholder="All authors" />
                    <SelectFilter label="Sort by" value={ordering} onChange={update(setOrdering)} options={[
                        { value: "newest", label: "Newest first" }, { value: "oldest", label: "Oldest first" },
                        { value: "most_viewed", label: "Most viewed" }, { value: "most_liked", label: "Most liked" },
                        { value: "title", label: "Title A–Z" },
                    ]} placeholder="Sort results" />
                </div>
                <div className="mt-3 grid max-w-xl grid-cols-2 gap-3">
                    <label className="block"><span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">From date</span>
                        <input type="date" value={dateFrom} onChange={(event) => update(setDateFrom)(event.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" /></label>
                    <label className="block"><span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">To date</span>
                        <input type="date" value={dateTo} onChange={(event) => update(setDateTo)(event.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" /></label>
                </div>
            </div>

            {loading && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-72 animate-pulse rounded-2xl bg-slate-100" />)}</div>}
            {!loading && error && <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</div>}
            {!loading && !error && items.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                    <h3 className="text-lg font-bold text-slate-900">No content found</h3>
                    <p className="mt-2 text-sm text-slate-500">Try another search term or clear one of your filters.</p>
                    {hasFilters && <button type="button" onClick={resetFilters} className="mt-4 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white">Clear filters</button>}
                </div>
            )}
            {!loading && !error && items.length > 0 && (
                <>
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {items.map((item) => <ExploreSearchResultCard key={item.id || item.slug} item={item} />)}
                    </div>
                    {pagination.total_pages > 1 && (
                        <div className="flex items-center justify-center gap-4 pt-3">
                            <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-40">Previous</button>
                            <span className="text-sm font-medium text-slate-500">Page {page} of {pagination.total_pages}</span>
                            <button type="button" disabled={page >= pagination.total_pages} onClick={() => setPage((current) => current + 1)} className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40">Next</button>
                        </div>
                    )}
                </>
            )}
        </section>
    );
}
