import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  CalendarDays,
  Edit3,
  Eye,
  FileText,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Trash2,
  Newspaper,
  Plus,
  RefreshCw,
  Send,
  Settings,
  Share2,
  Users,
  X,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import dashboard from "../../services/dashboard";
import publishing from "../../services/publishing";

const ranges = [7, 30, 90, 365];

const metrics = [
  {
    key: "total_views",
    label: "Total views",
    icon: Eye,
    color: "text-sky-700",
    tint: "bg-sky-50",
  },
  {
    key: "likes_on_content",
    label: "Likes",
    icon: Heart,
    color: "text-rose-700",
    tint: "bg-rose-50",
  },
  {
    key: "comments_on_content",
    label: "Comments",
    icon: MessageCircle,
    color: "text-violet-700",
    tint: "bg-violet-50",
  },
  {
    key: "followers",
    label: "Followers",
    icon: Users,
    color: "text-emerald-700",
    tint: "bg-emerald-50",
  },
  {
    key: "shares_on_content",
    label: "Shares",
    icon: Share2,
    color: "text-amber-700",
    tint: "bg-amber-50",
  },
  {
    key: "bookmarks_on_content",
    label: "Bookmarks",
    icon: Bookmark,
    color: "text-indigo-700",
    tint: "bg-indigo-50",
  },
];

function listFrom(value) {
  const data = value?.data ?? value;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.results)) return data.data.results;

  return [];
}

function statsFrom(value) {
  const data = value?.data ?? value;

  return data?.statistics ?? data?.data?.statistics ?? {};
}

function displayDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

function initials(user) {
  const name =
    [user?.first_name, user?.last_name].filter(Boolean).join(" ").trim() ||
    user?.username ||
    "Author";

  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function statusStyle(status) {
  const value = String(status || "draft").toLowerCase();

  if (value === "published") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (["submitted", "in_review", "approved"].includes(value)) {
    return "bg-sky-50 text-sky-700";
  }

  if (["rejected", "revision"].includes(value)) {
    return "bg-rose-50 text-rose-700";
  }

  return "bg-slate-100 text-slate-600";
}

function ActivityChart({ series = [] }) {
  const width = 760;
  const height = 220;

  const padding = {
    top: 18,
    right: 16,
    bottom: 32,
    left: 16,
  };

  const values = series.map((point) =>
    ["views", "likes", "comments", "shares", "bookmarks", "followers"].reduce(
      (sum, key) => sum + Number(point[key] || 0),
      0
    )
  );

  const max = Math.max(1, ...values);

  const x = (index) =>
    padding.left +
    (series.length <= 1
      ? 0
      : (index * (width - padding.left - padding.right)) /
        (series.length - 1));

  const y = (value) =>
    height -
    padding.bottom -
    (value / max) * (height - padding.top - padding.bottom);

  const path = values
    .map((value, index) => `${index ? "L" : "M"} ${x(index)} ${y(value)}`)
    .join(" ");

  const area = values.length
    ? `${path} L ${x(values.length - 1)} ${height - padding.bottom} L ${x(
        0
      )} ${height - padding.bottom} Z`
    : "";

  const hasActivity = values.some((value) => value > 0);

  const labelIndexes = [
    0,
    Math.floor((series.length - 1) / 2),
    series.length - 1,
  ].filter(
    (value, index, arr) => arr.indexOf(value) === index && value >= 0
  );

  if (!series.length) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-slate-500">
        No activity data is available for this period.
      </div>
    );
  }

  return (
    <div>
      <div className="relative">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Daily reader engagement activity"
          className="h-56 w-full overflow-visible"
        >
          {[0.25, 0.5, 0.75, 1].map((fraction) => (
            <line
              key={fraction}
              x1={padding.left}
              x2={width - padding.right}
              y1={y(max * fraction)}
              y2={y(max * fraction)}
              stroke="#e2e8f0"
              strokeDasharray="4 5"
            />
          ))}

          {hasActivity && (
            <>
              <path d={area} fill="#6366f1" opacity="0.09" />

              <path
                d={path}
                fill="none"
                stroke="#4f46e5"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {values.map(
                (value, index) =>
                  value > 0 && (
                    <circle
                      key={index}
                      cx={x(index)}
                      cy={y(value)}
                      r="3.5"
                      fill="#4f46e5"
                      stroke="white"
                      strokeWidth="2"
                    />
                  )
              )}
            </>
          )}

          {labelIndexes.map((index) => (
            <text
              key={index}
              x={x(index)}
              y={height - 7}
              textAnchor={
                index === 0
                  ? "start"
                  : index === series.length - 1
                  ? "end"
                  : "middle"
              }
              fontSize="11"
              fill="#64748b"
            >
              {new Date(
                `${series[index].date}T12:00:00`
              ).toLocaleDateString(undefined, {
                day: "numeric",
                month: "short",
              })}
            </text>
          ))}
        </svg>

        {!hasActivity && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="rounded-full bg-white/90 px-4 py-2 text-sm text-slate-500 shadow-sm">
              No activity events recorded in this period yet.
            </span>
          </div>
        )}
      </div>

      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
        <span className="inline-flex items-center gap-2">
          <i className="h-2 w-5 rounded-full bg-indigo-600" />
          Daily activity
        </span>

        <span>
          Views · likes · comments · shares · bookmarks · new followers
        </span>
      </div>
    </div>
  );
}

function MetricCard({ metric, value }) {
  const Icon = metric.icon;

  return (
    <div className="min-w-[175px] flex-1 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-slate-500">
          {metric.label}
        </span>

        <span className={`rounded-xl p-2.5 ${metric.tint} ${metric.color}`}>
          <Icon size={18} />
        </span>
      </div>

      <p className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
        {Number(value || 0).toLocaleString()}
      </p>
    </div>
  );
}

export default function AuthorDashboard() {
  const { user } = useAuth();

  const [statistics, setStatistics] = useState({});
  const [content, setContent] = useState([]);
  const [analytics, setAnalytics] = useState(null);

  const [range, setRange] = useState(30);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [analyticsError, setAnalyticsError] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [deleting, setDeleting] = useState("");

  const loadDashboard = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const [overview, managed] = await Promise.all([
        dashboard.overview(),
        publishing.manage(),
      ]);

      setStatistics(statsFrom(overview));

      const items = listFrom(managed).sort(
        (a, b) =>
          new Date(b.updated_at || b.created_at || 0) -
          new Date(a.updated_at || a.created_at || 0)
      );

      setContent(items);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          err.message ||
          "Unable to load your author workspace."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadAnalytics = useCallback(async (days) => {
    setAnalyticsError("");

    try {
      setAnalytics(await dashboard.authorAnalytics(days));
    } catch (err) {
      setAnalytics(null);

      setAnalyticsError(
        err.response?.data?.detail ||
          "Analytics could not be loaded right now."
      );
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    loadAnalytics(range);
  }, [loadAnalytics, range]);

  const fullName =
    [user?.first_name, user?.last_name].filter(Boolean).join(" ").trim() ||
    user?.username ||
    "Author";

  const recent = content.slice(0, 4);
  const topRows = content.slice(0, 8);

  const activityTotal = useMemo(
    () =>
      (analytics?.series || []).reduce(
        (sum, point) =>
          sum +
          [
            "views",
            "likes",
            "comments",
            "shares",
            "bookmarks",
            "followers",
          ].reduce((n, key) => n + Number(point[key] || 0), 0),
        0
      ),
    [analytics]
  );

  const removeContent = async (item) => {
    if (
      !window.confirm(
        `Delete “${item.title || "Untitled content"}”? This action cannot be undone.`
      )
    ) {
      return;
    }

    setDeleting(item.slug);

    try {
      await publishing.delete(item.slug);

      setContent((previous) =>
        previous.filter((entry) => entry.id !== item.id)
      );
    } catch (err) {
      window.alert(
        err.response?.data?.detail || "Unable to delete this content."
      );
    } finally {
      setDeleting("");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[45vh] items-center justify-center">
        <div className="text-center">
          <RefreshCw
            className="mx-auto animate-spin text-indigo-600"
            size={28}
          />

          <p className="mt-3 text-sm text-slate-500">
            Preparing your author workspace…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-24">
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-indigo-700"
        >
          <ArrowLeft size={30} />
          
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <span>{error}</span>

          <button
            onClick={() => loadDashboard(true)}
            className="font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-white via-indigo-50/70 to-sky-50 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-xl font-bold text-white shadow-lg shadow-indigo-200">
              {initials(user)}
            </div>

            <div className="min-w-0">
              {/* <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">
                Author workspace
              </p> */}

              <h1 className="mt-1 truncate text-2xl font-bold text-slate-900 sm:text-3xl">
                {fullName}
              </h1>

              {/*<p className="mt-1 text-sm text-slate-500">
                Your publishing activity and audience at a glance.
              </p>*/}

              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-white px-3 py-1 font-semibold text-indigo-700">
                  Author
                </span>

                <span className="rounded-full bg-white px-3 py-1 text-slate-600">
                  {Number(statistics.followers || 0).toLocaleString()} followers
                </span>

                <span className="rounded-full bg-white px-3 py-1 text-slate-600">
                  {Number(statistics.published || 0).toLocaleString()} published
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition hover:bg-indigo-700"
          >
            <Plus size={18} />
            Create content
          </button>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Performance overview
            </h2>

            {/*<p className="mt-1 text-sm text-slate-500">
              Lifetime performance across your publications.
            </p>*/}
          </div>

          <button
            onClick={() => loadDashboard(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw
              size={15}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-2">
          {metrics.map((metric) => (
            <MetricCard
              key={metric.key}
              metric={metric}
              value={statistics[metric.key]}
            />
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Engagement activity
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Real views, likes, comments, shares, bookmarks and new followers.
            </p>
          </div>

          <div className="flex rounded-xl bg-slate-100 p-1">
            {ranges.map((days) => (
              <button
                key={days}
                onClick={() => setRange(days)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  range === days
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {days === 365 ? "1Y" : `${days}D`}
              </button>
            ))}
          </div>
        </div>

        {analyticsError ? (
          <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
            {analyticsError}
          </p>
        ) : (
          <>
            <ActivityChart series={analytics?.series || []} />

            <p className="mt-3 text-xs text-slate-400">
              {activityTotal.toLocaleString()} recorded activity events in the
              selected period.{" "}
              {analytics?.views_history_note ||
                "Daily view events are recorded from this release onward."}
            </p>
          </>
        )}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Quick access
          </h2>

          {/*<p className="mt-1 text-sm text-slate-500">
            Jump directly to the tools you use most.
          </p>*/}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              title: "Profile",
              detail: "View your author overview",
              icon: Users,
              to: "/dashboard",
            },
            {
              title: "My content",
              detail: "Manage all your publications",
              icon: FileText,
              to: "/dashboard/content",
            },
            {
              title: "Posts",
              detail: "Browse your educational posts",
              icon: Newspaper,
              to: "/dashboard/content?type=post",
            },
            {
              title: "Account",
              detail: "Manage password and security",
              icon: Settings,
              to: "/change-password",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.title}
                to={item.to}
                className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
              >
                <span className="rounded-xl bg-indigo-50 p-3 text-indigo-700">
                  <Icon size={19} />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-slate-800">
                    {item.title}
                  </span>

                  <span className="mt-1 block text-xs text-slate-500">
                    {item.detail}
                  </span>
                </span>

                {/*<ArrowUpRight
                  size={17}
                  className="text-slate-400 transition group-hover:text-indigo-600"
                />*/}
              </Link>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Recent publications
            </h2>

            {/*<p className="mt-1 text-sm text-slate-500">
              The latest content you've created or updated.
            </p>*/}
          </div>

          <Link
            to="/dashboard/content"
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-800"
          >
            See all <ArrowUpRight className="inline" size={15} />
          </Link>
        </div>

        {recent.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {recent.map((item) => (
              <article
                key={item.id}
                className="flex min-w-0 items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div className="rounded-xl bg-slate-100 p-3 text-slate-600">
                  <FileText size={19} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-semibold text-slate-900">
                    {item.title || "Untitled content"}
                  </h3>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="capitalize">
                      {String(item.content_type || "article").replace(
                        "blog",
                        "article"
                      )}
                    </span>

                    <span>·</span>

                    <span>
                      {displayDate(item.updated_at || item.created_at)}
                    </span>

                    <span
                      className={`rounded-full px-2 py-1 font-semibold capitalize ${statusStyle(
                        item.status
                      )}`}
                    >
                      {String(item.status || "draft").replaceAll("_", " ")}
                    </span>
                  </div>
                </div>

                <Link
                  aria-label={`Edit ${item.title}`}
                  to={`/edit-content/${item.slug}`}
                  className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  <MoreHorizontal size={18} />
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <FileText className="mx-auto text-slate-400" size={28} />

            <p className="mt-3 font-semibold text-slate-800">
              No publications yet
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Create your first article or educational post to get started.
            </p>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              All posts
            </h2>

            {/*<p className="mt-1 text-sm text-slate-500">
              Your latest content records and their publishing status.
            </p>*/}
          </div>

          <Link
            to="/dashboard/content"
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-800"
          >
            Manage all <ArrowUpRight className="inline" size={15} />
          </Link>
        </div>

        {topRows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Publication</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {topRows.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="max-w-[330px] px-5 py-4">
                      <div className="flex items-center gap-3">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt=""
                            className="h-11 w-14 shrink-0 rounded-lg object-cover"
                          />
                        ) : (
                          <span className="rounded-lg bg-slate-100 p-3 text-slate-500">
                            <FileText size={17} />
                          </span>
                        )}

                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-slate-800">
                            {item.title || "Untitled content"}
                          </span>

                          <span className="mt-1 block truncate text-xs text-slate-400">
                            {item.excerpt || "No description added"}
                          </span>
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-4 capitalize text-slate-600">
                      {String(item.content_type || "blog").replace(
                        "blog",
                        "article"
                      )}
                    </td>

                    <td className="px-4 py-4 text-slate-600">
                      {item.category_name || item.category?.name || "—"}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-slate-500">
                      {displayDate(item.published_at || item.created_at)}
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyle(
                          item.status
                        )}`}
                      >
                        {String(item.status || "draft").replaceAll("_", " ")}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <Link
                          title="Edit content"
                          to={`/edit-content/${item.slug}`}
                          className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-indigo-200 hover:text-indigo-700"
                        >
                          <Edit3 size={15} />
                        </Link>

                        <button
                          title="Delete content"
                          disabled={deleting === item.slug}
                          onClick={() => removeContent(item)}
                          className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-rose-200 hover:text-rose-700 disabled:opacity-50"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-slate-500">
            Your content list will appear here.
          </div>
        )}
      </section>

      <button
        onClick={() => setCreateOpen(true)}
        aria-label="Create new content"
        className="fixed bottom-7 right-7 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xl shadow-indigo-300 transition hover:scale-105 hover:bg-indigo-700"
      >
        <Plus size={25} />
      </button>

      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-4 backdrop-blur-sm sm:items-center"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCreateOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-content-title"
            className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2
                  id="create-content-title"
                  className="text-lg font-bold text-slate-900"
                >
                  What would you like to create?
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Choose a publishing format.
                </p>
              </div>

              <button
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                aria-label="Close"
              >
                <X size={19} />
              </button>
            </div>

            <div className="space-y-2">
              {[
                {
                  title: "Article",
                  description: "A detailed educational article",
                  icon: FileText,
                  to: "/create-article",
                },
                {
                  title: "Post",
                  description: "A blog post with professional SEO settings",
                  icon: Newspaper,
                  to: "/create-post",
                },
                {
                  title: "Note",
                  description: "A structured learning note for a topic",
                  icon: FileText,
                  to: "/dashboard/notes/create",
                },
                {
                  title: "Daily post",
                  description: "A short daily learning update",
                  icon: CalendarDays,
                  to: "/create-daily-post",
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setCreateOpen(false)}
                    className="flex items-center gap-3 rounded-2xl border border-slate-200 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/50"
                  >
                    <span className="rounded-xl bg-indigo-50 p-3 text-indigo-700">
                      <Icon size={20} />
                    </span>

                    <span className="flex-1">
                      <span className="block font-semibold text-slate-800">
                        {item.title}
                      </span>

                      <span className="mt-1 block text-xs text-slate-500">
                        {item.description}
                      </span>
                    </span>

                    <ArrowUpRight size={17} className="text-slate-400" />
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}