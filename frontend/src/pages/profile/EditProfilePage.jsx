import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { ArrowLeft, ImagePlus, Save, UserRound } from "lucide-react";
import { getMyProfile, updateMyProfile } from "../../services/community";

const fields = [
    { name: "display_name", label: "Display name", placeholder: "How should your name appear?" },
    { name: "location", label: "Location", placeholder: "City, country" },
    { name: "occupation", label: "Occupation", placeholder: "e.g. Educational writer" },
    { name: "website", label: "Website", placeholder: "https://example.com" },
];

export default function EditProfilePage() {
    const navigate = useNavigate();
    const { user } = useAuth();
    if (user && user.role === "student") return <Navigate to="/dashboard" replace />;
    const [form, setForm] = useState({ display_name: "", bio: "", location: "", occupation: "", website: "" });
    const [avatar, setAvatar] = useState(null);
    const [cover, setCover] = useState(null);
    const [avatarPreview, setAvatarPreview] = useState("");
    const [coverPreview, setCoverPreview] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        getMyProfile().then((data) => {
            setForm({ display_name: data.display_name || "", bio: data.bio || "", location: data.location || "", occupation: data.occupation || "", website: data.website || "" });
            setAvatarPreview(data.avatar || ""); setCoverPreview(data.cover_image || "");
        }).catch((err) => setError(err.response?.data?.detail || "Unable to load your profile.")).finally(() => setLoading(false));
    }, []);

    const setFile = (file, setter, previewSetter) => {
        if (!file) return;
        setter(file); previewSetter(URL.createObjectURL(file));
    };

    const handleSubmit = async (event) => {
        event.preventDefault(); setSaving(true); setError("");
        try {
            const payload = { ...form };
            if (avatar) payload.avatar = avatar;
            if (cover) payload.cover_image = cover;
            const saved = await updateMyProfile(payload);
            navigate(`/profile/${saved.username}`, { replace: true });
        } catch (err) {
            const data = err.response?.data;
            setError(typeof data === "object" ? Object.entries(data).map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(" ") : value}`).join(" · ") : "Unable to save your profile.");
        } finally { setSaving(false); }
    };

    if (loading) return <div className="mx-auto max-w-3xl px-5 py-16 text-center text-slate-500">Loading your profile...</div>;

    return <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-3xl">
            <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-800"><ArrowLeft size={16}/> Back to workspace</Link>
            <div className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
                <div><h1 className="text-2xl font-bold text-slate-950">Edit your profile</h1><p className="mt-1 text-sm text-slate-500">Update the public information people see on your EnglishNote profile.</p></div>
                {error && <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
                <form onSubmit={handleSubmit} className="mt-7 space-y-6">
                    <div><label className="mb-2 block text-sm font-semibold text-slate-700">Cover image</label><div className="relative flex h-40 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-r from-blue-950 to-indigo-700">{coverPreview && <img src={coverPreview} alt="Cover preview" className="absolute inset-0 h-full w-full object-cover"/>}<label className="relative cursor-pointer rounded-xl bg-white/95 px-4 py-2 text-sm font-semibold text-slate-800 shadow"><ImagePlus className="mr-2 inline" size={16}/>Choose cover<input type="file" accept="image/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0], setCover, setCoverPreview)}/></label></div></div>
                    <div><label className="mb-2 block text-sm font-semibold text-slate-700">Profile picture</label><div className="flex items-center gap-4">{avatarPreview ? <img src={avatarPreview} alt="Avatar preview" className="h-20 w-20 rounded-2xl object-cover"/> : <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-blue-50 text-blue-800"><UserRound size={30}/></div>}<label className="cursor-pointer rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Upload picture<input type="file" accept="image/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0], setAvatar, setAvatarPreview)}/></label></div></div>
                    <div className="grid gap-5 sm:grid-cols-2">{fields.map((field) => <div key={field.name}><label htmlFor={field.name} className="mb-2 block text-sm font-semibold text-slate-700">{field.label}</label><input id={field.name} type="text" value={form[field.name]} placeholder={field.placeholder} onChange={(e) => setForm((current) => ({ ...current, [field.name]: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"/></div>)}</div>
                    <div><label htmlFor="bio" className="mb-2 block text-sm font-semibold text-slate-700">Biography</label><textarea id="bio" rows={5} maxLength={500} value={form.bio} onChange={(e) => setForm((current) => ({ ...current, bio: e.target.value }))} placeholder="Tell readers about yourself, your interests and the work you publish..." className="w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"/><p className="mt-1 text-right text-xs text-slate-400">{form.bio.length}/500</p></div>
                    <div className="flex justify-end border-t border-slate-100 pt-5"><button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-blue-900 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"><Save size={16}/>{saving ? "Saving..." : "Save profile"}</button></div>
                </form>
            </div>
        </div>
    </div>;
}
