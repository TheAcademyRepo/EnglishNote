import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { BookOpen, ChevronRight } from "lucide-react";

import content from "../../services/content";

export default function Topics() {
    const { subjectSlug } = useParams();

    const [subject, setSubject] = useState(null);
    const [topics, setTopics] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchTopics = async () => {
            try {
                setLoading(true);
                setError("");

                const subjectData =
                    await content.getSubjects();

                const subjects = Array.isArray(subjectData)
                    ? subjectData
                    : subjectData.results || [];

                const selectedSubject = subjects.find(
                    (item) => item.slug === subjectSlug
                );

                if (!selectedSubject) {
                    setError("Subject not found.");
                    return;
                }

                setSubject(selectedSubject);

                const topicData =
                    await content.getTopics(selectedSubject.id);

                setTopics(
                    Array.isArray(topicData)
                        ? topicData
                        : topicData.results || []
                );

            } catch (err) {
                console.error("TOPIC ERROR:", err);

                setError("Unable to load topics.");

            } finally {
                setLoading(false);
            }
        };

        fetchTopics();

    }, [subjectSlug]);

    if (loading) {
        return (
            <div className="p-6 text-center">
                Loading topics...
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-6 text-center text-red-600">
                {error}
            </div>
        );
    }

    return (
        <main className="max-w-7xl mx-auto px-5 py-10">

            <div className="mb-8">

                <Link
                    to="/notes"
                    className="text-blue-700 text-sm"
                >
                    All Subjects
                </Link>

                <h1 className="text-3xl font-bold mt-3">
                    {subject?.title}
                </h1>

                <p className="text-gray-500 mt-2">
                    Select a topic to explore its notes.
                </p>

            </div>

            {topics.length === 0 ? (
                <p className="text-gray-500">
                    No topics are available for this subject.
                </p>
            ) : (

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">

                    {topics.map((topic) => (

                        <Link
                            key={topic.id}
                            to={`/notes/${subjectSlug}/${topic.slug}`}
                            className="border rounded-xl p-6 shadow-sm hover:shadow-md transition"
                        >

                            <div className="flex justify-between items-center">

                                <div className="flex items-center gap-3">

                                    <div className="bg-blue-100 p-3 rounded-lg">
                                        <BookOpen
                                            className="text-blue-700"
                                        />
                                    </div>

                                    <h2 className="font-bold text-lg">
                                        {topic.name}
                                    </h2>

                                </div>

                                <ChevronRight />

                            </div>

                        </Link>

                    ))}

                </div>

            )}

        </main>
    );
}