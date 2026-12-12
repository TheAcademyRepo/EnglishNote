import { Navigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import DashboardLayout from "../../components/dashboards/DashboardLayout";

import {
    getDashboardNavigation,
    getDashboardTitle,
} from "./dashboardNavigation";

import StudentDashboard from "./StudentDashboard";
import ContributorDashboard from "./ContributorDashboard";
import AuthorDashboard from "./AuthorDashboard";
import EditorDashboard from "./EditorDashboard";
import AdministratorDashboard from "./AdministratorDashboard";

export default function DashboardRouter() {
    const { user } = useAuth();

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    const role = user.role;

    const dashboards = {
        student: StudentDashboard,
        contributor: ContributorDashboard,
        author: AuthorDashboard,
        editor: EditorDashboard,
        administrator: AdministratorDashboard,
        super_administrator: AdministratorDashboard,
    };

    const DashboardContent = dashboards[role];

    if (!DashboardContent) {
        return <Navigate to="/login" replace />;
    }

    // Students use the main website navigation.
    // Students use the main website navigation only.
if (role === "student") {
    return <StudentDashboard />;
}

// All staff roles use DashboardLayout.
// DashboardLayout itself will hide the sidebar for Authors.
const [title, subtitle] = getDashboardTitle(role);

return (
    <DashboardLayout
        title={title}
        subtitle={subtitle}
        navigation={getDashboardNavigation(role)}
    >
        <DashboardContent />
    </DashboardLayout>
);
}