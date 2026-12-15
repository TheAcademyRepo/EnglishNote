import {
    LayoutDashboard,
    Compass,
    BookOpen,
    Search,
    Bell,
    Bookmark,
    FileText,
    PlusCircle,
    Folder,
    Layers,
    ClipboardList,
    Users,
    ShieldCheck,
    BarChart3,
    Activity,
    Mail,
} from "lucide-react";

const link = (label, to, icon, end = false) => ({
    label,
    to,
    icon,
    end,
});

const group = (label, items) => ({
    label,
    items,
});

export function getDashboardNavigation(role) {
    const overview = link(
        "Overview",
        "/dashboard",
        LayoutDashboard,
        true
    );

    const notifications = link(
        "Notifications",
        "/dashboard/notifications",
        Bell
    );

    const explore = link(
        "Explore Content",
        "/explore",
        Compass
    );

    const library = link(
        "Learning Library",
        "/notes",
        BookOpen
    );

    const search = link(
        "Search",
        "/search",
        Search
    );

    switch (role) {
        case "student":
            return [
                group("Learning", [
                    overview,
                    explore,
                    library,
                    search,
                ]),

                group("My Library", [
                    link(
                        "Saved Resources",
                        "/dashboard/bookmarks/",
                        Bookmark
                    ),
                ]),

                group("Account", [
                    notifications,
                ]),
            ];

        case "contributor":
            return [
                group("Workspace", [
                    overview,

                    link(
                        "My Content",
                        "/dashboard/content/",
                        FileText
                    ),
                ]),

                group("Create Content", [
                    link(
                        "Create Article",
                        "/dashboard/articles/create",
                        PlusCircle
                    ),

                    link(
                        "Create Educational Post",
                        "/dashboard/posts/create",
                        PlusCircle
                    ),
                ]),

                group("Discover", [
                    explore,
                    search,
                ]),

                group("Account", [
                    notifications,
                ]),
            ];

        case "author":
            return [
                group("Publishing", [
                    overview,

                    link(
                        "My Content",
                        "/dashboard/content/",
                        FileText
                    ),
                ]),

                group("Create Content", [
                    link(
                        "Create Article",
                        "/dashboard/articles/create",
                        PlusCircle
                    ),

                    link(
                        "Create Educational Post",
                        "/dashboard/posts/create",
                        PlusCircle
                    ),

                    link(
                        "Create Daily Post",
                        "/dashboard/daily-posts/create",
                        PlusCircle
                    ),

                    link(
                        "Create Note",
                        "/dashboard/notes/create",
                        PlusCircle
                    ),
                ]),

                group("Learning Structure", [
                    link(
                        "Manage Subjects",
                        "/dashboard/subjects/",
                        Layers
                    ),

                    link(
                        "Manage Topics",
                        "/dashboard/topics/",
                        Folder
                    ),

                    link(
                        "Create Subject",
                        "/dashboard/subjects/create",
                        PlusCircle
                    ),

                    link(
                        "Create Topic",
                        "/dashboard/topics/create",
                        PlusCircle
                    ),
                ]),

                group("Discover", [
                    explore,
                    library,
                ]),

                group("Account", [
                    notifications,
                ]),
            ];

        case "editor":
            return [
                group("Editorial", [
                    overview,

                    link(
                        "Review Queue",
                        "/dashboard",
                        ClipboardList
                    ),
                ]),

                group("Learning Structure", [
                    link(
                        "Manage Subjects",
                        "/dashboard/subjects/",
                        Layers
                    ),

                    link(
                        "Manage Topics",
                        "/dashboard/topics/",
                        Folder
                    ),

                    link(
                        "Create Subject",
                        "/dashboard/subjects/create",
                        PlusCircle
                    ),

                    link(
                        "Create Topic",
                        "/dashboard/topics/create",
                        PlusCircle
                    ),

                    link(
                        "Create Note",
                        "/dashboard/notes/create",
                        PlusCircle
                    ),
                ]),

                group("Discover", [
                    explore,
                    library,
                ]),

                group("Account", [
                    notifications,
                ]),
            ];

        case "administrator":
            return [
                group("Administration", [
                    overview,

                    link(
                        "User Management",
                        "/dashboard",
                        Users
                    ),

                    link(
                        "Staff Invitations",
                        "/dashboard",
                        Mail
                    ),
                ]),

                group("Content Management", [
                    link(
                        "All Content",
                        "/dashboard/content/",
                        FileText
                    ),

                    link(
                        "Manage Categories",
                        "/dashboard/categories/",
                        Folder
                    ),

                    link(
                        "Manage Subjects",
                        "/dashboard/subjects/",
                        Layers
                    ),

                    link(
                        "Manage Topics",
                        "/dashboard/topics/",
                        BookOpen
                    ),
                ]),

                group("Create Content", [
                    link(
                        "Create Article",
                        "/dashboard/articles/create",
                        PlusCircle
                    ),

                    link(
                        "Create Educational Post",
                        "/dashboard/posts/create",
                        PlusCircle
                    ),

                    link(
                        "Create Daily Post",
                        "/dashboard/daily-posts/create",
                        PlusCircle
                    ),

                    link(
                        "Create Note",
                        "/dashboard/notes/create",
                        PlusCircle
                    ),

                    link(
                        "Create Category",
                        "/dashboard/categories/create",
                        PlusCircle
                    ),
                ]),

                group("Platform", [
                    link(
                        "Analytics",
                        "/dashboard",
                        BarChart3
                    ),

                    link(
                        "Activity Logs",
                        "/dashboard",
                        Activity
                    ),

                    notifications,
                ]),
            ];

        case "super_administrator":
            return [
                group("Super Administration", [
                    overview,

                    link(
                        "User Management",
                        "/dashboard",
                        Users
                    ),

                    link(
                        "Staff Invitations",
                        "/dashboard",
                        Mail
                    ),
                ]),

                group("Content Management", [
                    link(
                        "All Content",
                        "/dashboard/content/",
                        FileText
                    ),

                    link(
                        "Manage Categories",
                        "/dashboard/categories/",
                        Folder
                    ),

                    link(
                        "Manage Subjects",
                        "/dashboard/subjects/",
                        Layers
                    ),

                    link(
                        "Manage Topics",
                        "/dashboard/topics/",
                        BookOpen
                    ),
                ]),

                group("Create Content", [
                    link(
                        "Create Article",
                        "/dashboard/articles/create",
                        PlusCircle
                    ),

                    link(
                        "Create Educational Post",
                        "/dashboard/posts/create",
                        PlusCircle
                    ),

                    link(
                        "Create Daily Post",
                        "/dashboard/daily-posts/create",
                        PlusCircle
                    ),

                    link(
                        "Create Note",
                        "/dashboard/notes/create",
                        PlusCircle
                    ),

                    link(
                        "Create Category",
                        "/dashboard/categories/create",
                        PlusCircle
                    ),
                ]),

                group("Platform", [
                    link(
                        "Analytics",
                        "/dashboard",
                        BarChart3
                    ),

                    link(
                        "Activity Logs",
                        "/dashboard",
                        Activity
                    ),

                    notifications,
                ]),
            ];

        default:
            return [
                group("Learning", [
                    overview,
                    explore,
                    library,
                ]),
            ];
    }
}

export function getDashboardTitle(role) {
    const titles = {
        student: [
            "Student Dashboard",
            "Your personal learning workspace.",
        ],

        contributor: [
            "Contributor Workspace",
            "Create educational content and track your submissions.",
        ],

        author: [
            "Author Workspace",
            "Manage your articles and published content.",
        ],

        editor: [
            "Editorial Workspace",
            "Review submissions and manage learning content.",
        ],

        administrator: [
            "Administration",
            "Manage the EnglishNote platform.",
        ],

        super_administrator: [
            "Super Administrator",
            "Full platform oversight and administration.",
        ],
    };

    return titles[role] || titles.student;
}