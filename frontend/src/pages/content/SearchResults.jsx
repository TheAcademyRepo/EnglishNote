import { useEffect, useState } from "react";

import {
    useSearchParams,
    Link,
} from "react-router-dom";

import discovery from "../../services/discovery";


export default function SearchResults() {

    const [searchParams, setSearchParams] = useSearchParams();

    const [results, setResults] = useState([]);

    const [filters, setFilters] = useState({
        content_types: [],
        categories: [],
        topics: [],
        authors: [],
    });

    const [pagination, setPagination] = useState({
        count: 0,
        total_pages: 0,
    });

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    // =============================================
    // URL PARAMETERS
    // =============================================

    const query = searchParams.get("q") || "";

    const currentPage = Math.max(
        1,
        Number(searchParams.get("page")) || 1
    );

    const contentType = searchParams.get("type") || "";

    const category = searchParams.get("category") || "";

    const topic = searchParams.get("topic") || "";

    const author = searchParams.get("author") || "";

    const ordering = searchParams.get("ordering") || "newest";

    const dateFrom = searchParams.get("date_from") || "";

    const dateTo = searchParams.get("date_to") || "";


    // =============================================
    // LOAD AVAILABLE FILTERS
    // =============================================

    useEffect(() => {

        let active = true;

        discovery.getFilters()

            .then((data) => {

                if (active) {

                    setFilters({
                        content_types: data.content_types || [],
                        categories: data.categories || [],
                        topics: data.topics || [],
                        authors: data.authors || [],
                    });

                }

            })

            .catch(() => {

                if (active) {

                    setError(
                        "Unable to load search filters."
                    );

                }

            });

        return () => {

            active = false;

        };

    }, []);


    // =============================================
    // SEARCH CONTENT
    // =============================================

    useEffect(() => {

        let active = true;

        const loadResults = async () => {

            setLoading(true);

            setError("");

            try {

                const data = await discovery.unified({

                    q: query || undefined,

                    page: currentPage,

                    page_size: 12,

                    type: contentType || undefined,

                    category: category || undefined,

                    topic: topic || undefined,

                    author: author || undefined,

                    ordering,

                    date_from: dateFrom || undefined,

                    date_to: dateTo || undefined,

                });

                if (!active) return;

                setResults(data.results || []);

                setPagination({

                    count: data.count || 0,

                    total_pages: data.total_pages || 0,

                });

            } catch (err) {

                if (!active) return;

                const responseData = err.response?.data || {};

                setError(

                    responseData.date_from?.[0] ||

                    responseData.date_to?.[0] ||

                    responseData.author?.[0] ||

                    responseData.detail ||

                    responseData.q?.[0] ||

                    "Unable to search content."

                );

                setResults([]);

                setPagination({
                    count: 0,
                    total_pages: 0,
                });

            } finally {

                if (active) {

                    setLoading(false);

                }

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


    // =============================================
    // UPDATE URL FILTERS
    // =============================================

    const updateFilter = (key, value) => {

        const next = new URLSearchParams(searchParams);

        if (value) {

            next.set(key, value);

        } else {

            next.delete(key);

        }

        // Reset pagination after changing filters.

        next.delete("page");

        setSearchParams(next);

    };


    // =============================================
    // PAGINATION
    // =============================================

    const changePage = (page) => {

        if (
            page < 1 ||
            page > pagination.total_pages
        ) {
            return;
        }

        const next = new URLSearchParams(searchParams);

        next.set("page", String(page));

        setSearchParams(next);

        window.scrollTo({

            top: 0,

            behavior: "smooth",

        });

    };


    // =============================================
    // CLEAR FILTERS
    // =============================================

    const clearFilters = () => {

        const next = new URLSearchParams();

        if (query) {

            next.set("q", query);

        }

        setSearchParams(next);

    };


    // =============================================
    // RENDER
    // =============================================

    return (

        <main className="mx-auto max-w-7xl px-5 py-10">

            {/* HEADER */}

            <header className="mb-8">

                <h1 className="text-3xl font-extrabold tracking-tight text-[#102b50]">
                    Search Results
                </h1>

                <p className="mt-2 text-slate-500">
                    Discover educational articles, posts and resources.
                </p>

                <p className="mt-3">

                    Searching for:{" "}

                    <strong>
                        {query || "All content"}
                    </strong>

                </p>

            </header>


            {/* =====================================
                FILTERS
            ===================================== */}

            <section className="mb-8 rounded-[28px] bg-white p-6 shadow-[0_12px_38px_rgba(15,45,90,0.07)] sm:p-7">

                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                    <h2 className="text-xl font-extrabold tracking-tight text-[#102b50]">
                        Refine Search
                    </h2>

                    <button
                        type="button"
                        onClick={clearFilters}
                        className="rounded-full bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-100"
                    >
                        Clear filters
                    </button>

                </div>


                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">


                    {/* CONTENT TYPE */}

                    <select
                        value={contentType}
                        onChange={(e) =>
                            updateFilter("type", e.target.value)
                        }
                        className="min-h-12 w-full rounded-xl border-0 bg-[#f3f6fb] px-4 py-3 text-sm text-slate-700 outline-none ring-1 ring-transparent transition focus:bg-white focus:ring-2 focus:ring-[#3b82f6]"
                    >

                        <option value="">
                            All content types
                        </option>

                        {filters.content_types.map((item) => (

                            <option
                                key={item.value}
                                value={item.value}
                            >
                                {item.label}
                            </option>

                        ))}

                    </select>


                    {/* CATEGORY */}

                    <select
                        value={category}
                        onChange={(e) =>
                            updateFilter("category", e.target.value)
                        }
                        className="min-h-12 w-full rounded-xl border-0 bg-[#f3f6fb] px-4 py-3 text-sm text-slate-700 outline-none ring-1 ring-transparent transition focus:bg-white focus:ring-2 focus:ring-[#3b82f6]"
                    >

                        <option value="">
                            All categories
                        </option>

                        {filters.categories.map((item) => (

                            <option
                                key={item.id}
                                value={item.slug}
                            >
                                {item.name}
                            </option>

                        ))}

                    </select>


                    {/* TOPIC */}

                    <select
                        value={topic}
                        onChange={(e) =>
                            updateFilter("topic", e.target.value)
                        }
                        className="min-h-12 w-full rounded-xl border-0 bg-[#f3f6fb] px-4 py-3 text-sm text-slate-700 outline-none ring-1 ring-transparent transition focus:bg-white focus:ring-2 focus:ring-[#3b82f6]"
                    >

                        <option value="">
                            All topics
                        </option>

                        {filters.topics.map((item) => (

                            <option
                                key={item.id}
                                value={item.slug}
                            >
                                {item.name}
                            </option>

                        ))}

                    </select>


                    {/* AUTHOR */}

                    <select
                        value={author}
                        onChange={(e) =>
                            updateFilter("author", e.target.value)
                        }
                        className="min-h-12 w-full rounded-xl border-0 bg-[#f3f6fb] px-4 py-3 text-sm text-slate-700 outline-none ring-1 ring-transparent transition focus:bg-white focus:ring-2 focus:ring-[#3b82f6]"
                    >

                        <option value="">
                            All authors
                        </option>

                        {filters.authors.map((item) => (

                            <option
                                key={item.id}
                                value={item.username}
                            >
                                {item.username}
                            </option>

                        ))}

                    </select>


                    {/* ORDERING */}

                    <select
                        value={ordering}
                        onChange={(e) =>
                            updateFilter("ordering", e.target.value)
                        }
                        className="min-h-12 w-full rounded-xl border-0 bg-[#f3f6fb] px-4 py-3 text-sm text-slate-700 outline-none ring-1 ring-transparent transition focus:bg-white focus:ring-2 focus:ring-[#3b82f6]"
                    >

                        <option value="newest">
                            Newest
                        </option>

                        <option value="oldest">
                            Oldest
                        </option>

                        <option value="most_viewed">
                            Most Viewed
                        </option>

                        <option value="most_liked">
                            Most Liked
                        </option>

                        <option value="title">
                            Title A-Z
                        </option>

                    </select>


                    {/* START DATE */}

                    <div>

                        <label className="mb-1 block text-sm text-gray-600">
                            Published From
                        </label>

                        <input
                            type="date"
                            value={dateFrom}
                            onChange={(e) =>
                                updateFilter("date_from", e.target.value)
                            }
                            className="w-full rounded-lg border p-3"
                        />

                    </div>


                    {/* END DATE */}

                    <div>

                        <label className="mb-1 block text-sm text-gray-600">
                            Published To
                        </label>

                        <input
                            type="date"
                            value={dateTo}
                            onChange={(e) =>
                                updateFilter("date_to", e.target.value)
                            }
                            className="w-full rounded-lg border p-3"
                        />

                    </div>

                </div>

            </section>


            {/* =====================================
                LOADING
            ===================================== */}

            {loading && (

                <div className="py-16 text-center text-gray-500">

                    Searching content...

                </div>

            )}


            {/* =====================================
                ERROR
            ===================================== */}

            {!loading && error && (

                <div className="rounded-lg bg-red-100 p-4 text-red-700">

                    {error}

                </div>

            )}


            {/* =====================================
                RESULTS
            ===================================== */}

            {!loading && !error && (

                <>

                    <p className="mb-5 text-sm text-gray-500">

                        {pagination.count} result(s) found

                    </p>


                    {results.length === 0 ? (

                        <div className="rounded-xl border p-12 text-center">

                            <h2 className="text-xl font-extrabold tracking-tight text-[#102b50]">
                                No results found
                            </h2>

                            <p className="mt-2 text-slate-500">
                                Try different search terms or remove some filters.
                            </p>

                        </div>

                    ) : (

                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">

                            {results.map((item) => (

                                <article
                                    key={item.id}
                                    className="overflow-hidden rounded-xl border bg-white shadow-sm"
                                >

                                    {/* IMAGE */}

                                    {item.image && (

                                        <img
                                            src={item.image}
                                            alt={item.title}
                                            loading="lazy"
                                            className="h-48 w-full object-cover"
                                        />

                                    )}


                                    <div className="p-5">

                                        {/* CONTENT TYPE */}

                                        <span className="text-xs uppercase text-blue-600">
                                            {item.content_type}
                                        </span>


                                        {/* TITLE */}

                                        <h2 className="mt-2 text-xl font-bold">
                                            {item.title}
                                        </h2>


                                        {/* EXCERPT */}

                                        <p className="mt-2 line-clamp-3 text-gray-500">
                                            {item.excerpt || "Explore this educational resource."}
                                        </p>


                                        {/* METADATA */}

                                        <div className="mt-4 space-y-1 text-sm text-gray-400">

                                            <p>
                                                By {item.author_username || "EnglishNote"}
                                            </p>

                                            <p>
                                                {item.category_name || "Uncategorized"}
                                            </p>

                                            <p>

                                                {item.published_at

                                                    ? new Date(
                                                        item.published_at
                                                    ).toLocaleDateString()

                                                    : ""

                                                }

                                            </p>

                                            <p>
                                                {item.views ?? 0} views
                                            </p>

                                        </div>


                                        {/* CONTENT LINK */}

                                        <Link
                                            to={item.url || `/content/${item.slug}`}
                                            className="mt-5 inline-block font-semibold text-blue-600"
                                        >
                                            Read more →
                                        </Link>

                                    </div>

                                </article>

                            ))}

                        </div>

                    )}


                    {/* =====================================
                        PAGINATION
                    ===================================== */}

                    {pagination.total_pages > 1 && (

                        <div className="mt-10 flex flex-wrap items-center justify-center gap-5">

                            <button
                                type="button"
                                disabled={currentPage <= 1}
                                onClick={() =>
                                    changePage(currentPage - 1)
                                }
                                className="rounded-lg bg-gray-200 px-5 py-2 disabled:opacity-40"
                            >
                                Previous
                            </button>


                            <span className="text-sm font-medium">

                                Page {currentPage} of {pagination.total_pages}

                            </span>


                            <button
                                type="button"
                                disabled={
                                    currentPage >= pagination.total_pages
                                }
                                onClick={() =>
                                    changePage(currentPage + 1)
                                }
                                className="rounded-lg bg-blue-600 px-5 py-2 text-white disabled:opacity-40"
                            >
                                Next
                            </button>

                        </div>

                    )}

                </>

            )}

        </main>

    );

}