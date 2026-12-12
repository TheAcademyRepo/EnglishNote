import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";

import {
    BookOpen,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    LogOut,
    Menu,
    Search,
    Settings,
    ShieldCheck,
    X,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import NotificationBell from "../notifications/NotificationBell";

const roleLabels = {
    contributor: "Contributor",
    author: "Author",
    editor: "Editor",
    administrator: "Administrator",
    super_administrator: "Super Administrator",
};

function getInitials(user) {
    const name = [user?.first_name, user?.last_name]
        .filter(Boolean)
        .join(" ");

    const value = name || user?.username || user?.email || "EN";

    return value.slice(0, 2).toUpperCase();
}

function SidebarItem({ item, collapsed, onNavigate }) {
    const Icon = item.icon || BookOpen;

    return (
        <NavLink
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
                `group flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                        ? "bg-indigo-500 text-white shadow-lg shadow-indigo-950/20"
                        : "text-slate-300 hover:bg-white/10 hover:text-white"
                } ${collapsed ? "justify-center" : ""}`
            }
        >
            <Icon size={19} className="shrink-0" />

            {!collapsed && (
                <span className="min-w-0 flex-1 truncate">
                    {item.label}
                </span>
            )}

            {!collapsed && item.badge > 0 && (
                <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white">
                    {item.badge > 99 ? "99+" : item.badge}
                </span>
            )}
        </NavLink>
    );
}

export default function DashboardLayout({
    title = "Dashboard",
    subtitle = "Your EnglishNote workspace",
    navigation = [],
    children,
    actions,
}) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const [mobileOpen, setMobileOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);

    const role = user?.role || "student";
    const roleLabel = roleLabels[role] || "Member";

    // Hide the shared sidebar for all Author pages.
    const hideSidebar = role === "author";

    const displayName =
        [user?.first_name, user?.last_name]
            .filter(Boolean)
            .join(" ") ||
        user?.username ||
        user?.email ||
        "EnglishNote Member";

    const handleLogout = async () => {
        setProfileOpen(false);

        try {
            await logout();
        } finally {
            navigate("/login", { replace: true });
        }
    };

    const closeMobile = () => setMobileOpen(false);

    return (
        <div className="en-dashboard min-h-screen bg-slate-50 text-slate-900">

            {/* Mobile sidebar overlay */}
            {!hideSidebar && mobileOpen && (
                <button
                    type="button"
                    aria-label="Close navigation"
                    className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
                    onClick={closeMobile}
                />
            )}

            {/* Dashboard sidebar */}
            {!hideSidebar && (
                <aside
                    className={`en-sidebar fixed inset-y-0 left-0 z-50 flex flex-col bg-[#111827] text-white transition-all duration-300 ${
                        mobileOpen
                            ? "translate-x-0"
                            : "-translate-x-full lg:translate-x-0"
                    } ${collapsed ? "w-[88px]" : "w-[276px]"}`}
                >
                    {/* Brand */}
                    <div
                        className={`flex h-[76px] shrink-0 items-center border-b border-white/10 ${
                            collapsed
                                ? "justify-center px-3"
                                : "justify-between px-5"
                        }`}
                    >
                        <Link
                            to="/dashboard"
                            onClick={closeMobile}
                            className="flex min-w-0 items-center gap-3"
                        >
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-lg shadow-indigo-950/30">
                                <BookOpen size={22} />
                            </span>

                            {!collapsed && (
                                <span className="min-w-0">
                                    <span className="block truncate text-base font-bold tracking-tight">
                                        EnglishNote
                                    </span>

                                    <span className="block text-[10px] font-medium uppercase tracking-[0.18em] text-slate-400">
                                        Learning platform
                                    </span>
                                </span>
                            )}
                        </Link>

                        <button
                            type="button"
                            onClick={closeMobile}
                            className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
                            aria-label="Close sidebar"
                        >
                            <X size={19} />
                        </button>
                    </div>

                    {/* User information */}
                    <div
                        className={`border-b border-white/10 py-4 ${
                            collapsed ? "px-3" : "px-5"
                        }`}
                    >
                        <div
                            className={`flex items-center gap-3 rounded-xl bg-white/[0.06] p-3 ${
                                collapsed ? "justify-center" : ""
                            }`}
                        >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-400/20 text-xs font-bold text-indigo-200 ring-1 ring-indigo-300/20">
                                {getInitials(user)}
                            </div>

                            {!collapsed && (
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-white">
                                        {displayName}
                                    </p>

                                    <p className="mt-0.5 truncate text-xs text-slate-400">
                                        {roleLabel}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Navigation */}
                    <nav className="scrollbar min-h-0 flex-1 overflow-y-auto px-3 py-5">
                        {navigation.map((group, index) => (
                            <div
                                key={group.label || index}
                                className={index ? "mt-7" : ""}
                            >
                                {!collapsed && group.label && (
                                    <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
                                        {group.label}
                                    </p>
                                )}

                                <div className="space-y-1.5">
                                    {(group.items || []).map((item) => (
                                        <SidebarItem
                                            key={item.to}
                                            item={item}
                                            collapsed={collapsed}
                                            onNavigate={closeMobile}
                                        />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </nav>

                    {/* Sidebar footer */}
                    <div className="shrink-0 border-t border-white/10 p-3">
                        <Link
                            to="/change-password"
                            onClick={closeMobile}
                            title={
                                collapsed
                                    ? "Account security"
                                    : undefined
                            }
                            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white ${
                                collapsed ? "justify-center" : ""
                            }`}
                        >
                            <Settings size={18} />

                            {!collapsed && (
                                <span>Account security</span>
                            )}
                        </Link>

                        <button
                            type="button"
                            onClick={handleLogout}
                            title={collapsed ? "Sign out" : undefined}
                            className={`mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-rose-300 transition hover:bg-rose-500/10 hover:text-rose-200 ${
                                collapsed ? "justify-center" : ""
                            }`}
                        >
                            <LogOut size={18} />

                            {!collapsed && <span>Sign out</span>}
                        </button>

                        <button
                            type="button"
                            onClick={() =>
                                setCollapsed((value) => !value)
                            }
                            className="mt-3 hidden w-full items-center justify-center rounded-lg border border-white/10 py-2 text-slate-400 transition hover:bg-white/10 hover:text-white lg:flex"
                            aria-label={
                                collapsed
                                    ? "Expand sidebar"
                                    : "Collapse sidebar"
                            }
                        >
                            {collapsed ? (
                                <ChevronRight size={17} />
                            ) : (
                                <span className="flex items-center gap-2 text-xs">
                                    <ChevronLeft size={16} />
                                    Collapse sidebar
                                </span>
                            )}
                        </button>
                    </div>
                </aside>
            )}

            {/* Main dashboard */}
            <div
                className={`min-h-screen min-w-0 transition-[padding] duration-300 ${
                    hideSidebar
                        ? ""
                        : collapsed
                            ? "lg:pl-[88px]"
                            : "lg:pl-[276px]"
                }`}
            >
                {/* Header */}
                <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
                    <div className="flex h-[76px] items-center justify-between gap-4 px-4 sm:px-6 xl:px-9">

                        <div className="flex min-w-0 items-center gap-3">

                            {!hideSidebar && (
                                <button
                                    type="button"
                                    onClick={() => setMobileOpen(true)}
                                    className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 lg:hidden"
                                    aria-label="Open navigation"
                                >
                                    <Menu size={19} />
                                </button>
                            )}

                            <div className="min-w-0">
                                <div className="mb-0.5 hidden items-center gap-2 text-[11px] font-medium text-slate-400 sm:flex">
                                    <ShieldCheck size={13} />

                                    <span>{roleLabel} workspace</span>

                                    <span>/</span>

                                    <span className="text-slate-500">
                                        {title}
                                    </span>
                                </div>

                                <h1 className="truncate text-base font-bold text-slate-900 sm:text-lg">
                                    {title}
                                </h1>
                            </div>
                        </div>

                        {/* Header actions */}
                        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                            <Link
                                to="/search"
                                aria-label="Search EnglishNote"
                                className="hidden rounded-xl border border-slate-200 p-2.5 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 sm:inline-flex"
                            >
                                <Search size={18} />
                            </Link>

                            <NotificationBell />

                            {/* Profile */}
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setProfileOpen((value) => !value)
                                    }
                                    className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-slate-100"
                                    aria-expanded={profileOpen}
                                >
                                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                                        {getInitials(user)}
                                    </span>

                                    <span className="hidden max-w-[150px] text-left sm:block">
                                        <span className="block truncate text-xs font-semibold text-slate-800">
                                            {displayName}
                                        </span>

                                        <span className="block text-[10px] text-slate-500">
                                            {roleLabel}
                                        </span>
                                    </span>

                                    <ChevronDown
                                        size={15}
                                        className="hidden text-slate-400 sm:block"
                                    />
                                </button>

                                {profileOpen && (
                                    <>
                                        <button
                                            type="button"
                                            aria-label="Close profile menu"
                                            className="fixed inset-0 z-40 cursor-default"
                                            onClick={() =>
                                                setProfileOpen(false)
                                            }
                                        />

                                        <div className="absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                                            <div className="border-b border-slate-100 px-3 py-2">
                                                <p className="truncate text-sm font-semibold text-slate-800">
                                                    {displayName}
                                                </p>

                                                <p className="truncate text-xs text-slate-500">
                                                    {user?.email}
                                                </p>
                                            </div>

                                            {user?.username && role !== "student" && (
                                                <Link
                                                    to={`/profile/${user.username}`}
                                                    onClick={() => setProfileOpen(false)}
                                                    className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
                                                >
                                                    <BookOpen size={16} />
                                                    Public profile
                                                </Link>
                                            )}

                                            {user?.username && role !== "student" && (
                                                <Link
                                                    to="/profile/edit"
                                                    onClick={() => setProfileOpen(false)}
                                                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
                                                >
                                                    <Settings size={16} />
                                                    Edit profile
                                                </Link>
                                            )}

                                            <Link
                                                to="/change-password"
                                                onClick={() =>
                                                    setProfileOpen(false)
                                                }
                                                className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
                                            >
                                                <Settings size={16} />
                                                Account security
                                            </Link>

                                            <button
                                                type="button"
                                                onClick={handleLogout}
                                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
                                            >
                                                <LogOut size={16} />
                                                Sign out
                                            </button>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </header>

                {/* Page content */}
                <main className="mx-auto w-full max-w-[1600px] px-4 py-7 sm:px-6 xl:px-9 xl:py-9">
                    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <p className="text-sm text-slate-500">
                                {subtitle}
                            </p>
                        </div>

                        {actions && (
                            <div className="flex items-center gap-2">
                                {actions}
                            </div>
                        )}
                    </div>

                    {children}
                </main>

                {/* Footer */}
                <footer className="border-t border-slate-200 bg-white px-6 py-4 text-center text-xs text-slate-400">
                    © {new Date().getFullYear()} EnglishNote. Learn. Read. Grow.
                </footer>
            </div>
        </div>
    );
}
