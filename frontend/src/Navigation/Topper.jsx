import { NavLink } from "react-router-dom";

import {
    Home,
    Search,
    LayoutDashboard,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function Topper() {
    const { isAuthenticated } = useAuth();

    const links = [
        {
            name: "Home",
            path: "/",
            icon: Home,
        },
        {
            name: "Explore",
            path: "/explore",
            icon: Search,
        },
        ...(isAuthenticated
            ? [
                {
                    name: "Dashboard",
                    path: "/dashboard",
                    icon: LayoutDashboard,
                },
            ]
            : []),
    ];

    return (
        <nav className="fixed bottom-4 left-4 right-4 z-40 md:hidden">

            <div className="glass bg-white/90 shadow-xl rounded-2xl flex justify-around items-center p-3">

                {links.map((item) => {
                    const Icon = item.icon;

                    return (
                        <NavLink
                            key={item.name}
                            to={item.path}
                            className={({ isActive }) =>
                                `flex flex-col items-center gap-1 text-xs ${
                                    isActive
                                        ? "text-blue-900 font-bold"
                                        : "text-gray-500"
                                }`
                            }
                        >

                            <Icon size={23} />

                            {item.name}

                        </NavLink>
                    );
                })}

            </div>

        </nav>
    );
}