import { useCallback, useEffect, useState } from "react";

import { Link } from "react-router-dom";

import {
    BookOpen,
    CheckCircle2,
    Clock,
    History,
    RefreshCw,
    TrendingUp,
} from "lucide-react";

import learning from "../../services/learning";

import DashboardLayout from "../../components/dashboards/DashboardLayout";

import { getDashboardNavigation } from "../dashboards/dashboardNavigation";

import { useAuth } from "../../context/AuthContext";


function normalizeList(response) {

    if (Array.isArray(response)) {
        return response;
    }

    return response?.results || [];
}


export default function LearningProgressPage() {

    const { user } = useAuth();

    const [progress, setProgress] = useState([]);

    const [history, setHistory] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const loadData = useCallback(async () => {

        setLoading(true);

        setError("");

        try {

            const [progressResponse, historyResponse] =
                await Promise.all([
                    learning.getMyProgress(),
                    learning.getReadingHistory(),
                ]);

            setProgress(
                normalizeList(progressResponse)
            );

            setHistory(
                normalizeList(historyResponse)
            );

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to load your learning progress."
            );

        } finally {

            setLoading(false);

        }

    }, []);


    useEffect(() => {
        loadData();
    }, [loadData]);


    const completed = progress.filter(
        (item) => item.completed
    ).length;

    const inProgress = progress.filter(
        (item) =>
            !item.completed &&
            item.progress_percent > 0
    ).length;

    const totalProgress = progress.length;

    const averageProgress = totalProgress
        ? Math.round(
            progress.reduce(
                (sum, item) =>
                    sum + item.progress_percent,
                0
            ) / totalProgress
        )
        : 0;


    return (

        <DashboardLayout
            title="Learning Progress"
            subtitle="Monitor your educational journey and lesson completion."
            navigation={getDashboardNavigation(user?.role)}
        >

            <div className="space-y-7">

                <div className="flex items-center justify-between gap-4">

                    <div>

                        <h2 className="text-2xl font-bold">
                            My Learning Progress
                        </h2>

                        <p className="mt-2 text-sm text-slate-500">
                            Track the lessons you've read and completed.
                        </p>

                    </div>

                    <button
                        type="button"
                        onClick={loadData}
                        className="inline-flex items-center gap-2 rounded-xl border bg-white px-4 py-3 text-sm font-semibold"
                    >

                        <RefreshCw size={16} />

                        Refresh

                    </button>

                </div>


                {error && (

                    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        {error}
                    </div>

                )}


                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                    {[
                        {
                            label: "Lessons Started",
                            value: totalProgress,
                            icon: BookOpen,
                        },
                        {
                            label: "Lessons Completed",
                            value: completed,
                            icon: CheckCircle2,
                        },
                        {
                            label: "In Progress",
                            value: inProgress,
                            icon: Clock,
                        },
                        {
                            label: "Average Progress",
                            value: `${averageProgress}%`,
                            icon: TrendingUp,
                        },
                    ].map((item) => {

                        const Icon = item.icon;

                        return (

                            <div
                                key={item.label}
                                className="rounded-2xl border bg-white p-5"
                            >

                                <div className="flex items-center justify-between">

                                    <p className="text-sm text-slate-500">
                                        {item.label}
                                    </p>

                                    <Icon
                                        size={20}
                                        className="text-indigo-600"
                                    />

                                </div>

                                <p className="mt-4 text-3xl font-bold">
                                    {item.value}
                                </p>

                            </div>

                        );

                    })}

                </section>


                <section className="rounded-2xl border bg-white">

                    <div className="border-b p-5">

                        <h3 className="font-bold">
                            Lesson Progress
                        </h3>

                    </div>


                    {loading ? (

                        <div className="p-10 text-center text-slate-500">
                            Loading progress...
                        </div>

                    ) : progress.length === 0 ? (

                        <div className="p-10 text-center">

                            <BookOpen
                                size={38}
                                className="mx-auto text-slate-400"
                            />

                            <h3 className="mt-4 font-semibold">
                                No learning progress yet.
                            </h3>

                            <p className="mt-2 text-sm text-slate-500">
                                Open a lesson to begin tracking your progress.
                            </p>

                            <Link
                                to="/notes"
                                className="mt-5 inline-block rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white"
                            >
                                Explore Lessons
                            </Link>

                        </div>

                    ) : (

                        <div className="divide-y">

                            {progress.map((item) => (

                                <div
                                    key={item.id}
                                    className="p-5"
                                >

                                    <div className="flex flex-wrap items-start justify-between gap-3">

                                        <div>

                                            <Link
                                                to={`/notes/${encodeURIComponent(item.subject_slug || "")}/${encodeURIComponent(item.topic_slug || "")}/${encodeURIComponent(item.note_slug)}`}
                                                className="font-semibold text-slate-900 hover:text-indigo-600"
                                            >
                                                {item.note_title}
                                            </Link>

                                            <p className="mt-1 text-xs text-slate-500">
                                                {item.subject_name} · {item.topic_name}
                                            </p>

                                        </div>

                                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                            item.completed
                                                ? "bg-green-100 text-green-700"
                                                : "bg-blue-100 text-blue-700"
                                        }`}>
                                            {item.completed
                                                ? "Completed"
                                                : `${item.progress_percent}%`}
                                        </span>

                                    </div>


                                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">

                                        <div
                                            className="h-full rounded-full bg-indigo-600"
                                            style={{
                                                width: `${item.progress_percent}%`,
                                            }}
                                        />

                                    </div>

                                </div>

                            ))}

                        </div>

                    )}

                </section>


                <section className="rounded-2xl border bg-white">

                    <div className="flex items-center gap-3 border-b p-5">

                        <History
                            size={20}
                            className="text-indigo-600"
                        />

                        <h3 className="font-bold">
                            Reading History
                        </h3>

                    </div>


                    {loading ? (

                        <div className="p-8 text-center text-slate-500">
                            Loading history...
                        </div>

                    ) : history.length === 0 ? (

                        <div className="p-8 text-center text-sm text-slate-500">
                            Your reading history will appear here.
                        </div>

                    ) : (

                        <div className="divide-y">

                            {history.map((item) => (

                                <div
                                    key={item.id}
                                    className="flex flex-wrap items-center justify-between gap-3 p-5"
                                >

                                    <div>

                                        <p className="font-semibold">
                                            {item.note_title}
                                        </p>

                                        <p className="mt-1 text-xs text-slate-500">
                                            {item.subject_name} · {item.topic_name}
                                        </p>

                                    </div>

                                    <div className="text-right">

                                        <p className="text-sm font-semibold">
                                            Opened {item.read_count} time(s)
                                        </p>

                                        <p className="mt-1 text-xs text-slate-500">
                                            {new Date(
                                                item.last_read_at
                                            ).toLocaleString()}
                                        </p>

                                    </div>

                                </div>

                            ))}

                        </div>

                    )}

                </section>

            </div>

        </DashboardLayout>

    );

}