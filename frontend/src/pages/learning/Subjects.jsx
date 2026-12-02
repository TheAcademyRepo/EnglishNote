import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, GraduationCap } from "lucide-react";

import content from "../../services/content";

export default function Subjects() {
    const [subjects, setSubjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchSubjects = async () => {
            try {
                const data = await content.getSubjects();

                setSubjects(
                    Array.isArray(data)
                        ? data
                        : data.results || []
                );

            } catch (err) {
                console.error("SUBJECT ERROR:", err);

                setError("Unable to load subjects.");
            } finally {
                setLoading(false);
            }
        };

        fetchSubjects();
    }, []);

    if (loading) {
        return (
            <div className="p-6 text-center">
                Loading subjects...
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
                <div className="flex items-center gap-3 mb-3">
                    <GraduationCap size={35} />

                    <h1 className="text-3xl font-bold">
                        Learning Subjects
                    </h1>
                </div>

                <p className="text-gray-500">
                    Choose a subject to explore its topics
                    and learning materials.
                </p>
            </div>

            {subjects.length === 0 ? (
                <p className="text-gray-500">
                    No subjects are available yet.
                </p>
            ) : (

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">

                    {subjects.map((subject) => (

                        <Link
                            key={subject.id}
                            to={`/notes/${subject.slug}`}
                            className="border rounded-xl p-6 shadow-sm hover:shadow-md transition"
                        >

                            <div className="bg-blue-100 text-blue-800 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                                <BookOpen size={25} />
                            </div>

                            <h2 className="text-xl font-bold">
                                {subject.title}
                            </h2>

                            <p className="text-sm text-gray-500 mt-2">
                                Explore learning topics
                            </p>

                        </Link>

                    ))}

                </div>

            )}

        </main>
    );
}