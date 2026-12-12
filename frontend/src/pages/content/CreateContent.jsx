import { Link } from "react-router-dom";
import { ArrowRight, FileText, Newspaper, CalendarDays } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import DashboardLayout from "../../components/dashboards/DashboardLayout";
import { getDashboardNavigation } from "../dashboards/dashboardNavigation";

export default function CreateContent() {
  const { user } = useAuth();
  const role = String(user?.role || "").toLowerCase();
  const options = [
    { title: "Article", description: "Create a detailed educational article with structured sections, rich formatting and SEO settings.", icon: FileText, to: "/create-article" },
    { title: "Educational post", description: "Share a focused explanation, announcement or learning resource with your readers.", icon: Newspaper, to: "/create-post" },
    ...( ["author", "administrator", "super_administrator"].includes(role)
      ? [{ title: "Daily post", description: "Publish a short daily learning update for the EnglishNote community.", icon: CalendarDays, to: "/create-daily-post" }]
      : [] ),
  ];

  return <DashboardLayout navigation={getDashboardNavigation(role)} title="Create content" subtitle="Choose the publishing format that best fits your idea.">
    <main className="mx-auto max-w-4xl space-y-6">
      <div><h2 className="text-2xl font-bold text-slate-900">Start a new publication</h2><p className="mt-2 text-sm leading-6 text-slate-500">Each format uses the same EnglishNote writing workspace and follows your account's publishing permissions.</p></div>
      <div className="grid gap-4 sm:grid-cols-2">
        {options.map((option) => { const Icon = option.icon; return <Link key={option.to} to={option.to} className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg"><span className="inline-flex rounded-xl bg-indigo-50 p-3 text-indigo-700"><Icon size={23} /></span><h3 className="mt-5 text-lg font-bold text-slate-900">{option.title}</h3><p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">{option.description}</p><span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600">Continue <ArrowRight size={16} className="transition group-hover:translate-x-1" /></span></Link>; })}
      </div>
    </main>
  </DashboardLayout>;
}
