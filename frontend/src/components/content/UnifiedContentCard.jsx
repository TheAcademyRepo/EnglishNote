import { Link } from "react-router-dom";

export default function UnifiedContentCard({ item }) {

    return (

        <article className="overflow-hidden rounded-xl border bg-white shadow-sm">

            {item.image && (

                <img
                    src={item.image}
                    alt={item.title}
                    className="h-48 w-full object-cover"
                />

            )}

            <div className="p-5">

                <div className="flex flex-wrap items-center gap-2">

                    <span className="rounded bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">

                        {item.content_type.replaceAll("_", " ")}

                    </span>

                    <span className="rounded bg-gray-100 px-3 py-1 text-xs text-gray-600">

                        {item.source === "legacy"
                            ? "Classic Content"
                            : "New Content"}

                    </span>

                </div>


                <h2 className="mt-3 text-xl font-bold">
                    {item.title}
                </h2>


                {item.excerpt && (

                    <p className="mt-2 line-clamp-3 text-gray-500">
                        {item.excerpt}
                    </p>

                )}


                <div className="mt-4 space-y-1 text-sm text-gray-500">

                    <p>
                        By {item.author_username || "EnglishNote"}
                    </p>

                    {item.category_name && (

                        <p>
                            Category: {item.category_name}
                        </p>

                    )}

                    {item.topic_name && (

                        <p>
                            Topic: {item.topic_name}
                        </p>

                    )}

                    <p>
                        {item.views} views
                    </p>

                    <p>
                        {item.likes} likes
                    </p>

                </div>


                <Link
                    to={item.url}
                    className="mt-5 inline-block font-semibold text-blue-600 hover:text-blue-800"
                >
                    Read more →
                </Link>

            </div>

        </article>

    );

}