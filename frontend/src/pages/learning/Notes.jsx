import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { BookOpen, FileText } from "lucide-react";

import content from "../../services/content";

export default function Notes() {
    const { subjectSlug, topicSlug } = useParams();

    const [subject, setSubject] = useState(null);
    const [topic, setTopic] = useState(null);
    const [notes, setNotes] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchNotes = async () => {
            try {
                setLoading(true);
                setError("");

                const [subjectData, allNotes] =
                    await Promise.all([
                        content.getSubjects(),
                        content.getNotes()
                    ]);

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

                const topics = Array.isArray(topicData)
                    ? topicData
                    : topicData.results || [];

                const selectedTopic = topics.find(
                    (item) => item.slug === topicSlug
                );

                if (!selectedTopic) {
                    setError("Topic not found.");
                    return;
                }

                setTopic(selectedTopic);

                const noteList = Array.isArray(allNotes)
                    ? allNotes
                    : allNotes.results || [];

                const filteredNotes = noteList.filter((note) => {
                    const noteTopic =
                        typeof note.topic === "object"
                            ? note.topic?.id
                            : note.topic;

                    return Number(noteTopic) ===
                        Number(selectedTopic.id);
                });

                setNotes(filteredNotes);

            } catch (err) {
                console.error("NOTES ERROR:", err);

                setError("Unable to load notes.");

            } finally {
                setLoading(false);
            }
        };

        fetchNotes();

    }, [subjectSlug, topicSlug]);

    if (loading) {
        return (
            <div className="p-6 text-center">
                Loading notes...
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

                <div className="text-sm text-gray-500 mb-3">
                    <Link
                        to="/notes"
                        className="hover:text-blue-700"
                    >
                        Subjects
                    </Link>

                    {" / "}

                    <Link
                        to={`/notes/${subjectSlug}`}
                        className="hover:text-blue-700"
                    >
                        {subject?.title}
                    </Link>
                </div>

                <h1 className="text-3xl font-bold">
                    {topic?.name}
                </h1>

                <p className="text-gray-500 mt-2">
                    Learning materials for this topic.
                </p>

            </div>

            {notes.length === 0 ? (

                <div className="border rounded-xl p-8 text-center">

                    <BookOpen
                        size={40}
                        className="mx-auto mb-3 text-gray-400"
                    />

                    <p className="font-semibold">
                        No notes available yet.
                    </p>

                </div>

            ) : (

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">

                    {notes.map((note) => (

                        <Link
                            key={note.id}
                            to={`/notes/${subjectSlug}/${topicSlug}/${note.slug}`}
                            className="border rounded-xl overflow-hidden shadow-sm hover:shadow-md transition"
                        >

                            {note.image && (
                                <img
                                    src={note.image}
                                    alt={note.title}
                                    className="w-full h-48 object-cover"
                                />
                            )}

                            <div className="p-5">

                                <div className="flex items-center gap-2 text-blue-700 mb-3">
                                    <FileText size={18} />

                                    <span className="text-sm">
                                        Learning Note
                                    </span>
                                </div>

                                <h2 className="font-bold text-xl">
                                    {note.title}
                                </h2>

                                <p className="text-sm text-gray-500 mt-3">
                                    Read learning material
                                </p>

                            </div>

                        </Link>

                    ))}

                </div>

            )}

        </main>
    );
}