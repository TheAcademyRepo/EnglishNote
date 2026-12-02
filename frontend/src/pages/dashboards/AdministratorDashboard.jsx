import { useCallback, useEffect, useState } from "react";
import {
    Users,
    BookOpen,
    FileText,
    Layers,
    Folder,
    MessageCircle,
    Heart,
    AlertTriangle,
    RefreshCw,
    ShieldCheck,
    Activity,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import dashboard from "../../services/dashboard";

import AdminUsers from "./AdminUsers";
import AdminInvitations from "./AdminInvitations";
import AdminPublishing from "./AdminPublishing";
import AdminAnalytics from "./AdminAnalytics";
import AdminActivityLogs from "./AdminActivityLogs";

const adminMetrics = [
    {
        key: "total_users",
        label: "Total users",
        icon: Users,
    },
    {
        key: "active_users",
        label: "Active users",
        icon: ShieldCheck,
    },
    {
        key: "total_content",
        label: "Total content",
        icon: FileText,
    },
    {
        key: "published_content",
        label: "Published content",
        icon: BookOpen,
    },
    {
        key: "total_subjects",
        label: "Subjects",
        icon: Layers,
    },
    {
        key: "total_topics",
        label: "Topics",
        icon: Folder,
    },
    {
        key: "total_lessons",
        label: "Lessons",
        icon: BookOpen,
    },
    {
        key: "total_categories",
        label: "Categories",
        icon: Folder,
    },
    {
        key: "total_comments",
        label: "Comments",
        icon: MessageCircle,
    },
    {
        key: "total_likes",
        label: "Likes",
        icon: Heart,
    },
];

function MetricCard({ item, value }) {
    const Icon = item.icon;

    return (
        <div className="rounded-2xl border bg-white p-5">
            <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                    {item.label}
                </p>

                <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                    <Icon size={20} />
                </div>
            </div>

            <p className="mt-4 text-3xl font-bold">
                {value ?? 0}
            </p>
        </div>
    );
}

export default function AdministratorDashboard() {
    const { user } = useAuth();

    const [activeTab, setActiveTab] = useState("overview");
    const [statistics, setStatistics] = useState({});
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const isSuperAdmin =
        user?.role === "super_administrator";

    const tabs = [
        { id: "overview", label: "Overview" },
        { id: "users", label: "Users" },
        { id: "invitations", label: "Invitations" },
        { id: "publishing", label: "Publishing" },
        { id: "analytics", label: "Analytics" },
        { id: "activity", label: "Activity Logs" },
    ];

    const loadOverview = useCallback(async (refresh = false) => {
        refresh ? setRefreshing(true) : setLoading(true);
        setError("");

        try {
            const response = await dashboard.overview();

            setStatistics(response.statistics || {});
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                err.response?.data?.error ||
                "Unable to load administration overview."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadOverview();
    }, [loadOverview]);

    return (
        <div className="space-y-8">

            <section className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-7 text-white">
                <div className="flex flex-wrap items-center justify-between gap-5">
                    <div>
                        <span className="rounded-full bg-white/10 px-3 py-1 text-xs">
                            {isSuperAdmin
                                ? "Super Administrator"
                                : "Administrator"}
                        </span>

                        <h1 className="mt-4 text-3xl font-bold">
                            Platform Control Centre
                        </h1>

                        <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">
                            Manage EnglishNote users, staff invitations,
                            publishing operations, learning resources and
                            platform activity.
                        </p>
                    </div>

                    <ShieldCheck
                        size={70}
                        strokeWidth={1.2}
                        className="hidden opacity-70 md:block"
                    />
                </div>
            </section>

            {isSuperAdmin && (
                <div className="rounded-xl border border-violet-200 bg-violet-50 p-5">
                    <div className="flex items-center gap-3">
                        <ShieldCheck className="text-violet-700" />

                        <h2 className="font-bold text-violet-900">
                            Super Administrator Access
                        </h2>
                    </div>

                    <p className="mt-2 text-sm leading-6 text-violet-800">
                        This account has the Super Administrator role.
                        Use administrative controls responsibly. Role changes
                        and account actions remain subject to backend
                        authorization rules.
                    </p>
                </div>
            )}

            <nav className="flex gap-2 overflow-x-auto border-b pb-3">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                            activeTab === tab.id
                                ? "bg-indigo-600 text-white"
                                : "bg-white text-slate-600 hover:bg-slate-100"
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </nav>

            {activeTab === "overview" && (
                <section className="space-y-7">

                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-xl font-bold">
                                Platform overview
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                Live totals from your dashboard API.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => loadOverview(true)}
                            disabled={refreshing}
                            className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm hover:bg-slate-50"
                        >
                            <RefreshCw
                                size={15}
                                className={refreshing ? "animate-spin" : ""}
                            />
                            Refresh
                        </button>
                    </div>

                    {error && (
                        <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    {loading ? (
                        <p className="text-sm text-slate-500">
                            Loading platform statistics...
                        </p>
                    ) : (
                        <>
                            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                                {adminMetrics.map((item) => (
                                    <MetricCard
                                        key={item.key}
                                        item={item}
                                        value={statistics[item.key]}
                                    />
                                ))}
                            </div>

                            <div className="grid gap-4 md:grid-cols-3">
                                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                                    <div className="flex items-center gap-2 text-amber-800">
                                        <Activity size={19} />
                                        <p className="font-semibold">
                                            Pending content
                                        </p>
                                    </div>

                                    <p className="mt-3 text-3xl font-bold text-amber-900">
                                        {statistics.pending_content ?? 0}
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
                                    <div className="flex items-center gap-2 text-red-800">
                                        <AlertTriangle size={19} />
                                        <p className="font-semibold">
                                            Pending reports
                                        </p>
                                    </div>

                                    <p className="mt-3 text-3xl font-bold text-red-900">
                                        {statistics.pending_reports ?? 0}
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                                    <div className="flex items-center gap-2 text-emerald-800">
                                        <Users size={19} />
                                        <p className="font-semibold">
                                            Active users
                                        </p>
                                    </div>

                                    <p className="mt-3 text-3xl font-bold text-emerald-900">
                                        {statistics.active_users ?? 0}
                                    </p>
                                </div>
                            </div>
                        </>
                    )}
                </section>
            )}

            {activeTab === "users" && (
                <AdminUsers isSuperAdmin={isSuperAdmin} />
            )}

            {activeTab === "invitations" && (
                <AdminInvitations isSuperAdmin={isSuperAdmin} />
            )}

            {activeTab === "publishing" && (
                <AdminPublishing />
            )}

            {activeTab === "analytics" && (
                <AdminAnalytics />
            )}

            {activeTab === "activity" && (
                <AdminActivityLogs />
            )}
        </div>
    );
}