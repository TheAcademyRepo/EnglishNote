import { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import discovery from "../../services/discovery";


export default function TrendingContent() {

    const [items, setItems] = useState([]);

    const [period, setPeriod] = useState("7d");

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");


    useEffect(() => {

        let active = true;

        const loadTrending = async () => {

            setLoading(true);

            setError("");

            try {

                const data = await discovery.trending({
                    period,
                    page_size: 6,
                });

                if (active) {

                    setItems(data.results || []);

                }

            } catch (err) {

                if (active) {

                    setError(
                        err.response?.data?.detail ||
                        "Unable to load trending content."
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        loadTrending();

        return () => {
            active = false;
        };

    }, [period]);


    return (

        <section className="my-10">

            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">

                <div>

                    <h2 className="text-2xl font-bold">
                        Trending Now
                    </h2>

                    <p className="text-gray-500">
                        Popular educational content on EnglishNote.
                    </p>

                </div>


                <select
                    value={period}
                    onChange={(e) => setPeriod(e.target.value)}
                    className="rounded-lg border p-3"
                >

                    <option value="24h">
                        Last 24 hours
                    </option>

                    <option value="7d">
                        Last 7 days
                    </option>

                    <option value="30d">
                        Last 30 days
                    </option>

                </select>

            </div>


            {loading && (

                <p>Loading trending content...</p>

            )}


            {error && (

                <p className="text-red-600">
                    {error}
                </p>

            )}


            {!loading && !error && (

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

                    {items.map((item, index) => (

                        <article
                            key={item.id}
                            className="rounded-xl border bg-white p-5 shadow-sm"
                        >

                            <span className="text-sm font-bold text-blue-600">
                                #{index + 1} Trending
                            </span>

                            <h3 className="mt-3 text-lg font-bold">
                                {item.title}
                            </h3>

                            <p className="mt-2 line-clamp-3 text-gray-500">
                                {item.excerpt}
                            </p>

                            <div className="mt-4 text-sm text-gray-500">

                                <p>
                                    By {item.author_username}
                                </p>

                                <p>
                                    {item.views} views
                                </p>

                            </div>

                            <Link
                                to={`/content/${item.slug}`}
                                className="mt-4 inline-block font-semibold text-blue-600"
                            >
                                Read article →
                            </Link>

                        </article>

                    ))}

                </div>

            )}

            {!loading && !error && items.length === 0 && (

                <p className="rounded-lg border p-6 text-center text-gray-500">
                    No trending content is available for this period.
                </p>

            )}

        </section>

    );

}