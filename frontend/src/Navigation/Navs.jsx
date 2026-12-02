import { NavLink } from "react-router-dom";

import {
    Home,
    BookOpen,
    Compass,
} from "lucide-react";

export default function Navs() {
    const links = [
        {
            name: "Home",
            path: "/",
            icon: Home,
        },
        {
            name: "Explore",
            path: "/explore",
            icon: Compass,
        },
        {
            name: "Learning",
            path: "/explore",
            icon: BookOpen,
        },
    ];

    return (
        <nav className="flex flex-wrap items-center justify-center gap-3 py-5">

            {links.map((item) => {
                const Icon = item.icon;

                return (
                    <NavLink
                        key={item.name}
                        to={item.path}
                        className={({ isActive }) =>
                            `flex items-center gap-2 px-5 py-3 rounded-xl transition ${
                                isActive
                                    ? "bg-blue-900 text-white"
                                    : "bg-blue-50 text-blue-900 hover:bg-blue-100"
                            }`
                        }
                    >

                        <Icon size={20} />

                        <span className="font-medium">
                            {item.name}
                        </span>

                    </NavLink>
                );
            })}

        </nav>
    );
}