import { useEffect, useState } from "react";

import { Link, useParams } from "react-router-dom";

import DOMPurify from "dompurify";

import {
    ArrowLeft,
    BookOpen,
    CalendarDays,
    CheckCircle2,
    Clock,
    Eye,
    FileText,
    GraduationCap,
} from "lucide-react";

import content from "../../services/content";
import publishing from "../../services/publishing";
import learning from "../../services/learning";

const API_ORIGIN = (
    import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api"
)
    .replace(/\/api\/?$/, "")
    .replace(/\/+$/, "");

const asList = (data) =>
    Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
            ? data.results
            : [];

const getImage = (item) => {
    const image =
        item?.image_url ||
        item?.image ||
        item?.featured_image ||
        item?.thumbnail;

    if (!image || typeof image !== "string") {
        return "";
    }

    if (/^(https?:|data:|blob:)/i.test(image)) {
        return image;
    }

    return `${API_ORIGIN}${image.startsWith("/") ? "" : "/"}${image}`;
};

const formatDate = (value) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
    });
};

const displaySlug = (value = "") =>
    value
        .replace(/-/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function NoteDetails() {
    const {
        subjectSlug,
        topicSlug,
        noteSlug,
    } = useParams();

    const [note, setNote] = useState(null);
    const [isPublishingNote, setIsPublishingNote] = useState(false);

    const [progress, setProgress] = useState({
        progress_percent: 0,
        last_position: 0,
        completed: false,
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [imageError, setImageError] = useState(false);

    const authenticated = Boolean(
        localStorage.getItem("access_token")
    );

    useEffect(() => {
        let active = true;

        const fetchNote = async () => {
            try {
                setLoading(true);
                setError("");
                setImageError(false);

                let selectedNote = null;
                let publishingNote = false;

                // Try the new publishing system first, then preserve legacy notes.
                try {
                    const publishedItem = await publishing.publicDetail(noteSlug);
                    if (publishedItem?.content_type === "note") {
                        selectedNote = {
                            ...publishedItem,
                            content: publishedItem.body || publishedItem.content || "",
                            source: "publishing",
                        };
                        publishingNote = true;
                    }
                } catch {
                    // The legacy note may only exist in the old Note endpoint.
                }

                if (!selectedNote) {
                    const legacyData = await content.getNotes();
                    selectedNote = asList(legacyData).find((item) => item.slug === noteSlug);
                }

                if (!selectedNote) throw new Error("Learning note not found.");
                if (!active) return;

                setNote(selectedNote);
                setIsPublishingNote(publishingNote);

                if (publishingNote) {
                    try {
                        await publishing.recordView(selectedNote.id);
                    } catch (viewError) {
                        console.error("Unable to record note view:", viewError);
                    }
                } else if (localStorage.getItem("access_token")) {
                    const [historyResult, progressResult] = await Promise.allSettled([
                        learning.openLesson(noteSlug),
                        learning.getLessonProgress(noteSlug),
                    ]);

                    if (active && progressResult.status === "fulfilled") {
                        setProgress(progressResult.value);
                    }
                    if (historyResult.status === "rejected") {
                        console.error("Unable to record reading history:", historyResult.reason);
                    }
                }
            } catch (err) {
                console.error("NOTE DETAILS ERROR:", err);
                if (active) {
                    setError(
                        err.message === "Learning note not found."
                            ? err.message
                            : "Unable to load this learning material."
                    );
                }
            } finally {
                if (active) setLoading(false);
            }
        };

        fetchNote();
        return () => { active = false; };
    }, [noteSlug]);

    const markCompleted = async () => {
        if (isPublishingNote) return;
        setSaving(true);
        setError("");
        setMessage("");

        try {
            const result = await learning.updateLessonProgress(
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
            <main className="min-h-screen bg-[#f5f7fc] px-5 py-12">
                <div className="mx-auto max-w-4xl">
                    <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />

                    <div className="mt-8 h-64 animate-pulse rounded-3xl bg-white" />

                    <div className="mt-6 h-96 animate-pulse rounded-3xl bg-white" />
                </div>
            </main>
        );
    }

    if (error && !note) {
        return (
            <main className="min-h-screen bg-[#f5f7fc] px-5 py-12">
                <div className="mx-auto max-w-2xl rounded-2xl bg-white p-10 text-center shadow-sm">

                    <FileText
                        size={45}
                        className="mx-auto mb-4 text-red-400"
                    />

                    <h2 className="text-xl font-bold text-slate-800">
                        Learning material unavailable
                    </h2>

                    <p className="mt-2 text-sm text-slate-500">
                        {error}
                    </p>

                    <Link
                        to={`/notes/${subjectSlug}/${topicSlug}`}
                        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white"
                    >
                        <ArrowLeft size={16} />
                        Back to Notes
                    </Link>

                </div>
            </main>
        );
    }

    if (!note) return null;

    const image = getImage(note);

    const cleanContent = DOMPurify.sanitize(
        note.content || note.body || ""
    );

    return (
        <main className="min-h-screen bg-[#f5f7fc]">

            <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">

                {/* BREADCRUMB */}

                <div className="mb-7 flex flex-wrap items-center gap-2 text-xs text-slate-400 sm:text-sm">

                    <Link to="/" className="hover:text-blue-700">
                        Library
                    </Link>

                    <span>/</span>

                    <Link
                        to={`/notes/${subjectSlug}`}
                        className="hover:text-blue-700"
                    >
                        {displaySlug(subjectSlug)}
                    </Link>

                    <span>/</span>

                    <Link
                        to={`/notes/${subjectSlug}/${topicSlug}`}
                        className="hover:text-blue-700"
                    >
                        {displaySlug(topicSlug)}
                    </Link>

                    <span>/</span>

                    <span className="font-semibold text-[#192b55]">
                        {note.title}
                    </span>

                </div>

                {/* BACK BUTTON */}

                <Link
                    to={`/notes/${subjectSlug}/${topicSlug}`}
                    className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition hover:text-blue-700"
                >
                    <ArrowLeft size={17} />
                    Back to Learning Notes
                </Link>

                {/* ARTICLE */}

                <article className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">

                    {/* ARTICLE HEADER */}

                    <header className="px-6 pb-7 pt-8 sm:px-10 sm:pt-11">

                        

                        <h1 className="mt-6 text-3xl font-extrabold leading-tight tracking-tight text-[#172957] sm:text-4xl lg:text-5xl">
                            {note.title}
                        </h1>

                        {note.description && (
                            <p className="mt-5 max-w-3xl text-base leading-8 text-slate-500">
                                {note.description}
                            </p>
                        )}

                        <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3 pt-6 text-sm text-slate-400">

                            {note.created_at && (
                                <span className="flex items-center gap-2">
                                    <CalendarDays size={16} />
                                    {formatDate(note.created_at)}
                                </span>
                            )}

                            <span className="flex items-center gap-2">
                                <Eye size={16} />
                                {note.views ?? 0} views
                            </span>

                            <span className="flex items-center gap-2">
                                <Clock size={16} />
                                Learning material
                            </span>

                        </div>

                    </header>

                    {/* FEATURED IMAGE */}

                    {image && !imageError && (
                        <div className="px-4 sm:px-10">
                            <img
                                src={image}
                                alt={note.title}
                                onError={() => setImageError(true)}
                                className="max-h-[500px] w-full rounded-2xl object-cover"
                            />
                        </div>
                    )}

                    {/* LEARNING PROGRESS 

                    {authenticated && (
                        <section className="mx-5 mt-8 rounded-2xl border border-blue-100 bg-blue-50/60 p-5 sm:mx-10 sm:p-7">

                            <div className="flex items-center justify-between gap-4">

                                <div>
                                    <h2 className="font-extrabold text-[#192b55]">
                                        Your Learning Progress
                                    </h2>

                                    <p className="mt-1 text-sm text-slate-500">
                                        Track your progress through this lesson.
                                    </p>
                                </div>

                                {progress.completed && (
                                    <CheckCircle2
                                        size={27}
                                        className="shrink-0 text-green-600"
                                    />
                                )}

                            </div>

                            <div className="mt-6 h-3 overflow-hidden rounded-full bg-white">
                                <div
                                    className="h-full rounded-full bg-blue-700 transition-all duration-500"
                                    style={{
                                        width: `${Math.min(
                                            100,
                                            Math.max(0, progress.progress_percent || 0)
                                        )}%`,
                                    }}
                                />
                            </div>

                            <div className="mt-3 flex items-center justify-between text-xs font-semibold text-slate-500">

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
                                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <CheckCircle2 size={17} />

                                    {saving
                                        ? "Saving progress..."
                                        : "Mark Lesson as Completed"}
                                </button>
                            )}

                            {message && (
                                <p className="mt-4 text-sm font-semibold text-green-700">
                                    {message}
                                </p>
                            )}

                            {error && (
                                <p className="mt-4 text-sm text-red-600">
                                    {error}
                                </p>
                            )}

                        </section>
                    )} */}

                    {/* ARTICLE CONTENT */}

                    <section className="px-2 py-9 sm:px-10 sm:py-3 sm:pb-12">

                        {/*<div className="mb-8 flex items-center gap-3 border-b border-slate-100 pb-5">

                            <div className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-700">
                                <BookOpen size={22} />
                            </div>

                            <div>
                                <h2 className="font-extrabold text-[#192b55]">
                                    Lesson Content
                                </h2>

                                <p className="text-xs text-slate-400">
                                    Read and study the material below.
                                </p>
                            </div>

                        </div>*/}

                        <div
                            className="
                                prose prose-lg max-w-none
                                prose-headings:font-extrabold
                                prose-headings:tracking-tight
                                prose-headings:text-[#192b55]
                                prose-p:leading-8
                                prose-p:text-slate-700
                                prose-a:text-blue-700
                                prose-strong:text-slate-900
                                prose-li:leading-8
                                prose-img:rounded-2xl
                                prose-blockquote:border-blue-500
                                prose-blockquote:text-slate-600
                                prose-table:block
                                prose-table:overflow-x-auto
                                prose-pre:overflow-x-auto
                             en-content-rendered"
                            dangerouslySetInnerHTML={{
                                __html: cleanContent,
                            }}
                        />

                        {!cleanContent && (
                            <p className="text-slate-400">
                                No lesson content has been added yet.
                            </p>
                        )}

                    </section>

                    {/* ARTICLE FOOTER */}

                    {/*<footer className="border-t border-slate-100 bg-slate-50 px-6 py-6 sm:px-10 mt-20">

                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                            <div>
                                <p className="font-bold text-[#192b55]">
                                    Finished studying?
                                </p>

                                <p className="mt-1 text-sm text-slate-500">
                                    Continue exploring other materials in this topic.
                                </p>
                            </div>

                            <Link
                                to={`/notes/${subjectSlug}/${topicSlug}`}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1b2d60] px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-800"
                            >
                                <ArrowLeft size={16} />
                                Back to Notes
                            </Link>

                        </div>

                    </footer>*/}

                </article>

            </div>

            {/*<footer className="border-t border-slate-100 bg-slate-50 px-6 py-6 sm:px-10 mt-20">

                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                            <div>
                                <p className="font-bold text-[#192b55]">
                                    Finished studying?
                                </p>

                                <p className="mt-1 text-sm text-slate-500">
                                    Continue exploring other materials in this topic.
                                </p>
                            </div>

                            <Link
                                to={`/notes/${subjectSlug}/${topicSlug}`}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1b2d60] px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-800"
                            >
                                <ArrowLeft size={16} />
                                Back to Notes
                            </Link>

                        </div>

                    </footer>*/}

        </main>
    );
}