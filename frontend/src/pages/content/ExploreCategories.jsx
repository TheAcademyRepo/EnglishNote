import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, ArrowLeft} from "lucide-react";
import api from "../../services/api";
import discovery from "../../services/discovery";
import ExplorePostCard from "../../components/content/ExplorePostCard";

const PAGE_SIZE = 50;

function asList(data) {
    if (Array.isArray(data)) return data;
    return data?.results || [];
}

export default function ExploreCategories() {
    const [categories, setCategories] = useState([]);
    const [activeIndex, setActiveIndex] = useState(-1); // -1 is the category overview.
    const [categoryPosts, setCategoryPosts] = useState({});
    const [loadingCategories, setLoadingCategories] = useState(true);
    const [loadingPosts, setLoadingPosts] = useState(false);
    const [error, setError] = useState("");
    const touchStart = useRef(null);
    const tabRefs = useRef([]);

    const activeCategory = activeIndex >= 0 ? categories[activeIndex] : null;

    const loadCategoryPosts = useCallback(async (category) => {
        if (!category?.slug || categoryPosts[category.slug]) return;
        setLoadingPosts(true);
        setError("");
        try {
            const data = await discovery.unified({
                type: "post",
                category: category.slug,
                ordering: "newest",
                page: 1,
                page_size: PAGE_SIZE,
            });
            // The discovery endpoint combines new Posts and classic Posts for type=post.
            // It excludes blogs, notes and daily posts.
            setCategoryPosts((current) => ({
                ...current,
                [category.slug]: (data.results || []).filter((item) =>
                    ["post", "legacy_post"].includes(item.content_type)
                ),
            }));
        } catch (err) {
            setError(err.response?.data?.detail || `Unable to load posts in ${category.name}.`);
        } finally {
            setLoadingPosts(false);
        }
    }, [categoryPosts]);

    useEffect(() => {
        let alive = true;
        const loadCategories = async () => {
            setLoadingCategories(true);
            setError("");
            try {
                const response = await api.get("/categories/", { params: { ordering: "name" } });
                const rows = asList(response.data);
                if (alive) setCategories(rows);
            } catch (err) {
                if (alive) setError(err.response?.data?.detail || "Unable to load post categories.");
            } finally {
                if (alive) setLoadingCategories(false);
            }
        };
        loadCategories();
        return () => { alive = false; };
    }, []);

    useEffect(() => {
        if (activeCategory) loadCategoryPosts(activeCategory);
    }, [activeCategory, loadCategoryPosts]);

    // Populate the overview with a small preview from every category.
    useEffect(() => {
        if (activeIndex !== -1 || categories.length === 0) return;
        let alive = true;
        const missing = categories.filter((category) => !categoryPosts[category.slug]);
        if (missing.length === 0) return;
        setLoadingPosts(true);
        Promise.all(missing.map(async (category) => {
            try {
                const data = await discovery.unified({
                    type: "post",
                    category: category.slug,
                    ordering: "newest",
                    page: 1,
                    page_size: PAGE_SIZE,
                });
                return [category.slug, (data.results || []).filter((item) =>
                    ["post", "legacy_post"].includes(item.content_type)
                )];
            } catch {
                return [category.slug, []];
            }
        })).then((entries) => {
            if (alive) setCategoryPosts((current) => ({ ...current, ...Object.fromEntries(entries) }));
        }).finally(() => {
            if (alive) setLoadingPosts(false);
        });
        return () => { alive = false; };
    }, [activeIndex, categories, categoryPosts]);

    useEffect(() => {
        if (activeIndex >= 0) {
            tabRefs.current[activeIndex]?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
        }
    }, [activeIndex]);

    const showCategory = (index) => {
        setError("");
        setActiveIndex(index);
    };

    const onTouchStart = (event) => {
        touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    };

    const onTouchEnd = (event) => {
        if (!touchStart.current) return;
        const dx = event.changedTouches[0].clientX - touchStart.current.x;
        const dy = event.changedTouches[0].clientY - touchStart.current.y;
        if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.25) {
            if (dx < 0) setActiveIndex((current) => Math.min(categories.length - 1, current + 1));
            else setActiveIndex((current) => Math.max(-1, current - 1));
        }
        touchStart.current = null;
    };

    const overviewPosts = categories.reduce((all, category) => {
        const posts = categoryPosts[category.slug] || [];
        if (posts.length) all.push({ category, posts: posts.slice(0, 4) });
        return all;
    }, []);

    return (
        <main className="min-h-screen bg-[#f5f7fc] px-4 py-7 text-[#17284d] sm:px-6" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            <div className="mx-auto max-w-7xl">
                <header className="my-6">
                    <div className="mt-10"><Link to="/" className="text-sm font-semibold text-blue-700 hover:text-blue-900"> <ArrowLeft /> </Link></div>

                    {/*<p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-600">EnglishNote</p>*/}
                    <h1 className="mt-4 text-3xl font-extrabold">Explore Posts</h1>
                    {/*<p className="mt-2 max-w-2xl text-slate-600">Browse educational posts by category. Choose a category or swipe sideways to move between them.</p>*/}
                </header>

                <div className="sticky top-0 z-20 -mx-4 bg-white text-slate-700 bg-[#f5f7fc]/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
                    <div className="mx-auto flex max-w-7xl items-center gap-2">
                        <button type="button" onClick={() => showCategory(-1)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${activeIndex === -1 ? "bg-blue-900 text-white" : "bg-white text-slate-700 hover:bg-blue-50"}`}>All Categories</button>
                        <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto hide-scrollbar scrollbar-hide" aria-label="Post categories">
                            {categories.map((category, index) => (
                                <button key={category.id ?? category.slug} ref={(node) => { tabRefs.current[index] = node; }} type="button" onClick={() => showCategory(index)} aria-pressed={activeIndex === index} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${activeIndex === index ? "bg-blue-900 text-white" : "bg-white text-slate-700 hover:bg-blue-50"}`}>
                                    {category.name}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {loadingCategories && <p className="py-12 text-center text-slate-500">Loading categories...</p>}
                {error && <div role="alert" className="my-5 rounded-xl bg-red-50 p-4 text-red-700">{error}</div>}

                {!loadingCategories && categories.length === 0 && !error && (
                    <div className="mt-8 rounded-2xl bg-white p-10 text-center text-slate-600">No post categories have been created yet.</div>
                )}

                {!loadingCategories && categories.length > 0 && activeIndex === -1 && (
                    <section className="mt-8 space-y-10">
                        <div className="flex items-center justify-between gap-3">
                            {/*<div><h2 className="text-2xl font-bold">Browse by category</h2><p className="mt-1 text-sm text-slate-500">Each section contains posts from that category only.</p></div>
                            <span className="hidden text-sm text-slate-500 sm:block">{categories.length} categories</span>*/}
                        </div>
                        {overviewPosts.map(({ category, posts }) => (
                            <section key={category.slug}>
                                <div className="mb-4 flex items-center justify-between gap-3">
                                    <h3 className="text-xl font-bold">{category.name}</h3>
                                    <button type="button" onClick={() => showCategory(categories.findIndex((item) => item.slug === category.slug))} className="text-sm font-semibold text-blue-700 hover:text-blue-900">View category <ChevronRight className="inline" size={16} /></button>
                                </div>
                                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{posts.map((item) => <ExplorePostCard key={item.id} item={item} />)}</div>
                            </section>
                        ))}
                        {overviewPosts.length === 0 && (
                            <div className="rounded-2xl bg-white p-10 text-center"><h3 className="text-lg font-bold">No published posts yet</h3><p className="mt-2 text-slate-500">Posts will appear here when they are published under a category.</p></div>
                        )}
                    </section>
                )}

                {!loadingCategories && activeCategory && (
                    <section className="mt-8">
                        <div className="mb-6 flex items-center justify-between gap-3">
                            <div><p className="text-sm font-semibold text-blue-600">POST CATEGORY</p><h2 className="mt-1 text-2xl font-bold">{activeCategory.name}</h2></div>
                            <div className="flex gap-2">
                                <button type="button" disabled={activeIndex <= 0} onClick={() => showCategory(activeIndex - 1)} aria-label="Previous category" className="rounded-full border bg-white p-2 disabled:opacity-40"><ChevronLeft size={20} /></button>
                                <button type="button" disabled={activeIndex >= categories.length - 1} onClick={() => showCategory(activeIndex + 1)} aria-label="Next category" className="rounded-full border bg-white p-2 disabled:opacity-40"><ChevronRight size={20} /></button>
                            </div>
                        </div>
                        {loadingPosts && !categoryPosts[activeCategory.slug] && <p className="py-12 text-center text-slate-500">Loading {activeCategory.name} posts...</p>}
                        {!loadingPosts && categoryPosts[activeCategory.slug]?.length === 0 && <div className="rounded-2xl bg-white p-10 text-center"><h3 className="text-lg font-bold">No posts in this category yet</h3><p className="mt-2 text-slate-500">Published posts assigned to {activeCategory.name} will appear here.</p></div>}
                        {!!categoryPosts[activeCategory.slug]?.length && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{categoryPosts[activeCategory.slug].map((item) => <ExplorePostCard key={item.id} item={item} />)}</div>}
                    </section>
                )}
                {/*<div className="mt-10 text-center"><Link to="/" className="text-sm font-semibold text-blue-700 hover:text-blue-900">Back to Home</Link></div>*/}
            </div>
        </main>
    );
}
