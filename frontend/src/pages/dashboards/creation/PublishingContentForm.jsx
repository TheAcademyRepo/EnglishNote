import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, FileText, ImagePlus, LoaderCircle, Send } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import DashboardLayout from "../../../components/dashboards/DashboardLayout";
import { getDashboardNavigation } from "../dashboardNavigation";
import publishing from "../../../services/publishing";
import api from "../../../services/api";

const TYPES = {
  article: { value: "blog", title: "Create Article", description: "Write a long-form educational article.", maxTitle: 255, showExcerpt: true, showTaxonomy: true, showImage: true },
  post: { value: "post", title: "Create Educational Post", description: "Publish a focused educational post for the community.", maxTitle: 255, showExcerpt: true, showTaxonomy: true, showImage: true },
  daily: { value: "daily", title: "Create Daily Post", description: "Create a short daily learning post.", maxTitle: 255, showExcerpt: true, showTaxonomy: true, showImage: true },
};
const roles = { article: ["contributor", "author", "administrator", "super_administrator"], post: ["contributor", "author", "administrator", "super_administrator"], daily: ["author", "administrator", "super_administrator"] };
const initial = { title: "", excerpt: "", body: "", category: "", topic: "" };
function errorText(error) { const data = error.response?.data; if (!data) return "Unable to save content. Please try again."; if (data.detail) return data.detail; return Object.entries(data).map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : String(value)}`).join(" | "); }

export default function PublishingContentForm({ kind }) {
  const config = TYPES[kind];
  const { user } = useAuth();
  const navigate = useNavigate();
  const role = String(user?.role || "").toLowerCase();
  const [form, setForm] = useState(initial);
  const [image, setImage] = useState(null);
  const [categories, setCategories] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(config.showTaxonomy);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const allowed = roles[kind].includes(role);
  const nav = useMemo(() => getDashboardNavigation(role), [role]);

  useEffect(() => {
    if (!config.showTaxonomy) return;
    let active = true;
    Promise.all([api.get("/categories/"), api.get("/topics/")]).then(([cats, tops]) => {
      if (active) { setCategories(cats.data.results || cats.data); setTopics(tops.data.results || tops.data); }
    }).catch(() => { if (active) setError("Categories or topics could not be loaded. Refresh the page and try again."); })
      .finally(() => { if (active) setLoadingOptions(false); });
    return () => { active = false; };
  }, [config.showTaxonomy]);

  const submit = async (event) => {
    event.preventDefault(); setError(""); setNotice("");
    if (!allowed) { setError("Your account role is not allowed to create this content type."); return; }
    if (!form.title.trim() || !form.body.trim()) { setError("Title and content are required."); return; }
    setSaving(true);
    try {
      const payload = new FormData();
      payload.append("content_type", config.value);
      payload.append("title", form.title.trim());
      payload.append("excerpt", form.excerpt.trim());
      payload.append("body", form.body);
      if (form.category) payload.append("category", form.category);
      if (form.topic) payload.append("topic", form.topic);
      if (image) payload.append("image", image);
      const created = await publishing.create(payload);
      if (role === "contributor") {
        await publishing.submit(created.id);
        setNotice("Your draft has been submitted to the editorial team for review.");
      } else {
        setNotice(created.status === "published" ? "Your content has been published." : "Your content has been saved.");
      }
      setForm(initial); setImage(null);
      window.setTimeout(() => navigate("/dashboard"), 1200);
    } catch (err) { setError(errorText(err)); }
    finally { setSaving(false); }
  };

  return <DashboardLayout navigation={nav} title={config.title} subtitle={config.description}>
    <div className="mx-auto max-w-5xl space-y-6">
      <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900"><ArrowLeft size={16}/> Back to dashboard</Link>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-7 flex items-start gap-4"><div className="rounded-xl bg-indigo-50 p-3 text-indigo-700"><FileText size={24}/></div><div><h1 className="text-2xl font-bold text-slate-900">{config.title}</h1><p className="mt-1 text-sm text-slate-500">{config.description}</p></div></div>
        {!allowed && <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">Your current role cannot create this content type.</div>}
        {error && <div role="alert" className="mb-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}
        {notice && <div role="status" className="mb-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">{notice}</div>}
        <form onSubmit={submit} className="space-y-6">
          <div><label className="mb-2 block text-sm font-semibold text-slate-700">Title *</label><input required maxLength={config.maxTitle} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" placeholder="Enter a clear, descriptive title"/><div className="mt-1 text-right text-xs text-slate-400">{form.title.length}/{config.maxTitle}</div></div>
          <div><label className="mb-2 block text-sm font-semibold text-slate-700">Short description</label><textarea rows={3} maxLength={500} value={form.excerpt} onChange={e=>setForm({...form,excerpt:e.target.value})} className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" placeholder="Summarise what readers will learn (maximum 500 characters)."/><div className="mt-1 text-right text-xs text-slate-400">{form.excerpt.length}/500</div></div>
          {config.showTaxonomy && <div className="grid gap-5 sm:grid-cols-2"><div><label className="mb-2 block text-sm font-semibold text-slate-700">Category</label><select disabled={loadingOptions} value={form.category} onChange={e=>setForm({...form,category:e.target.value})} className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3"><option value="">No category</option>{categories.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></div><div><label className="mb-2 block text-sm font-semibold text-slate-700">Topic</label><select disabled={loadingOptions} value={form.topic} onChange={e=>setForm({...form,topic:e.target.value})} className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3"><option value="">No topic</option>{topics.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></div></div>}
          <div><label className="mb-2 block text-sm font-semibold text-slate-700">Main content *</label><textarea required rows={16} value={form.body} onChange={e=>setForm({...form,body:e.target.value})} className="w-full rounded-xl border border-slate-300 px-4 py-3 leading-7 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" placeholder="Write your content here..."/><p className="mt-1 text-xs text-slate-500">You can use plain text here. Rich-text editing can be added after the backend editor contract is standardised.</p></div>
          <div><label className="mb-2 block text-sm font-semibold text-slate-700">Featured image</label><label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 p-4 hover:bg-slate-50"><ImagePlus className="text-slate-400"/><span className="text-sm text-slate-600">{image ? image.name : "Choose an image (optional)"}</span><input type="file" accept="image/*" className="sr-only" onChange={e=>setImage(e.target.files?.[0] || null)}/></label></div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5"><p className="max-w-xl text-xs leading-5 text-slate-500">{role === "contributor" ? "Submitting sends this content to editorial review. You cannot publish it directly." : "Authors and administrators publish eligible content immediately under the current publishing rules."}</p><button disabled={saving || !allowed} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">{saving ? <LoaderCircle className="animate-spin" size={18}/> : <Send size={17}/>} {saving ? "Saving..." : role === "contributor" ? "Submit for review" : "Create content"}</button></div>
        </form>
      </div>
    </div>
  </DashboardLayout>;
}
