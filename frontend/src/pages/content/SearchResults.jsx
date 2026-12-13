import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import discovery from "../../services/discovery";

const PAGE_SIZE = 12;

const INITIAL_FILTERS = {
    content_types: [],
    categories: [],
    topics: [],
    authors: [],
};

const INITIAL_PAGINATION = {
    count: 0,
    total_pages: 0,
};

function getPlainText(value = "") {
    if (!value) return "";

    return String(value)
        .replace(/<script\b[^<]*[\s\S]*?<\/script>/gi, " ")
        .replace(/<style\b[^<]*[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/\s+/g, " ")
        .trim();
}

function getExcerpt(item, limit = 150) {
    const source =
        item?.excerpt ||
        item?.description ||
        item?.content_text ||
        item?.content ||
        item?.body ||
        item?.rendered_content ||
        item?.content_html ||
        "";

    const text = getPlainText(source);

    if (!text) {
        return "Explore this educational article and discover more on EnglishNote.";
    }

    if (text.length <= limit) return text;

    return `${text.slice(0, limit).trimEnd()}…`;
}

function formatDate(value) {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    return new Intl.DateTimeFormat("en-NG", {
        day: "numeric",
        month: "short",
        year: "numeric",
    }).format(date);
}

function getImage(item) {
    return (
        item?.image_url ||
        item?.image ||
        item?.featured_image ||
        item?.thumbnail ||
        ""
    );
}

function getContentType(item) {
    const value = item?.content_type || item?.type || "article";

    return String(value)
        .replaceAll("_", " ")
        .replace(/\b\w/g, (character) => character.toUpperCase());
}

function FilterSelect({ label, value, onChange, options, placeholder }) {
    return (
        <label className="block">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                {label}
            </span>

            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="min-h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            >
                <option value="">{placeholder}</option>

                {options.map((item) => (
                    <option
                        key={item.value ?? item.id ?? item.username}
                        value={item.value ?? item.slug ?? item.username}
                    >
                        {item.label ?? item.name ?? item.username}
                    </option>
                ))}
            </select>
        </label>
    );
}

function SearchIcon({ className = "h-5 w-5" }) {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            className={className}
        >
            <circle
                cx="11"
                cy="11"
                r="7"
                stroke="currentColor"
                strokeWidth="1.8"
            />
            <path
                d="m16.2 16.2 4.3 4.3"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
            />
        </svg>
    );
}

function SearchResultCard({ item }) {
    const image = getImage(item);
    const title = item?.title || "Untitled resource";
    const author = item?.author_display_name || item?.author_username || "EnglishNote";
    const category = item?.category_name || item?.category?.name || "General";
    const publishedDate = formatDate(item?.published_at || item?.created_at);
    const destination = item?.url || (item?.slug ? `/content/${item.slug}` : "#");

    return (
        <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_18px_rgba(15,35,70,0.04)] transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_18px_40px_rgba(15,35,70,0.10)]">
            <Link
                to={destination}
                aria-label={`Read ${title}`}
                className="relative block aspect-[16/9] overflow-hidden bg-slate-100"
            >
                {image ? (
                    <img
                        src={image}
                        alt={item?.image_alt || title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-50 via-slate-50 to-indigo-100">
                        <span className="text-4xl font-black tracking-tight text-blue-200">
                            EN
                        </span>
                    </div>
                )}

                <span className="absolute left-4 top-4 rounded-full border border-white/70 bg-white/95 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.13em] text-blue-700 shadow-sm backdrop-blur">
                    {getContentType(item)}
                </span>
            </Link>

            <div className="flex flex-1 flex-col p-5 sm:p-6">
                <div className="mb-3 flex items-center gap-2 text-xs font-medium text-slate-500">
                    <span className="truncate">{category}</span>
                    {publishedDate && (
                        <>
                            <span className="h-1 w-1 shrink-0 rounded-full bg-slate-300" />
                            <time className="shrink-0">{publishedDate}</time>
                        </>
                    )}
                </div>

                <h2 className="text-lg font-bold leading-snug tracking-tight text-slate-900 transition group-hover:text-blue-700 sm:text-xl">
                    <Link to={destination}>{title}</Link>
                </h2>

                <p className="mt-3 flex-1 text-sm leading-7 text-slate-600">
                    {getExcerpt(item, 155)}
                </p>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <span className="min-w-0 truncate text-xs font-medium text-slate-500">
                        By <span className="font-semibold text-slate-700">{author}</span>
                    </span>

                    <Link
                        to={destination}
                        className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-blue-700 transition hover:gap-2.5"
                    >
                        Read article
                        <span aria-hidden="true">→</span>
                    </Link>
                </div>
            </div>
        </article>
    );
}

function EmptyState({ query, onClear }) {
    return (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                <SearchIcon className="h-6 w-6" />
            </div>

            <h2 className="mt-5 text-xl font-bold tracking-tight text-slate-900">
                No results found
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                {query
                    ? `We couldn't find anything matching “${query}”. Try another search term or adjust your filters.`
                    : "There are no resources matching the selected filters. Try adjusting your search."}
            </p>

            <button
                type="button"
                onClick={onClear}
                className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
                Clear filters
            </button>
        </div>
    );
}

export default function SearchResults() {
    const [searchParams, setSearchParams] = useSearchParams();

    const [results, setResults] = useState([]);
    const [filters, setFilters] = useState(INITIAL_FILTERS);
    const [pagination, setPagination] = useState(INITIAL_PAGINATION);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [filtersError, setFiltersError] = useState("");
    const [searchInput, setSearchInput] = useState(searchParams.get("q") || "");

    const query = searchParams.get("q") || "";
    const currentPage = Math.max(1, Number(searchParams.get("page")) || 1);
    const contentType = searchParams.get("type") || "";
    const category = searchParams.get("category") || "";
    const topic = searchParams.get("topic") || "";
    const author = searchParams.get("author") || "";
    const ordering = searchParams.get("ordering") || "newest";
    const dateFrom = searchParams.get("date_from") || "";
    const dateTo = searchParams.get("date_to") || "";

    useEffect(() => {
        setSearchInput(query);
    }, [query]);

    useEffect(() => {
        let active = true;

        discovery
            .getFilters()
            .then((data) => {
                if (!active) return;

                setFilters({
                    content_types: data?.content_types || [],
                    categories: data?.categories || [],
                    topics: data?.topics || [],
                    authors: data?.authors || [],
                });
            })
            .catch(() => {
                if (active) {
                    setFiltersError("Some search filters could not be loaded.");
                }
            });

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        let active = true;

        const loadResults = async () => {
            setLoading(true);
            setError("");

            try {
                const data = await discovery.unified({
                    q: query || undefined,
                    page: currentPage,
                    page_size: PAGE_SIZE,
                    type: contentType || undefined,
                    category: category || undefined,
                    topic: topic || undefined,
                    author: author || undefined,
                    ordering,
                    date_from: dateFrom || undefined,
                    date_to: dateTo || undefined,
                });

                if (!active) return;

                setResults(data?.results || []);
                setPagination({
                    count: data?.count || 0,
                    total_pages: data?.total_pages || 0,
                });
            } catch (err) {
                if (!active) return;

                const responseData = err?.response?.data || {};

                setError(
                    responseData.date_from?.[0] ||
                        responseData.date_to?.[0] ||
                        responseData.author?.[0] ||
                        responseData.detail ||
                        responseData.q?.[0] ||
                        "We couldn't load the search results. Please try again."
                );

                setResults([]);
                setPagination(INITIAL_PAGINATION);
            } finally {
                if (active) setLoading(false);
            }
        };

        loadResults();

        return () => {
            active = false;
        };
    }, [
        query,
        currentPage,
        contentType,
        category,
        topic,
        author,
        ordering,
        dateFrom,
        dateTo,
    ]);

    const updateFilter = (key, value) => {
        const next = new URLSearchParams(searchParams);

        if (value) {
            next.set(key, value);
        } else {
            next.delete(key);
        }

        next.delete("page");
        setSearchParams(next);
    };

    const submitSearch = (event) => {
        event.preventDefault();

        const next = new URLSearchParams(searchParams);
        const value = searchInput.trim();

        if (value) {
            next.set("q", value);
        } else {
            next.delete("q");
        }

        next.delete("page");
        setSearchParams(next);
    };

    const clearFilters = () => {
        const next = new URLSearchParams();

        if (query) next.set("q", query);

        setSearchParams(next);
    };

    const changePage = (page) => {
        if (page < 1 || page > pagination.total_pages) return;

        const next = new URLSearchParams(searchParams);
        next.set("page", String(page));
        setSearchParams(next);

        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const hasActiveFilters = Boolean(
        contentType || category || topic || author ||
        ordering !== "newest" || dateFrom || dateTo
    );

    return (
        <main className="min-h-screen bg-[#f7f9fc]">
            <section className="border-b border-slate-200 bg-white">
                <div className="mx-auto max-w-7xl px-5 py-10 sm:px-7 lg:py-14">
                    <div className="max-w-3xl">
                        <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
                            EnglishNote Discovery
                        </p>

                        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                            Find the knowledge you need.
                        </h1>

                        <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
                            Search educational articles, learning resources and updates from across EnglishNote.
                        </p>
                    </div>

                    <form
                        onSubmit={submitSearch}
                        className="mt-7 flex max-w-3xl flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_10px_30px_rgba(15,35,70,0.07)] sm:flex-row"
                    >
                        <div className="flex min-w-0 flex-1 items-center gap-3 px-3">
                            <SearchIcon className="h-5 w-5 shrink-0 text-slate-400" />
                            <input
                                type="search"
                                value={searchInput}
                                onChange={(event) => setSearchInput(event.target.value)}
                                placeholder="Search articles, topics, categories..."
                                aria-label="Search EnglishNote"
                                className="h-11 min-w-0 flex-1 border-0 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:ring-0"
                            />
                        </div>

                        <button
                            type="submit"
                            className="rounded-xl bg-blue-700 px-7 py-3 text-sm font-bold text-white transition hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-700/20"
                        >
                            Search
                        </button>
                    </form>
                </div>
            </section>

            <div className="mx-auto max-w-7xl px-5 py-8 sm:px-7 lg:py-10">
                <div className="grid gap-8 lg:grid-cols-[270px_minmax(0,1fr)]">
                    <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-6">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <p className="text-xs font-bold uppercase tracking-[0.15em] text-blue-700">
                                    Search tools
                                </p>
                                <h2 className="mt-1 text-lg font-bold text-slate-900">
                                    Refine results
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={clearFilters}
                                className="text-xs font-semibold text-slate-500 transition hover:text-blue-700"
                            >
                                Reset
                            </button>
                        </div>

                        <div className="mt-6 space-y-5">
                            <FilterSelect
                                label="Content type"
                                value={contentType}
                                onChange={(value) => updateFilter("type", value)}
                                options={filters.content_types}
                                placeholder="All content types"
                            />

                            <FilterSelect
                                label="Category"
                                value={category}
                                onChange={(value) => updateFilter("category", value)}
                                options={filters.categories}
                                placeholder="All categories"
                            />

                            <FilterSelect
                                label="Topic"
                                value={topic}
                                onChange={(value) => updateFilter("topic", value)}
                                options={filters.topics}
                                placeholder="All topics"
                            />

                            <FilterSelect
                                label="Author"
                                value={author}
                                onChange={(value) => updateFilter("author", value)}
                                options={filters.authors}
                                placeholder="All authors"
                            />

                            <FilterSelect
                                label="Sort by"
                                value={ordering}
                                onChange={(value) => updateFilter("ordering", value)}
                                options={[
                                    { value: "newest", label: "Newest first" },
                                    { value: "oldest", label: "Oldest first" },
                                    { value: "most_viewed", label: "Most viewed" },
                                    { value: "most_liked", label: "Most liked" },
                                    { value: "title", label: "Title A–Z" },
                                ]}
                                placeholder="Choose order"
                            />

                            <div className="grid grid-cols-2 gap-3">
                                <label className="block">
                                    <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                                        From
                                    </span>
                                    <input
                                        type="date"
                                        value={dateFrom}
                                        onChange={(event) => updateFilter("date_from", event.target.value)}
                                        className="min-h-12 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                                    />
                                </label>

                                <label className="block">
                                    <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                                        To
                                    </span>
                                    <input
                                        type="date"
                                        value={dateTo}
                                        onChange={(event) => updateFilter("date_to", event.target.value)}
                                        className="min-h-12 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                                    />
                                </label>
                            </div>
                        </div>

                        {filtersError && (
                            <p className="mt-4 text-xs leading-5 text-amber-700">
                                {filtersError}
                            </p>
                        )}

                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="mt-6 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                            >
                                Clear all filters
                            </button>
                        )}
                    </aside>

                    <section className="min-w-0">
                        <div className="mb-6 flex flex-col justify-between gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
                            <div>
                                <p className="text-xs font-bold uppercase tracking-[0.15em] text-slate-500">
                                    Search results
                                </p>
                                <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                                    {query ? `Results for “${query}”` : "Explore all resources"}
                                </h2>
                            </div>

                            {!loading && !error && (
                                <p className="text-sm text-slate-500">
                                    <span className="font-bold text-slate-900">
                                        {pagination.count.toLocaleString()}
                                    </span>{" "}
                                    {pagination.count === 1 ? "resource" : "resources"} found
                                </p>
                            )}
                        </div>

                        {loading && (
                            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                                {Array.from({ length: 6 }).map((_, index) => (
                                    <div
                                        key={index}
                                        className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                                    >
                                        <div className="aspect-[16/9] animate-pulse bg-slate-100" />
                                        <div className="space-y-3 p-5">
                                            <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
                                            <div className="h-5 w-4/5 animate-pulse rounded bg-slate-100" />
                                            <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
                                            <div className="h-3 w-5/6 animate-pulse rounded bg-slate-100" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {!loading && error && (
                            <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
                                <h2 className="font-bold text-red-800">
                                    We couldn't complete your search
                                </h2>
                                <p className="mt-2 text-sm leading-6 text-red-700">
                                    {error}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setSearchParams(new URLSearchParams(searchParams))}
                                    className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-800"
                                >
                                    Try again
                                </button>
                            </div>
                        )}

                        {!loading && !error && results.length === 0 && (
                            <EmptyState query={query} onClear={clearFilters} />
                        )}

                        {!loading && !error && results.length > 0 && (
                            <>
                                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                                    {results.map((item) => (
                                        <SearchResultCard
                                            key={item.id || item.slug}
                                            item={item}
                                        />
                                    ))}
                                </div>

                                {pagination.total_pages > 1 && (
                                    <nav
                                        aria-label="Search result pages"
                                        className="mt-10 flex flex-wrap items-center justify-center gap-3"
                                    >
                                        <button
                                            type="button"
                                            disabled={currentPage <= 1}
                                            onClick={() => changePage(currentPage - 1)}
                                            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            Previous
                                        </button>

                                        <span className="rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-600">
                                            Page {currentPage} of {pagination.total_pages}
                                        </span>

                                        <button
                                            type="button"
                                            disabled={currentPage >= pagination.total_pages}
                                            onClick={() => changePage(currentPage + 1)}
                                            className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            Next
                                        </button>
                                    </nav>
                                )}
                            </>
                        )}
                    </section>
                </div>
            </div>
        </main>
    );
}
