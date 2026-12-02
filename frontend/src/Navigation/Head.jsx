import { Link } from "react-router-dom";

import {
    Home,
    BookOpen,
    Compass,
} from "lucide-react";

export default function Head() {
    return (
        <div className="max-w-7xl mx-auto px-5 py-5">

            <div className="flex flex-wrap items-center gap-4">

                <Link
                    to="/"
                    className="flex items-center gap-2 bg-blue-900 text-white px-5 py-3 rounded-xl"
                >
                    <Home size={19} />
                    Home
                </Link>

                <Link
                    to="/explore"
                    className="flex items-center gap-2 bg-blue-50 text-blue-900 px-5 py-3 rounded-xl"
                >
                    <Compass size={19} />
                    Explore
                </Link>

                <Link
                    to="/explore"
                    className="flex items-center gap-2 bg-blue-50 text-blue-900 px-5 py-3 rounded-xl"
                >
                    <BookOpen size={19} />
                    Learning Content
                </Link>

            </div>

        </div>
    );
}