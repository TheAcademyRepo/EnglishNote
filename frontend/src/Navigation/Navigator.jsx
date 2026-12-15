import { useState } from "react";
import {
    Link,
    useNavigate,
} from "react-router-dom";

import {
    X,
    Menu,
    Home,
    BookOpen,
    Users,
    LayoutDashboard,
    LogIn,
    UserPlus,
    Lock,
    LogOut,
    Compass,
    Newspaper,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function Navigator() {
    const [open, setOpen] = useState(false);

    const {
        user,
        loading,
        isAuthenticated,
        logout,
    } = useAuth();

    const navigate = useNavigate();

    const closeMenu = () => setOpen(false);

    const handleLogout = async () => {
        try {
            await logout();
        } finally {
            closeMenu();
            navigate("/login", { replace: true });
        }
    };

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Open navigation menu"
                className="text-white p-2 rounded-lg hover:bg-white/10"
            >
                <Menu size={30} />
            </button>

            {open && (
                <div className="fixed inset-0 z-[10000]">

                    <button
                        type="button"
                        aria-label="Close navigation"
                        onClick={closeMenu}
                        className="absolute inset-0 bg-black/50"
                    />

                    <aside className="relative bg-blue-950 text-white w-[85%] max-w-sm h-full p-6 shadow-2xl overflow-y-auto">

                        <div className="flex justify-between items-center mb-10">

                            <div>
                                <h2 className="text-2xl font-bold">
                                    EnglishNote
                                </h2>

                                <p className="text-blue-200 text-sm">
                                    Learn. Read. Grow.
                                </p>
                            </div>

                            <button
                                onClick={closeMenu}
                                aria-label="Close menu"
                                className="p-2 rounded-lg hover:bg-white/10"
                            >
                                <X size={25} />
                            </button>

                        </div>

                        <div className="border-b border-white/20 pb-6 mb-6">

                            {loading ? (
                                <p>Loading account...</p>
                            ) : isAuthenticated ? (
                                <>
                                    <p className="font-bold text-lg">
                                        {user?.username}
                                    </p>

                                    <p className="text-sm text-blue-200 break-all">
                                        {user?.email}
                                    </p>

                                    <span className="inline-block mt-3 bg-blue-800 px-3 py-1 rounded-full text-sm capitalize">
                                        {user?.role?.replaceAll("_", " ")}
                                    </span>
                                </>
                            ) : (
                                <>
                                    <p className="font-bold text-lg">
                                        Welcome, Guest
                                    </p>

                                    <p className="text-sm text-blue-200">
                                        Explore EnglishNote.
                                    </p>
                                </>
                            )}

                        </div>

                        <nav>
                            <ul className="space-y-5">

                                {/* Home */}
                                <li>
                                    <Link
                                        to="/"
                                        onClick={closeMenu}
                                        className="flex items-center gap-4 hover:text-blue-300"
                                    >
                                        <Home size={21} />
                                        Home
                                    </Link>
                                </li>

                                {/* Explore Content */}
                                <li>
                                    <Link
                                        to="/explore"
                                        onClick={closeMenu}
                                        className="flex items-center gap-4 hover:text-blue-300"
                                    >
                                        <BookOpen size={21} />
                                        Explore Content
                                    </Link>
                                </li>

                                {/* DailyPosts feed */}
                                <li>
                                    <Link
                                        to="/daily-posts"
                                        onClick={closeMenu}
                                        className="flex items-center gap-4 hover:text-blue-300"
                                    >
                                        <Newspaper size={21} />
                                        DailyPosts
                                    </Link>
                                </li>

                                {/* Explore Categories */}
                                <li>
                                    <Link
                                        to="/explore/categories"
                                        onClick={closeMenu}
                                        className="flex items-center gap-4 hover:text-blue-300"
                                    >
                                        <Compass size={21} />
                                        Explore Categories
                                    </Link>
                                </li>

                                {/* People */}
                                <li>
                                    <Link
                                        to="/people"
                                        onClick={closeMenu}
                                        className="flex items-center gap-4 hover:text-blue-300"
                                    >
                                        <Users size={21} />
                                        People
                                    </Link>
                                </li>

                                {/* Authenticated Navigation */}
                                {isAuthenticated && (
                                    <>
                                        <li>
                                            <Link
                                                to="/dashboard"
                                                onClick={closeMenu}
                                                className="flex items-center gap-4 hover:text-blue-300"
                                            >
                                                <LayoutDashboard size={21} />
                                                Dashboard
                                            </Link>
                                        </li>

                                        <li>
                                            <Link
                                                to="/change-password"
                                                onClick={closeMenu}
                                                className="flex items-center gap-4 hover:text-blue-300"
                                            >
                                                <Lock size={21} />
                                                Change Password
                                            </Link>
                                        </li>
                                    </>
                                )}

                                {/* Guest Navigation */}
                                {!isAuthenticated && (
                                    <>
                                        <li>
                                            <Link
                                                to="/login"
                                                onClick={closeMenu}
                                                className="flex items-center gap-4 hover:text-blue-300"
                                            >
                                                <LogIn size={21} />
                                                Login
                                            </Link>
                                        </li>

                                        <li>
                                            <Link
                                                to="/register"
                                                onClick={closeMenu}
                                                className="flex items-center gap-4 hover:text-blue-300"
                                            >
                                                <UserPlus size={21} />
                                                Create Account
                                            </Link>
                                        </li>
                                    </>
                                )}

                                {/* Logout */}
                                {isAuthenticated && (
                                    <li>
                                        <button
                                            onClick={handleLogout}
                                            className="flex items-center gap-4 text-red-300 hover:text-red-200"
                                        >
                                            <LogOut size={21} />
                                            Logout
                                        </button>
                                    </li>
                                )}

                            </ul>
                        </nav>

                    </aside>
                </div>
            )}
        </>
    );
}