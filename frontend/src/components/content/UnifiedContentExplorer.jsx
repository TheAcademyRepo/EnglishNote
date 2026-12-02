import { useEffect, useState } from "react";

import discovery from "../../services/discovery";

import UnifiedContentCard from "./UnifiedContentCard";


export default function UnifiedContentExplorer() {

    const [items, setItems] = useState([]);

    const [query, setQuery] = useState("");

    const [type, setType] = useState("");

    const [ordering, setOrdering] = useState("newest");

    const [page, setPage] = useState(1);

    const [pagination, setPagination] = useState({
        count: 0,
        total_pages: 0,
    });

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");


    const loadContent = async () => {

        try {

            setLoading(true);

            setError("");

            const data = await discovery.unified({

                q: query || undefined,

                type: type || undefined,

                ordering,

                page,

                page_size: 12,

            });

            setItems(data.results || []);

            setPagination({

                count: data.count || 0,

                total_pages: data.total_pages || 0,

            });

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to load content."
            );

        } finally {

            setLoading(false);

        }

    };


    useEffect(() => {

        loadContent();

    }, [query, type, ordering, page]);


    const handleSearch = (event) => {

        setQuery(event.target.value);

        setPage(1);

    };


    const handleType = (event) => {

        setType(event.target.value);

        setPage(1);

    };


    const handleOrdering = (event) => {

        setOrdering(event.target.value);

        setPage(1);

    };


    return (

        <section className="space-y-6">

            <div>

                <h2 className="text-2xl font-bold">
                    Explore All Content
                </h2>

                <p className="text-gray-500">
                    Search across classic and newly published EnglishNote content.
                </p>

            </div>


            {/* SEARCH */}

            <div className="grid gap-3 md:grid-cols-3">

                <input
                    type="search"
                    value={query}
                    onChange={handleSearch}
                    placeholder="Search articles, posts and notes..."
                    className="rounded-lg border p-3 md:col-span-2"
                />


                <select
                    value={type}
                    onChange={handleType}
                    className="rounded-lg border p-3"
                >

                    <option value="">
                        All content
                    </option>

                    <option value="blog">
                        Blogs
                    </option>

                    <option value="post">
                        New Posts
                    </option>

                    <option value="daily">
                        New Daily Posts
                    </option>

                    <option value="legacy_post">
                        Classic Posts
                    </option>

                    <option value="legacy_note">
                        Learning Notes
                    </option>

                    <option value="legacy_daily">
                        Classic Daily Posts
                    </option>

                </select>


                <select
                    value={ordering}
                    onChange={handleOrdering}
                    className="rounded-lg border p-3"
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

            </div>


            <p className="text-sm text-gray-500">
                {pagination.count} content item(s) found.
            </p>


            {loading && (

                <p>Loading content...</p>

            )}


            {error && (

                <div className="rounded bg-red-100 p-4 text-red-700">
                    {error}
                </div>

            )}


            {!loading && !error && (

                <>

                    {items.length === 0 ? (

                        <div className="rounded-lg border p-10 text-center">

                            <h3 className="text-xl font-semibold">
                                No content found
                            </h3>

                            <p className="mt-2 text-gray-500">
                                Try a different search term.
                            </p>

                        </div>

                    ) : (

                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">

                            {items.map((item) => (

                                <UnifiedContentCard
                                    key={item.id}
                                    item={item}
                                />

                            ))}

                        </div>

                    )}


                    {/* PAGINATION */}

                    {pagination.total_pages > 1 && (

                        <div className="flex items-center justify-center gap-5">

                            <button
                                disabled={page <= 1}
                                onClick={() => setPage(page - 1)}
                                className="rounded bg-gray-200 px-5 py-2 disabled:opacity-40"
                            >
                                Previous
                            </button>

                            <span>
                                Page {page} of {pagination.total_pages}
                            </span>

                            <button
                                disabled={page >= pagination.total_pages}
                                onClick={() => setPage(page + 1)}
                                className="rounded bg-blue-600 px-5 py-2 text-white disabled:opacity-40"
                            >
                                Next
                            </button>

                        </div>

                    )}

                </>

            )}

        </section>

    );

}