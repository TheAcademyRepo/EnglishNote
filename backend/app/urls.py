from django.urls import path

from .views import (
    PostBookmarkView,
    PostListCreateView,
    PostDetail,
    CategoryList,
    CategoryDetail,
    CommentListCreate,
    PostLikeView,
    PostViewRecordView,
    SubjectList,
    SubjectDetail,
    TopicListView,
    TopicDetail,
    NoteList,
    NoteDetail,
    DailypostList,
    DailypostDetail,
    OpenNoteView,
    NoteProgressView,
    MyLearningProgressView,
    MyReadingHistoryView,
    NoteDetail,
)


urlpatterns = [

    # Categories
    path(
        "categories/",
        CategoryList.as_view(),
        name="category-list"
    ),

    path(
        "categories/<slug:slug>/",
        CategoryDetail.as_view(),
        name="category-detail"
    ),

    # Posts
    path(
        "posts/",
        PostListCreateView.as_view(),
        name="post-list"
    ),

    path(
        "posts/<slug:slug>/",
        PostDetail.as_view(),
        name="post-detail"
    ),

    path(
        "posts/<slug:slug>/view/",
        PostViewRecordView.as_view(),
        name="post-record-view"
    ),

    path(
        "posts/<slug:slug>/comments/",
        CommentListCreate.as_view(),
        name="post-comments"
    ),

    path(
        "posts/<slug:slug>/like/",
        PostLikeView.as_view(),
        name="post-like"
    ),

    # Subjects
    path(
        "subjects/",
        SubjectList.as_view(),
        name="subject-list"
    ),

    path(
        "subjects/<slug:slug>/",
        SubjectDetail.as_view(),
        name="subject-detail"
    ),

    # Topics
    path(
        "topics/",
        TopicListView.as_view(),
        name="topic-list"
    ),

    path(
        "topics/<slug:slug>/",
        TopicDetail.as_view(),
        name="topic-detail"
    ),

    # Notes
    path(
        "note/",
        NoteList.as_view(),
        name="note-list"
    ),

    path(
        "note/<slug:slug>/",
        NoteDetail.as_view(),
        name="note-detail"
    ),

    # Daily Posts
    path(
        "dailypost/",
        DailypostList.as_view(),
        name="dailypost-list"
    ),

    path(
        "dailypost/<slug:slug>/",
        DailypostDetail.as_view(),
        name="dailypost-detail"
    ),

    # ==========================================
# LEARNING MANAGEMENT
# ==========================================

path(
    "learning/notes/<slug:slug>/open/",
    OpenNoteView.as_view(),
    name="learning-note-open"
),

path(
    "learning/notes/<slug:slug>/progress/",
    NoteProgressView.as_view(),
    name="learning-note-progress"
),

path(
    "learning/my-progress/",
    MyLearningProgressView.as_view(),
    name="my-learning-progress"
),

path(
    "learning/reading-history/",
    MyReadingHistoryView.as_view(),
    name="my-reading-history"
),
path(
    "posts/<slug:slug>/bookmark/",
    PostBookmarkView.as_view(),
    name="post-bookmark"
),

]