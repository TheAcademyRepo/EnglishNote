from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import CourseViewSet, MyEnrollmentsView, QuizViewSet, MyQuizAttemptsView, AssignmentViewSet, AssignmentSubmissionViewSet, CertificateListView, CertificateVerifyView, GlobalSearchView
router = DefaultRouter()
router.register("courses", CourseViewSet, basename="academy-course")
router.register("quizzes", QuizViewSet, basename="academy-quiz")
router.register("assignments", AssignmentViewSet, basename="academy-assignment")
router.register("submissions", AssignmentSubmissionViewSet, basename="academy-submission")
urlpatterns = [
    path("", include(router.urls)),
    path("my-enrollments/", MyEnrollmentsView.as_view(), name="my-enrollments"),
    path("my-quiz-attempts/", MyQuizAttemptsView.as_view(), name="my-quiz-attempts"),
    path("certificates/", CertificateListView.as_view(), name="my-certificates"),
    path("certificates/verify/<uuid:code>/", CertificateVerifyView.as_view(), name="verify-certificate"),
    path("search/", GlobalSearchView.as_view(), name="global-search"),
]
