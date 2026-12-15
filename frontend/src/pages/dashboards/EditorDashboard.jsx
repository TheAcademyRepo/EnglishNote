import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
    BookOpen,
    Layers,
    FileText,
    Clock,
    ClipboardCheck,
    MessageSquare,
    Flag,
    RefreshCw,
    Plus,
    ArrowRight,
    Loader2,
    AlertCircle,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

import dashboard from "../../services/dashboard";

import ReviewQueue from "../../components/editorial/ReviewQueue";
import ReviewHistory from "../../components/editorial/ReviewHistory";


function StatCard({ title, value, icon: Icon, description }) {
    return (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

            <div className="flex items-start justify-between">

                <div>
                    <p className="text-sm font-medium text-gray-500">
                        {title}
                    </p>

                    <h3 className="mt-3 text-3xl font-bold text-gray-900">
                        {value ?? 0}
                    </h3>

                    <p className="mt-2 text-xs text-gray-500">
                        {description}
                    </p>
                </div>

                <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                    <Icon size={22} />
                </div>

            </div>

        </div>
    );
}


const managementLinks = [
    {
        title: "Create Subject",
        description: "Organise educational content into subjects.",
        path: "/dashboard/subjects/create/",
        icon: BookOpen,
    },
    {
        title: "Create Topic",
        description: "Add topics under existing subjects.",
        path: "/dashboard/topics/create/",
        icon: Layers,
    },
    {
        title: "Create Note",
        description: "Create a structured learning note for a topic.",
        path: "/dashboard/notes/create",
        icon: FileText,
    },
];


export default function EditorDashboard() {

    const { user } = useAuth();

    const [statistics, setStatistics] = useState({});

    const [loading, setLoading] = useState(true);

    const [refreshing, setRefreshing] = useState(false);

    const [error, setError] = useState("");


    const loadDashboard = useCallback(async (refresh = false) => {

        try {

            if (refresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const response = await dashboard.overview();

            setStatistics(response?.statistics || {});

        } catch (err) {

            setError(
                err?.response?.data?.detail ||
                err?.response?.data?.error ||
                "Unable to load editor dashboard statistics."
            );

        } finally {

            setLoading(false);
            setRefreshing(false);

        }

    }, []);


    useEffect(() => {
        loadDashboard();
    }, [loadDashboard]);


    return (

        <div className="space-y-8">

            {/* Header */}

            <section className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-800 p-7 text-white md:p-9">

                <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">

                    <div>

                        <p className="text-sm font-semibold text-indigo-200">
                            ENGLISHNOTE EDITORIAL WORKSPACE
                        </p>

                        <h1 className="mt-3 text-3xl font-bold">
                            Welcome back, {user?.username || "Editor"}.
                        </h1>

                        <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100">
                            Manage editorial submissions, maintain educational
                            quality, review content and organise learning materials.
                        </p>

                    </div>


                    <button
                        type="button"
                        onClick={() => loadDashboard(true)}
                        disabled={refreshing}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-900 transition hover:bg-indigo-50 disabled:opacity-60"
                    >

                        <RefreshCw
                            size={17}
                            className={refreshing ? "animate-spin" : ""}
                        />

                        Refresh dashboard

                    </button>

                </div>

            </section>


            {/* Error */}

            {error && (

                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">

                    <AlertCircle size={19} />

                    <p>{error}</p>

                </div>

            )}


            {/* Statistics */}

            <section>

                <div className="mb-5">

                    <h2 className="text-xl font-bold text-gray-900">
                        Editorial Overview
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                        Live information from your educational platform.
                    </p>

                </div>


                {loading ? (

                    <div className="flex min-h-36 items-center justify-center">

                        <Loader2
                            size={30}
                            className="animate-spin text-indigo-600"
                        />

                    </div>

                ) : (

                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                        <StatCard
                            title="Subjects"
                            value={statistics.subjects}
                            icon={BookOpen}
                            description="Educational subjects"
                        />

                        <StatCard
                            title="Topics"
                            value={statistics.topics}
                            icon={Layers}
                            description="Organised learning topics"
                        />

                        <StatCard
                            title="Lessons"
                            value={statistics.lessons}
                            icon={FileText}
                            description="Available learning materials"
                        />

                        <StatCard
                            title="Pending Submissions"
                            value={statistics.submitted_content}
                            icon={Clock}
                            description="Awaiting editorial review"
                        />

                        <StatCard
                            title="Currently Under Review"
                            value={statistics.content_in_review}
                            icon={ClipboardCheck}
                            description="Content in the review process"
                        />

                        <StatCard
                            title="Comments"
                            value={statistics.comments}
                            icon={MessageSquare}
                            description="Platform comments"
                        />

                        <StatCard
                            title="Pending Reports"
                            value={statistics.pending_reports}
                            icon={Flag}
                            description="Reports requiring attention"
                        />

                    </div>

                )}

            </section>


            {/* Editorial Workflow */}

            <section className="rounded-2xl border border-indigo-100 bg-indigo-50 p-6">

                <div className="flex flex-col gap-4 md:flex-row md:items-start">

                    <div className="rounded-xl bg-indigo-100 p-3 text-indigo-700">
                        <ClipboardCheck size={23} />
                    </div>

                    <div>

                        <h2 className="text-lg font-bold text-indigo-950">
                            Editorial workflow
                        </h2>

                        <p className="mt-2 max-w-3xl text-sm leading-6 text-indigo-900">

                            Review submitted content carefully. You can recommend
                            approval, request revisions or reject unsuitable
                            submissions. An Editor's approval recommendation
                            does not publish content automatically.

                        </p>

                    </div>

                </div>

            </section>


            {/* Review Queue */}

            <section id="editorial-review">

                <ReviewQueue />

            </section>


            {/* Learning Management */}

            <section>

                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                    <div>

                        <h2 className="text-xl font-bold text-gray-900">
                            Learning Content Management
                        </h2>

                        <p className="mt-1 text-sm text-gray-500">
                            Organise and maintain the educational library.
                        </p>

                    </div>

                    <Link
                        to="/notes"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
                    >
                        View learning library
                        <ArrowRight size={16} />
                    </Link>

                </div>


                <div className="grid gap-4 md:grid-cols-3">

                    {managementLinks.map((item) => {

                        const Icon = item.icon;

                        return (

                            <Link
                                key={item.path}
                                to={item.path}
                                className="group rounded-2xl border border-gray-200 bg-white p-5 transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-md"
                            >

                                <div className="flex items-center justify-between">

                                    <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                                        <Icon size={22} />
                                    </div>

                                    <ArrowRight
                                        size={18}
                                        className="text-gray-400 transition group-hover:translate-x-1 group-hover:text-indigo-600"
                                    />

                                </div>

                                <h3 className="mt-5 font-bold text-gray-900">
                                    {item.title}
                                </h3>

                                <p className="mt-2 text-sm leading-6 text-gray-500">
                                    {item.description}
                                </p>

                            </Link>

                        );

                    })}

                </div>

            </section>


            {/* Review History */}

            <section>

                <ReviewHistory />

            </section>

        </div>

    );

}