import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Compass, RefreshCw } from "lucide-react";
import discovery from "../../services/discovery";
import UnifiedContentCard from "../../components/content/UnifiedContentCard";

const PAGE_SIZE = 12;

export default function ExploreCategoriesPage() {
    const [categories, setCategories] = useState([]);
    const [activeIndex, setActiveIndex] = useState(0);
    const [items, setItems] = useState([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [loadingCategories, setLoadingCategories] = useState(true);
    const [loadingFeed, setLoadingFeed] = useState(true);
    const [error, setError] = useState("");
    const [categoryError, setCategoryError] = useState("");
    const touchStart = useRef(null);
    const tabRefs = useRef([]);

    const activeCategory = activeIndex === 0 ? null : categories[activeIndex - 1];

    useEffect(() => {
        let cancelled = false;
        async function loadCategories() {
            setLoadingCategories(true);
            setCategoryError("");
            try {
                const data = await discovery.getFilters();
                if (!cancelled) setCategories(Array.isArray(data.categories) ? data.categories : []);
            } catch (err) {
                if (!cancelled) setCategoryError(err.response?.data?.detail || "We couldn't load categories. Please try again.");
            } finally {
                if (!cancelled) setLoadingCategories(false);
            }
        }
        loadCategories();
        return () => { cancelled = true; };
    }, []);

    const loadFeed = useCallback(async (selectedIndex, selectedPage, append = false) => {
        setLoadingFeed(true);
        setError("");
        try {
            const selectedCategory = selectedIndex === 0 ? null : categories[selectedIndex - 1];
            const params = { page: selectedPage, page_size: PAGE_SIZE, ordering: "newest" };
            if (selectedCategory?.slug) params.category = selectedCategory.slug;
            else params.categories_only = 1;
            const data = await discovery.unified(params);
            setItems((current) => append ? [...current, ...(data.results || [])] : (data.results || []));
            setPage(data.page || selectedPage);
            setTotalPages(data.total_pages || 1);
            setTotalCount(data.count || 0);
        } catch (err) {
            setError(err.response?.data?.detail || "Unable to load posts for this view.");
            if (!append) setItems([]);
        } finally {
            setLoadingFeed(false);
        }
    }, [categories]);

    useEffect(() => {
        if (!loadingCategories) loadFeed(activeIndex, 1, false);
    }, [activeIndex, loadingCategories, loadFeed]);

    useEffect(() => {
        tabRefs.current[activeIndex]?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }, [activeIndex]);

    const selectCategory = (index) => {
        if (index < 0 || index > categories.length || index === activeIndex) return;
        setActiveIndex(index);
        setPage(1);
    };

    const onTouchStart = (event) => { touchStart.current = event.touches[0]?.clientX ?? null; };
    const onTouchEnd = (event) => {
        if (touchStart.current === null) return;
        const delta = event.changedTouches[0].clientX - touchStart.current;
        if (Math.abs(delta) > 65) selectCategory(activeIndex + (delta < 0 ? 1 : -1));
        touchStart.current = null;
    };

    const retry = () => loadFeed(activeIndex, 1, false);

    return (
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <header className="mb-6">
                <div className="flex items-center gap-3">
                    <span className="rounded-2xl bg-blue-100 p-3 text-blue-800"><Compass size={25} /></span>
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">EnglishNote discovery</p>
                        <h1 className="text-3xl font-bold text-slate-900">Explore Categories</h1>
                    </div>
                </div>
                <p className="mt-3 max-w-2xl text-slate-600">Explore educational posts by category. Choose a category or swipe left and right to move between feeds.</p>
            </header>

            <section className="sticky top-0 z-20 -mx-4 border-y border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:px-3">
                <div className="flex items-center gap-2">
                    <button type="button" onClick={() => selectCategory(activeIndex - 1)} disabled={activeIndex === 0} aria-label="Previous category" className="hidden shrink-0 rounded-full border p-2 text-slate-700 disabled:opacity-30 sm:block"><ChevronLeft size={18} /></button>
                    <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto scrollbar-none" role="tablist" aria-label="Post categories">
                        {[{ id: "all", name: "All Categories" }, ...categories].map((category, index) => (
                            <button
                                key={category.id ?? category.slug}
                                ref={(node) => { tabRefs.current[index] = node; }}
                                type="button"
                                role="tab"
                                aria-selected={activeIndex === index}
                                onClick={() => selectCategory(index)}
                                className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${activeIndex === index ? "bg-blue-900 text-white shadow" : "bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-900"}`}
                            >{category.name}</button>
                        ))}
                    </div>
                    <button type="button" onClick={() => selectCategory(activeIndex + 1)} disabled={activeIndex >= categories.length} aria-label="Next category" className="hidden shrink-0 rounded-full border p-2 text-slate-700 disabled:opacity-30 sm:block"><ChevronRight size={18} /></button>
                </div>
                {loadingCategories && <p className="px-2 pt-2 text-xs text-slate-500">Loading categories…</p>}
                {categoryError && <div className="px-2 pt-2 text-sm text-red-600">{categoryError} <button className="font-semibold underline" onClick={() => window.location.reload()}>Retry</button></div>}
            </section>

            <section className="mt-7" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
                <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900">{activeCategory?.name || "All Categories"}</h2>
                        <p className="mt-1 text-sm text-slate-500">{totalCount.toLocaleString()} published item{totalCount === 1 ? "" : "s"}</p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500"><span>{activeIndex + 1} of {categories.length + 1}</span><span className="hidden sm:inline">· Swipe to change category</span></div>
                </div>

                {loadingFeed && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3, 4, 5, 6].map((n) => <div key={n} className="h-72 animate-pulse rounded-2xl bg-slate-100" />)}</div>}
                {!loadingFeed && error && <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">{error}<button onClick={retry} className="ml-3 inline-flex items-center gap-2 font-semibold underline"><RefreshCw size={15} /> Try again</button></div>}
                {!loadingFeed && !error && items.length === 0 && <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-16 text-center"><h3 className="text-xl font-semibold text-slate-800">No published posts here yet</h3><p className="mt-2 text-slate-500">Try another category or come back later.</p></div>}
                {!error && items.length > 0 && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map((item) => <UnifiedContentCard key={`${item.source}-${item.id}`} item={item} />)}</div>}

                {!loadingFeed && !error && totalPages > page && <div className="mt-8 text-center"><button onClick={() => loadFeed(activeIndex, page + 1, true)} className="rounded-xl bg-blue-900 px-6 py-3 font-semibold text-white hover:bg-blue-800">Load more posts</button></div>}
                {!loadingFeed && !error && totalPages > 1 && <p className="mt-4 text-center text-xs text-slate-400">Showing {items.length} of {totalCount} posts</p>}
            </section>
        </main>
    );
}
