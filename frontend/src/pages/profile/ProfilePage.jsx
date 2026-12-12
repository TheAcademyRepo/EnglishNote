import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowUpRight, BookOpen, CalendarDays, Eye, FileText, MapPin, Pencil, Users, UserPlus, UserCheck, Globe, BriefcaseBusiness } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { getPublicProfile, getProfileStatistics, getProfileContent, toggleFollow } from "../../services/community";

const STAFF_ROLES = ["contributor", "author", "editor", "administrator", "super_administrator"];
const roleNames = { contributor: "Contributor", author: "Author", editor: "Editor", administrator: "Administrator", super_administrator: "Super Administrator" };
const absolute = (value) => value?.startsWith("http") ? value : value ? `${import.meta.env.VITE_API_BASE_URL?.replace(/\/api\/?$/, "") || "http://127.0.0.1:8000"}${value}` : "";

function Stat({ icon: Icon, label, value }) {
    return <div className="rounded-2xl border border-slate-200 bg-white p-4"><div className="flex items-center gap-2 text-sm text-slate-500"><Icon size={16}/>{label}</div><p className="mt-2 text-2xl font-bold text-slate-900">{Number(value || 0).toLocaleString()}</p></div>;
}

export default function ProfilePage() {
    const { username } = useParams();
    const { user } = useAuth();
    const [profile, setProfile] = useState(null);
    const [stats, setStats] = useState(null);
    const [content, setContent] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [following, setFollowing] = useState(false);
    const [followBusy, setFollowBusy] = useState(false);

    const isOwner = Boolean(user?.username && user.username === username);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError("");
        Promise.all([getPublicProfile(username), getProfileStatistics(username), getProfileContent(username)])
            .then(([p, s, items]) => {
                if (!active) return;
                if (!STAFF_ROLES.includes(p.role)) throw new Error("This profile is not available.");
                setProfile(p); setStats(s); setContent(items); setFollowing(Boolean(p.is_following));
            })
            .catch((err) => { if (active) setError(err.response?.data?.detail || err.message || "Unable to load this profile."); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [username]);

    const handleFollow = async () => {
        if (!user) { window.location.href = "/login"; return; }
        setFollowBusy(true);
        try {
            const result = await toggleFollow(username);
            setFollowing(result.is_following);
            setStats((current) => current ? { ...current, followers: Math.max(0, (current.followers || 0) + (result.is_following ? 1 : -1)) } : current);
        } catch (err) { setError(err.response?.data?.error || "Unable to update follow status."); }
        finally { setFollowBusy(false); }
    };

    if (loading) return <div className="mx-auto max-w-6xl px-5 py-16 text-center text-slate-500">Loading profile...</div>;
    if (error || !profile) return <div className="mx-auto max-w-3xl px-5 py-20 text-center"><h1 className="text-2xl font-bold text-slate-900">Profile unavailable</h1><p className="mt-2 text-slate-500">{error || "This profile could not be found."}</p><Link to="/" className="mt-6 inline-flex rounded-xl bg-blue-900 px-5 py-3 text-white">Back to EnglishNote</Link></div>;

    const displayName = profile.display_name || profile.full_name || profile.username;
    const avatar = absolute(profile.avatar);
    const cover = absolute(profile.cover_image);

    return <div className="min-h-screen bg-slate-50 pb-16">
        <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
            <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                <div className="h-44 bg-gradient-to-r from-blue-950 via-blue-800 to-indigo-700 sm:h-60" style={cover ? { backgroundImage: `linear-gradient(90deg,rgba(15,23,42,.35),rgba(30,64,175,.2)),url(${cover})`, backgroundSize: "cover", backgroundPosition: "center" } : {}} />
                <div className="px-5 pb-6 sm:px-8">
                    <div className="-mt-14 flex flex-col gap-5 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
                        <div className="flex items-end gap-4">
                            {avatar ? <img src={avatar} alt={displayName} className="h-28 w-28 rounded-3xl border-4 border-white object-cover shadow-md sm:h-32 sm:w-32"/> : <div className="flex h-28 w-28 items-center justify-center rounded-3xl border-4 border-white bg-blue-100 text-3xl font-bold text-blue-900 shadow-md sm:h-32 sm:w-32">{displayName.slice(0, 1).toUpperCase()}</div>}
                            <div className="pb-1"><span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">{roleNames[profile.role] || "EnglishNote Member"}</span><h1 className="mt-2 text-2xl font-bold text-slate-950 sm:text-3xl">{displayName}</h1><p className="text-sm text-slate-500">@{profile.username}</p></div>
                        </div>
                        <div className="flex gap-2 pb-1">{isOwner ? <Link to="/profile/edit" className="inline-flex items-center gap-2 rounded-xl bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"><Pencil size={16}/> Edit profile</Link> : <button disabled={followBusy} onClick={handleFollow} className="inline-flex items-center gap-2 rounded-xl bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{following ? <UserCheck size={16}/> : <UserPlus size={16}/>}{following ? "Following" : "Follow"}</button>}</div>
                    </div>
                    {profile.bio && <p className="mt-6 max-w-3xl whitespace-pre-wrap leading-7 text-slate-700">{profile.bio}</p>}
                    <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500">
                        {profile.location && <span className="inline-flex items-center gap-1.5"><MapPin size={15}/>{profile.location}</span>}
                        {profile.occupation && <span className="inline-flex items-center gap-1.5"><BriefcaseBusiness size={15}/>{profile.occupation}</span>}
                        {profile.website && <a href={profile.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-blue-700 hover:underline"><Globe size={15}/>Website<ArrowUpRight size={13}/></a>}
                        {profile.created_at && <span className="inline-flex items-center gap-1.5"><CalendarDays size={15}/>Joined {new Date(profile.created_at).toLocaleDateString(undefined,{month:"long",year:"numeric"})}</span>}
                    </div>
                </div>
            </section>

            <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat icon={FileText} label="Published content" value={stats?.published_content}/><Stat icon={Eye} label="Total views" value={stats?.total_views}/><Stat icon={Users} label="Followers" value={stats?.followers}/><Stat icon={UserPlus} label="Following" value={stats?.following}/>
            </section>

            <section className="mt-8">
                <div className="mb-4 flex items-center justify-between"><div><h2 className="text-xl font-bold text-slate-950">Published content</h2><p className="mt-1 text-sm text-slate-500">Articles, educational posts and DailyPosts shared by {displayName}.</p></div><span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">{content.length} items</span></div>
                {content.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{content.map((item) => <Link key={`${item.content_type || item.type}-${item.id || item.slug}`} to={item.content_type === "daily" ? `/daily-posts/${item.slug}` : (item.url || `/content/${item.slug}`)} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:shadow-lg">{item.image && <img src={absolute(item.image)} alt="" className="h-44 w-full object-cover"/>}<div className="p-5"><p className="text-xs font-semibold uppercase tracking-wide text-blue-700">{(item.content_type || item.type || "content").replaceAll("_", " ")}</p><h3 className="mt-2 line-clamp-2 text-lg font-bold text-slate-900 group-hover:text-blue-800">{item.title}</h3><p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{(item.excerpt || item.summary || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ")}</p><div className="mt-4 flex items-center gap-2 text-xs text-slate-500"><Eye size={14}/>{Number(item.views || 0).toLocaleString()} views</div></div></Link>)}</div> : <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center"><BookOpen className="mx-auto text-slate-400" size={30}/><h3 className="mt-3 font-semibold text-slate-800">No published content yet</h3><p className="mt-1 text-sm text-slate-500">Published work will appear here.</p></div>}
            </section>
        </div>
    </div>;
}
