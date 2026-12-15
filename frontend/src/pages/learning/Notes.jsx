import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
    ArrowLeft,
    BookOpen,
    CalendarDays,
    ChevronRight,
    FileText,
    Search,
    SlidersHorizontal,
} from "lucide-react";

import content from "../../services/content";
import publishing from "../../services/publishing";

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

const getDate = (value) => {
    const date = new Date(value || 0);

    return Number.isNaN(date.getTime())
        ? 0
        : date.getTime();
};

const formatDate = (value) => {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Date unavailable";
    }

    return date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
};

const getImage = (item) => {
    const image =
        item?.image_url ||
        item?.image ||
        item?.thumbnail ||
        item?.cover_image;

    if (!image || typeof image !== "string") {
        return "";
    }

    if (/^(https?:|data:|blob:)/i.test(image)) {
        return image;
    }

    return `${API_ORIGIN}${image.startsWith("/") ? "" : "/"}${image}`;
};

const getTopicId = (note) =>
    typeof note?.topic === "object"
        ? note.topic?.id
        : note?.topic;

function NoteCard({ note, subjectSlug, topicSlug }) {
    const [imageError, setImageError] = useState(false);

    const image = getImage(note);

    return (
        <Link
            to={`/notes/${subjectSlug}/${topicSlug}/${note.slug}`}
            className="group h-30 overflow-hidden rounded-2xl flex gap-3 items-center border border-slate-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
        >

            <div className="relative h-full w-1/3 overflow-hidden bg-gradient-to-br from-blue-100 to-indigo-100">

                {image && !imageError ? (
                    <img
                        src={image}
                        alt={note.title}
                        loading="lazy"
                        onError={() => setImageError(true)}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                ) : (
                    <div className="flex h-full items-center justify-center text-blue-700">
                        <FileText size={55} strokeWidth={1.3} />
                    </div>
                )}

                {/*<span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-blue-800 shadow-sm">
                    Learning Note
                </span>*/}

            </div>

            <div className="p-5">

                <h2 className="line-clamp-1 text-lg font-extrabold leading-7 text-[#192b55] transition group-hover:text-blue-700">
                    {note.title}
                </h2>

                {/*<p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">
                    {note.description ||
                        "Open this learning material to study the topic in detail."}
                </p>*/}

                <div className="flex items-center justify-between gap-3 pt-2">

                    <span className="flex items-center gap-2 text-xs text-slate-400">
                        <CalendarDays size={14} />
                        {formatDate(note.created_at)}
                    </span>

                    {/*<span className="flex items-center gap-1 text-xs font-bold text-blue-700">
                        Read note
                        <ChevronRight size={15} />
                    </span>*/}

                </div>

            </div>

        </Link>
    );
}

export default function Notes() {
    const { subjectSlug, topicSlug } = useParams();

    const [subject, setSubject] = useState(null);
    const [topic, setTopic] = useState(null);
    const [notes, setNotes] = useState([]);

    const [search, setSearch] = useState("");
    const [sort, setSort] = useState("oldest");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        const fetchNotes = async () => {
            try {
                setLoading(true);
                setError("");

                const subjectData = await content.getSubjects();

                const subjects = asList(subjectData);

                const selectedSubject = subjects.find(
                    (item) => item.slug === subjectSlug
                );

                if (!selectedSubject) {
                    throw new Error("Subject not found.");
                }

                const [topicData, legacyNoteData, publishingNoteData] = await Promise.all([
                    content.getTopics(selectedSubject.id),
                    content.getNotes(),
                    publishing.publicList({ type: "note" }),
                ]);

                const topics = asList(topicData);

                const selectedTopic = topics.find(
                    (item) => item.slug === topicSlug
                );

                if (!selectedTopic) {
                    throw new Error("Topic not found.");
                }

                const allNotes = [
                    ...asList(legacyNoteData).map((note) => ({ ...note, source: "legacy" })),
                    ...asList(publishingNoteData).map((note) => ({
                        ...note,
                        content: note.body || note.content || "",
                        source: "publishing",
                    })),
                ];

                const filteredNotes = allNotes.filter(
                    (note) =>
                        String(getTopicId(note)) ===
                        String(selectedTopic.id)
                );

                if (!active) return;

                setSubject(selectedSubject);
                setTopic(selectedTopic);
                setNotes(filteredNotes);

            } catch (err) {
                console.error("NOTES ERROR:", err);

                if (active) {
                    setError(
                        err.message === "Subject not found." ||
                        err.message === "Topic not found."
                            ? err.message
                            : "Unable to load learning notes."
                    );
                }

            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchNotes();

        return () => {
            active = false;
        };
    }, [subjectSlug, topicSlug]);

    const visibleNotes = useMemo(() => {
        let result = notes.filter((note) =>
            (note.title || "")
                .toLowerCase()
                .includes(search.toLowerCase().trim())
        );

        result.sort((a, b) => {
            if (sort === "newest") {
                return getDate(b.created_at) - getDate(a.created_at);
            }

            if (sort === "alphabetical") {
                return (a.title || "").localeCompare(b.title || "");
            }

            return getDate(a.created_at) - getDate(b.created_at);
        });

        return result;
    }, [notes, search, sort]);

    if (loading) {
        return (
            <main className="min-h-screen bg-[#f5f7fc] px-5 py-10">
                <div className="mx-auto max-w-7xl">
                    <div className="mb-8 h-8 w-64 animate-pulse rounded-lg bg-slate-200" />

                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {[1, 2, 3, 4, 5, 6].map((item) => (
                            <div
                                key={item}
                                className="h-80 animate-pulse rounded-2xl bg-white"
                            />
                        ))}
                    </div>
                </div>
            </main>
        );
    }

    if (error) {
        return (
            <main className="min-h-screen bg-[#f5f7fc] px-5 py-12">
                <div className="mx-auto max-w-2xl rounded-2xl bg-white p-10 text-center shadow-sm">

                    <BookOpen
                        size={45}
                        className="mx-auto mb-4 text-red-400"
                    />

                    <h2 className="text-xl font-bold text-slate-800">
                        Unable to load learning notes
                    </h2>

                    <p className="mt-2 text-sm text-slate-500">
                        {error}
                    </p>

                    <Link
                        to={`/notes/${subjectSlug}`}
                        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white"
                    >
                        <ArrowLeft size={16} />
                        Back to Topics
                    </Link>

                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-[#f5f7fc]">

            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">

                {/* BREADCRUMB */}

                <div className="mb-7 flex flex-wrap items-center gap-2 text-sm text-slate-400">

                    <Link
                        to="/"
                        className="hover:text-blue-700"
                    >
                        Library
                    </Link>

                    <span>/</span>

                    <Link
                        to={`/notes/${subjectSlug}`}
                        className="hover:text-blue-700"
                    >
                        {subject?.title}
                    </Link>

                    <span>/</span>

                    <span className="font-semibold text-[#192b55]">
                        {topic?.name || topic?.title}
                    </span>

                </div>

                {/* BACK BUTTON */}

                <Link
                    to={`/notes/${subjectSlug}`}
                    className="mb-7 inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition hover:text-blue-700"
                >
                    <ArrowLeft size={17} />
                    Back to Topics
                </Link>

                {/* TOPIC HEADER */}

                <section className="mb-9 rounded-3xl bg-gradient-to-br from-[#172957] to-[#3566a5] p-7 text-white shadow-lg sm:p-10">

                    <div className="flex items-center gap-3 text-sm font-bold text-blue-100">
                        <BookOpen size={20} />
                        Learning Topic
                    </div>

                    <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">
                        {topic?.name || topic?.title}
                    </h1>

                    <p className="mt-3 max-w-2xl text-sm leading-7 text-blue-100 sm:text-base">
                        {topic?.description ||
                            `Explore all available learning materials in ${topic?.name || topic?.title}.`}
                    </p>

                    <div className="mt-6 flex flex-wrap gap-3">

                        <span className="rounded-xl bg-white/10 px-4 py-2 text-sm">
                            {notes.length} Learning Notes
                        </span>

                        <span className="rounded-xl bg-white/10 px-4 py-2 text-sm">
                            {subject?.title}
                        </span>

                    </div>

                </section>

                {/* SEARCH AND SORT */}

                <section className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                    {/*<div>
                        <h2 className="text-2xl font-extrabold text-[#192b55]">
                            Learning Materials
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Select a note to start studying.
                        </p>
                    </div>*/}

                    <div className="flex justify-center gap-3 w-full items-center sm:flex-row">

                        <label className="flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 sm:w-72">
                            <Search size={18} className="text-slate-400" />

                            <input
                                type="search"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Search learning notes..."
                                className="w-full bg-transparent text-sm outline-none"
                            />
                        </label>

                        <label className="flex h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3">

                            <SlidersHorizontal
                                size={17}
                                className="text-slate-400"
                            />

                            <select
                                value={sort}
                                onChange={(event) =>
                                    setSort(event.target.value)
                                }
                                className="bg-transparent text-sm font-semibold text-slate-700 outline-none"
                            >
                                <option value="oldest">
                                    Oldest first
                                </option>

                                <option value="newest">
                                    Newest first
                                </option>

                                <option value="alphabetical">
                                    A–Z
                                </option>
                            </select>

                        </label>

                    </div>

                </section>

                {/* NOTES */}

                {visibleNotes.length ? (

                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

                        {visibleNotes.map((note) => (
                            <NoteCard
                                key={note.id}
                                note={note}
                                subjectSlug={subjectSlug}
                                topicSlug={topicSlug}
                            />
                        ))}

                    </div>

                ) : (

                    <div className="rounded-3xl bg-white px-6 py-16 text-center shadow-sm">

                        <FileText
                            size={50}
                            className="mx-auto mb-4 text-slate-300"
                        />

                        <h3 className="text-xl font-bold text-slate-800">
                            {notes.length
                                ? "No matching notes"
                                : "No learning notes available"}
                        </h3>

                        <p className="mt-2 text-sm text-slate-500">
                            {notes.length
                                ? "Try another search term."
                                : "Learning materials added to this topic will appear here."}
                        </p>

                    </div>

                )}

            </div>

        </main>
    );
}