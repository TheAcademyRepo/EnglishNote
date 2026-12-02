import SearchBar from "../../components/content/SearchBar";

import TrendingContent from "../../components/content/TrendingContent";

import UnifiedContentExplorer from "../../components/content/UnifiedContentExplorer";


export default function PublicContent() {

    return (

        <main className="mx-auto max-w-7xl px-5 py-10">

            <header className="mb-10">

                <h1 className="mb-3 text-3xl font-bold">
                    Explore EnglishNote
                </h1>

                <p className="mb-6 text-gray-500">
                    Discover educational articles, learning notes,
                    daily posts and other resources.
                </p>

                <SearchBar />

            </header>


            <TrendingContent />


            <section className="mt-14">

                <UnifiedContentExplorer />

            </section>

        </main>

    );

}