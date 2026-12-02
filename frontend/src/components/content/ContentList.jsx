import { useEffect, useState } from "react";

import publishing from "../../services/publishing";

import ContentCard from "./ContentCard";

export default function ContentList() {

    const [items, setItems] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    useEffect(() => {

        let active = true;

        const loadContent = async () => {

            try {

                const data = await publishing.publicList({
                    page_size: 12
                });

                if (!active) return;

                setItems(
                    Array.isArray(data)
                        ? data
                        : data.results || []
                );

            } catch (err) {

                console.error(
                    "PUBLIC CONTENT ERROR:",
                    err
                );

                if (active) {
                    setError(
                        "Unable to load published content."
                    );
                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        loadContent();

        return () => {
            active = false;
        };

    }, []);

    if (loading) {
        return (
            <p className="text-center py-10">
                Loading published content...
            </p>
        );
    }

    if (error) {
        return (
            <p className="text-center text-red-600 py-10">
                {error}
            </p>
        );
    }

    return (

        <section>

            <div className="mb-6">

                <h2 className="text-2xl font-bold">
                    Latest Learning Resources
                </h2>

                <p className="text-gray-500 mt-2">
                    Explore recently published educational content.
                </p>

            </div>

            {items.length === 0 ? (

                <p className="text-gray-500 py-8">
                    No published content is available yet.
                </p>

            ) : (

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">

                    {items.map((item) => (

                        <ContentCard
                            key={item.id}
                            item={item}
                        />

                    ))}

                </div>

            )}

        </section>

    );

}