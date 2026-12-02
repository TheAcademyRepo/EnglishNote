import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";

import Navigator from "./Navigator";
import NotificationBell from "../components/notifications/NotificationBell";

export default function Header() {
    const [text, setText] = useState("");

    const navigate = useNavigate();

    const handleSearch = (e) => {
        e.preventDefault();

        const query = text.trim();

        if (!query) return;

        navigate(`/search?q=${encodeURIComponent(query)}`);
    };

    return (
        <header className="bg-blue-950 rounded-b-3xl text-white">

            <div className="max-w-7xl mx-auto px-5 pt-5">

                <div className="flex justify-between items-center gap-4">

                    <div className="flex items-center gap-4">

                        <Navigator />

                        <div>
                            <h1 className="text-2xl font-bold font-poppins">
                                EnglishNote
                            </h1>

                            <p className="text-xs text-blue-200">
                                Learn. Read. Grow.
                            </p>
                        </div>

                    </div>

                    <div className="flex items-center gap-3">

                        <NotificationBell />

                    </div>

                </div>

                <form
                    onSubmit={handleSearch}
                    className="py-8 flex items-center gap-3"
                >

                    <div className="flex items-center bg-white rounded-xl px-4 w-full">

                        <Search
                            size={22}
                            className="text-blue-900"
                        />

                        <input
                            type="search"
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            placeholder="Search articles, posts and learning resources..."
                            className="w-full h-12 px-3 text-gray-800 outline-none rounded-xl"
                        />

                    </div>

                    <button
                        type="submit"
                        className="bg-blue-700 hover:bg-blue-600 px-5 py-3 rounded-xl"
                    >
                        Search
                    </button>

                </form>

            </div>

        </header>
    );
}