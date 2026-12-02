import { Link } from "react-router-dom";

export default function ContentCard({ item }) {

    return (

        <article className="bg-white border rounded-xl overflow-hidden shadow-sm hover:shadow-md transition">

            {item.image && (

                <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-48 object-cover"
                />

            )}

            <div className="p-5">

                <span className="text-xs uppercase tracking-wide text-blue-600 font-semibold">

                    {item.content_type || "Article"}

                </span>

                <h2 className="text-xl font-bold mt-2 mb-3">

                    {item.title}

                </h2>

                <p className="text-gray-600 line-clamp-3">

                    {item.excerpt || ""}

                </p>

                <div className="flex justify-between text-sm text-gray-500 mt-5">

                    <span>
                        {item.author_username || "Author"}
                    </span>

                    <span>
                        {item.views || 0} views
                    </span>

                </div>

                <Link
                    to={`/content/${item.slug}`}
                    className="inline-block mt-5 text-blue-600 font-semibold"
                >

                    Read more →

                </Link>

            </div>

        </article>

    );

}