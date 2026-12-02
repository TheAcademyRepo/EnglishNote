import { useEffect, useState } from "react";

import { Link, useParams } from "react-router-dom";

import DOMPurify from "dompurify";

import {
    CheckCircle2,
    Clock,
    BookOpen,
} from "lucide-react";

import content from "../../services/content";

import learning from "../../services/learning";


export default function NoteDetails() {

    const {
        subjectSlug,
        topicSlug,
        noteSlug,
    } = useParams();


    const [note, setNote] = useState(null);

    const [progress, setProgress] = useState({
        progress_percent: 0,
        last_position: 0,
        completed: false,
    });

    const [loading, setLoading] = useState(true);

    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");

    const [message, setMessage] = useState("");


    useEffect(() => {

        let active = true;

        const fetchNote = async () => {

            try {

                setLoading(true);

                setError("");

                const data = await content.getNotes();

                const notes = Array.isArray(data)
                    ? data
                    : data.results || [];

                const selectedNote = notes.find(
                    (item) => item.slug === noteSlug
                );

                if (!selectedNote) {

                    setError("Learning note not found.");

                    return;

                }

                if (!active) return;

                setNote(selectedNote);


                // Track reading history for authenticated students.
                if (localStorage.getItem("access_token")) {

                    const [historyResult, progressResult] =
                        await Promise.allSettled([

                            learning.openLesson(noteSlug),

                            learning.getLessonProgress(noteSlug),

                        ]);

                    if (
                        active &&
                        progressResult.status === "fulfilled"
                    ) {

                        setProgress(
                            progressResult.value
                        );

                    }

                    if (
                        historyResult.status === "rejected"
                    ) {

                        console.error(
                            "Unable to record reading history:",
                            historyResult.reason
                        );

                    }

                }

            } catch (err) {

                console.error(
                    "NOTE DETAILS ERROR:",
                    err
                );

                setError(
                    "Unable to load this learning note."
                );

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        fetchNote();

        return () => {
            active = false;
        };

    }, [noteSlug]);


    const markCompleted = async () => {

        setSaving(true);

        setError("");

        setMessage("");

        try {

            const result =
                await learning.updateLessonProgress(
                    noteSlug,
                    {
                        progress_percent: 100,
                        completed: true,
                    }
                );

            setProgress(result);

            setMessage(
                "Congratulations! You completed this lesson."
            );

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to update your learning progress."
            );

        } finally {

            setSaving(false);

        }

    };


    if (loading) {

        return (
            <div className="p-6 text-center">
                Loading learning material...
            </div>
        );

    }


    if (error && !note) {

        return (
            <div className="p-6 text-center text-red-600">
                {error}
            </div>
        );

    }


    if (!note) {

        return (
            <div className="p-6 text-center">
                Learning material not found.
            </div>
        );

    }


    return (

        <main className="mx-auto max-w-4xl px-5 py-10">

            <div className="mb-6 text-sm text-gray-500">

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
                    {subjectSlug}
                </Link>

                {" / "}

                <Link
                    to={`/notes/${subjectSlug}/${topicSlug}`}
                    className="hover:text-blue-700"
                >
                    {topicSlug}
                </Link>

            </div>


            <article>

                <div className="mb-6">

                    <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">

                        <BookOpen size={14} />

                        Learning Lesson

                    </span>


                    <h1 className="mt-4 text-3xl font-bold md:text-4xl">
                        {note.title}
                    </h1>

                </div>


                {note.image && (

                    <img
                        src={note.image}
                        alt={note.title}
                        className="mb-8 max-h-[450px] w-full rounded-xl object-cover"
                    />

                )}


                <div className="mb-8 flex flex-wrap gap-5 text-sm text-gray-500">

                    <span>
                        Views: {note.views ?? 0}
                    </span>

                    <span>
                        Likes: {note.likes ?? 0}
                    </span>

                    <span className="inline-flex items-center gap-2">

                        <Clock size={15} />

                        Lesson progress: {progress.progress_percent}%

                    </span>

                </div>


                {localStorage.getItem("access_token") && (

                    <section className="mb-8 rounded-2xl border bg-white p-5">

                        <div className="flex items-center justify-between gap-3">

                            <div>

                                <h3 className="font-bold">
                                    Your Lesson Progress
                                </h3>

                                <p className="mt-1 text-sm text-slate-500">
                                    Mark this lesson as completed when you finish studying it.
                                </p>

                            </div>

                            {progress.completed && (

                                <CheckCircle2
                                    size={25}
                                    className="text-green-600"
                                />

                            )}

                        </div>


                        <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100">

                            <div
                                className="h-full rounded-full bg-indigo-600"
                                style={{
                                    width: `${progress.progress_percent}%`,
                                }}
                            />

                        </div>


                        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">

                            <span>
                                {progress.progress_percent}% completed
                            </span>

                            <span>
                                {progress.completed
                                    ? "Completed"
                                    : "In progress"}
                            </span>

                        </div>


                        {!progress.completed && (

                            <button
                                type="button"
                                onClick={markCompleted}
                                disabled={saving}
                                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                            >

                                <CheckCircle2 size={17} />

                                {saving
                                    ? "Saving..."
                                    : "Mark Lesson as Completed"}

                            </button>

                        )}

                        {message && (

                            <p className="mt-4 text-sm text-green-700">
                                {message}
                            </p>

                        )}

                        {error && (

                            <p className="mt-4 text-sm text-red-600">
                                {error}
                            </p>

                        )}

                    </section>

                )}


                <div
                    className="prose prose-lg max-w-none"
                    dangerouslySetInnerHTML={{
                        __html: DOMPurify.sanitize(
                            note.content || ""
                        ),
                    }}
                />

            </article>

        </main>

    );

}