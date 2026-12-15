import { Routes, Route, Navigate, Outlet } from "react-router-dom";

import Header from "./Navigation/Header";
import Footer from "./Navigation/Footer";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import VerifyEmail from "./pages/auth/VerifyEmail";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import ChangePassword from "./pages/auth/ChangePassword";
import AcceptInvitation from "./pages/auth/AcceptInvitation";

import Homepage from "./pages/Homepage";
import AboutUs from "./pages/site/AboutUs";
import ContactUs from "./pages/site/ContactUs";
import PublicContent from "./pages/content/PublicContent";
import ExploreCategories from "./pages/content/ExploreCategories";
import ContentDetails from "./pages/content/ContentDetails";
import SearchResults from "./pages/content/SearchResults";
import BlogDetails from "./pages/content/BlogDetails";
import DailyPostDetails from "./pages/content/DailyPostDetails";
import DailyPosts from "./pages/content/DailyPosts";

import Subjects from "./pages/learning/Subjects";
import Topics from "./pages/learning/Topics";
import Notes from "./pages/learning/Notes";
import NoteDetails from "./pages/learning/NoteDetails";
import LearningProgressPage from "./pages/learning/LearningProgressPage";
import LessonManagementPage from "./pages/learning/LessonManagementPage";

import CreateContent from "./pages/content/CreateContent";
import EditContent from "./pages/content/EditContent";
import CreateArticle from "./pages/dashboards/creation/CreateArticle";
import CreatePost from "./pages/dashboards/creation/CreatePost";
import CreateNote from "./pages/dashboards/creation/CreateNote";
import CreateDailyPost from "./pages/dashboards/creation/CreateDailyPost";

import DashboardRouter from "./pages/dashboards/DashboardRouter";
import NotificationsPage from "./pages/dashboards/NotificationsPage";
import BookmarksPage from "./pages/dashboards/BookmarksPage";
import ContentManagementPage from "./pages/dashboards/ContentManagementPage";
import TaxonomyManagementPage from "./pages/dashboards/TaxonomyManagementPage";
import TaxonomyCreatePage from "./pages/dashboards/creation/TaxonomyCreatePage";
import ProfilePage from "./pages/profile/ProfilePage";
import EditProfilePage from "./pages/profile/EditProfilePage";
import PeoplePage from "./pages/community/PeoplePage";

function MainLayout() {
    return (
        <div className="flex min-h-screen flex-col">
            <Header />
            <main className="flex-1">
                <Outlet />
            </main>
            <Footer />
        </div>
    );
}

function AuthLayout() {
    return <Outlet />;
}

export default function App() {
    return (
        <Routes>
            {/* Public website: one shared homepage navigation */}
            <Route element={<MainLayout />}>
                <Route path="/" element={<Homepage />} />
                <Route path="/about" element={<AboutUs />} />
                <Route path="/contact" element={<ContactUs />} />
                <Route path="/explore" element={<PublicContent />} />
                <Route path="/people" element={<PeoplePage />} />
                <Route path="/profile/:username" element={<ProfilePage />} />
                <Route path="/explore/categories" element={<ExploreCategories />} />
                <Route path="/content/:slug" element={<ContentDetails />} />
                <Route path="/search" element={<SearchResults />} />
                <Route path="/posts/:slug" element={<BlogDetails />} />
                <Route path="/daily-posts" element={<DailyPosts />} />
                <Route path="/daily-posts/:slug" element={<DailyPostDetails />} />

                <Route path="/notes" element={<Subjects />} />
                <Route path="/notes/:subjectSlug" element={<Topics />} />
                <Route path="/notes/:subjectSlug/:topicSlug" element={<Notes />} />
                <Route path="/notes/:subjectSlug/:topicSlug/:noteSlug" element={<NoteDetails />} />

                {/* All signed-in workspaces reuse the main website header.
                    DashboardLayout is now a content-only wrapper, not a second navigator. */}
                <Route element={<ProtectedRoute />}>
                    <Route path="/change-password" element={<ChangePassword />} />
                    <Route path="/accept-invitation" element={<AcceptInvitation />} />
                    <Route path="/create-content" element={<CreateContent />} />
                    <Route path="/create-article" element={<CreateArticle />} />
                    <Route path="/profile/edit" element={<EditProfilePage />} />
                    <Route path="/create-post" element={<CreatePost />} />
                    <Route path="/dashboard/notes/create" element={<CreateNote />} />
                    <Route path="/dashboard/notes/create/" element={<CreateNote />} />
                    <Route path="/create-note" element={<CreateNote />} />
                    <Route path="/create-daily-post" element={<CreateDailyPost />} />
                    <Route path="/edit-content/:slug" element={<EditContent />} />

                    <Route path="/dashboard" element={<DashboardRouter />} />
                    <Route path="/dashboard/notifications" element={<NotificationsPage />} />
                    <Route path="/dashboard/notifications/" element={<NotificationsPage />} />
                    <Route path="/dashboard/bookmarks" element={<BookmarksPage />} />
                    <Route path="/dashboard/bookmarks/" element={<BookmarksPage />} />
                    <Route path="/dashboard/learning-progress" element={<LearningProgressPage />} />
                    <Route path="/dashboard/learning-progress/" element={<LearningProgressPage />} />

                    <Route path="/dashboard/content" element={<ContentManagementPage />} />
                    <Route path="/dashboard/content/" element={<ContentManagementPage />} />

                    <Route path="/dashboard/categories" element={<TaxonomyManagementPage kind="category" />} />
                    <Route path="/dashboard/categories/" element={<TaxonomyManagementPage kind="category" />} />
                    <Route path="/dashboard/subjects" element={<TaxonomyManagementPage kind="subject" />} />
                    <Route path="/dashboard/subjects/" element={<TaxonomyManagementPage kind="subject" />} />
                    <Route path="/dashboard/topics" element={<TaxonomyManagementPage kind="topic" />} />
                    <Route path="/dashboard/topics/" element={<TaxonomyManagementPage kind="topic" />} />

                    <Route path="/dashboard/articles/create" element={<CreateArticle />} />
                    <Route path="/dashboard/posts/create" element={<CreatePost />} />
                    <Route path="/dashboard/daily-posts/create" element={<CreateDailyPost />} />

                    <Route path="/dashboard/categories/create" element={<TaxonomyCreatePage kind="category" />} />
                    <Route path="/dashboard/subjects/create" element={<TaxonomyCreatePage kind="subject" />} />
                    <Route path="/dashboard/topics/create" element={<TaxonomyCreatePage kind="topic" />} />

                    <Route path="/dashboard/lessons" element={<LessonManagementPage mode="list" />} />
                    <Route path="/dashboard/lessons/create" element={<LessonManagementPage mode="create" />} />
                    <Route path="/dashboard/lessons/:slug/edit" element={<LessonManagementPage mode="edit" />} />
                </Route>
            </Route>

            <Route element={<AuthLayout />}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/verify-email" element={<VerifyEmail />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}
