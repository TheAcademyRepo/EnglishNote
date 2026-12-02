import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import notifications from "../../services/notifications";

export default function NotificationBell() {
    const { isAuthenticated } = useAuth();
    const [unreadCount, setUnreadCount] = useState(0);

    useEffect(() => {
        if (!isAuthenticated) {
            setUnreadCount(0);
            return undefined;
        }

        let active = true;
        const loadCount = async () => {
            try {
                const data = await notifications.getUnreadCount();
                if (active) setUnreadCount(data.unread_count || 0);
            } catch {
                // A failed badge refresh should not interrupt dashboard navigation.
            }
        };

        loadCount();
        const timer = window.setInterval(loadCount, 60000);
        return () => {
            active = false;
            window.clearInterval(timer);
        };
    }, [isAuthenticated]);

    if (!isAuthenticated) return null;

    return (
        <Link
            to="/dashboard/notifications"
            aria-label={`Open notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
            title="Notifications"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
        >
            <Bell size={19} />
            {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                </span>
            )}
        </Link>
    );
}
