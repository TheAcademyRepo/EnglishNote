from django.urls import path

from .views import (
    AdminActivityLogView,
    AuditLogListView,
    DashboardOverviewView,
    AuthorAnalyticsView,
    MyDashboardContentView,
    ContentReviewQueueView,
    DashboardUserListView,
    PlatformStatisticsView,
)


urlpatterns = [

    path("author-analytics/", AuthorAnalyticsView.as_view(), name="author-analytics"),

    path(
        "overview/",
        DashboardOverviewView.as_view(),
        name="dashboard-overview"
    ),

    path(
        "my-content/",
        MyDashboardContentView.as_view(),
        name="dashboard-my-content"
    ),

    path(
        "review-queue/",
        ContentReviewQueueView.as_view(),
        name="dashboard-review-queue"
    ),

    path(
        "users/",
        DashboardUserListView.as_view(),
        name="dashboard-users"
    ),

    path(
        "statistics/",
        PlatformStatisticsView.as_view(),
        name="dashboard-statistics"
    ),

    path(
        "activity/",
        AdminActivityLogView.as_view(),
        name="dashboard-activity"
    ),

    path(
        "activity-logs/",
        AuditLogListView.as_view(),
        name="dashboard-activity-logs"
    ),

]