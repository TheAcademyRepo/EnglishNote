from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework import viewsets, status, permissions, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.generics import ListAPIView
from app.role_permissions import get_user_role
from app.roles import UserRole
from publishing.models import ContentItem
from app.models import Note
from .models import Course, CourseLesson, Enrollment, LessonCompletion, Quiz, Question, Choice, QuizAttempt, Assignment, AssignmentSubmission, Certificate
from .serializers import CourseSerializer, CourseLessonSerializer, EnrollmentSerializer, QuizSerializer, QuizAttemptSerializer, AssignmentSerializer, AssignmentSubmissionSerializer, CertificateSerializer
from .permissions import CoursePermission, MANAGERS, ADMINS

def issue_certificate_if_eligible(enrollment):
    course = enrollment.course
    total_lessons = course.course_lessons.count()
    if total_lessons and enrollment.lesson_completions.count() < total_lessons:
        return None
    required_quizzes = list(course.quizzes.filter(is_published=True))
    if required_quizzes and any(not QuizAttempt.objects.filter(quiz=q, student=enrollment.student, passed=True).exists() for q in required_quizzes):
        return None
    certificate, _ = Certificate.objects.get_or_create(enrollment=enrollment)
    return certificate

class CourseViewSet(viewsets.ModelViewSet):
    serializer_class = CourseSerializer
    permission_classes = [CoursePermission]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["title", "description", "subject__title", "instructor__username"]
    ordering_fields = ["created_at", "title"]
    lookup_field = "slug"
    def get_queryset(self):
        qs = Course.objects.select_related("instructor", "subject").prefetch_related("course_lessons__note", "prerequisites")
        user = self.request.user
        if user.is_authenticated and get_user_role(user) in ADMINS: return qs
        if user.is_authenticated: return qs.filter(Q(status="published") | Q(instructor=user))
        return qs.filter(status="published")
    def perform_create(self, serializer):
        serializer.save(instructor=self.request.user)
    @action(detail=True, methods=["post"], permission_classes=[permissions.IsAuthenticated])
    def enroll(self, request, slug=None):
        course = self.get_object()
        if course.status != "published": return Response({"detail":"This course is not open for enrollment."}, status=400)
        missing = [p.title for p in course.prerequisites.all() if not Enrollment.objects.filter(student=request.user, course=p, status="completed").exists()]
        if missing: return Response({"detail":"Complete prerequisite courses first.", "prerequisites":missing}, status=400)
        enrollment, created = Enrollment.objects.get_or_create(student=request.user, course=course)
        if enrollment.status == "cancelled":
            enrollment.status, enrollment.completed_at = "active", None
            enrollment.save(update_fields=["status", "completed_at"])
        return Response(EnrollmentSerializer(enrollment).data, status=201 if created else 200)
    @action(detail=True, methods=["post"], permission_classes=[permissions.IsAuthenticated], url_path="lessons/(?P<lesson_id>[^/.]+)/complete")
    def complete_lesson(self, request, slug=None, lesson_id=None):
        course = self.get_object()
        enrollment = Enrollment.objects.filter(student=request.user, course=course, status="active").first()
        lesson = CourseLesson.objects.filter(pk=lesson_id, course=course).first()
        if not enrollment or not lesson: return Response({"detail":"Active enrollment and valid course lesson are required."}, status=404)
        LessonCompletion.objects.get_or_create(enrollment=enrollment, lesson=lesson)
        total = course.course_lessons.count()
        done = enrollment.lesson_completions.count()
        if total and done >= total:
            enrollment.status, enrollment.completed_at = "completed", timezone.now()
            enrollment.save(update_fields=["status", "completed_at"])
        certificate = issue_certificate_if_eligible(enrollment) if enrollment.status == "completed" else None
        return Response({"completed_lessons":done, "total_lessons":total, "progress":round(done*100/total) if total else 0, "course_completed":enrollment.status == "completed", "certificate_code":str(certificate.code) if certificate else None})
    @action(detail=True, methods=["post"], permission_classes=[permissions.IsAuthenticated])
    def add_lesson(self, request, slug=None):
        course = self.get_object()
        if not (course.instructor_id == request.user.id or get_user_role(request.user) in ADMINS): return Response({"detail":"Not permitted."}, status=403)
        serializer = CourseLessonSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        note = serializer.validated_data["note"]
        if CourseLesson.objects.filter(course=course, note=note).exists(): return Response({"detail":"Lesson already belongs to this course."}, status=400)
        row = serializer.save(course=course)
        return Response(CourseLessonSerializer(row).data, status=201)

class MyEnrollmentsView(ListAPIView):
    serializer_class = EnrollmentSerializer
    permission_classes = [permissions.IsAuthenticated]
    def get_queryset(self): return Enrollment.objects.filter(student=self.request.user).select_related("course").prefetch_related("lesson_completions")

class QuizViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = QuizSerializer
    permission_classes = [permissions.IsAuthenticated]
    def get_queryset(self):
        qs = Quiz.objects.filter(is_published=True).prefetch_related("questions__choices")
        course_id = self.request.query_params.get("course")
        return qs.filter(course_id=course_id) if course_id else qs
    @action(detail=True, methods=["post"])
    def submit(self, request, pk=None):
        quiz = self.get_object()
        enrollment = Enrollment.objects.filter(student=request.user, course=quiz.course, status="active").first()
        if not enrollment and not Enrollment.objects.filter(student=request.user, course=quiz.course, status="completed").exists():
            return Response({"detail":"Enroll in this course before taking its quiz."}, status=403)
        if QuizAttempt.objects.filter(quiz=quiz, student=request.user).count() >= quiz.max_attempts:
            return Response({"detail":"Maximum attempts reached."}, status=400)
        answers = request.data.get("answers")
        if not isinstance(answers, dict): return Response({"detail":"answers must be an object mapping question IDs to choice IDs."}, status=400)
        questions = list(quiz.questions.prefetch_related("choices"))
        total, score = 0, 0
        for question in questions:
            total += question.points
            try: selected_id = int(answers.get(str(question.id), answers.get(question.id)))
            except (TypeError, ValueError): continue
            if question.choices.filter(pk=selected_id, is_correct=True).exists(): score += question.points
        percent = round(score * 100 / total) if total else 0
        passed = bool(total and percent >= quiz.pass_mark)
        attempt = QuizAttempt.objects.create(quiz=quiz, student=request.user, answers=answers, score=score, total_points=total, passed=passed, submitted_at=timezone.now())
        enrollment = Enrollment.objects.filter(student=request.user, course=quiz.course, status="completed").first()
        certificate = issue_certificate_if_eligible(enrollment) if enrollment else None
        return Response({"attempt":QuizAttemptSerializer(attempt).data, "percentage":percent, "passed":passed, "certificate_code":str(certificate.code) if certificate else None}, status=201)

class MyQuizAttemptsView(ListAPIView):
    serializer_class = QuizAttemptSerializer
    permission_classes = [permissions.IsAuthenticated]
    def get_queryset(self): return QuizAttempt.objects.filter(student=self.request.user).select_related("quiz")

class AssignmentViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AssignmentSerializer
    permission_classes = [permissions.IsAuthenticated]
    def get_queryset(self):
        qs = Assignment.objects.filter(is_published=True)
        course_id = self.request.query_params.get("course")
        return qs.filter(course_id=course_id) if course_id else qs

class AssignmentSubmissionViewSet(viewsets.ModelViewSet):
    serializer_class = AssignmentSubmissionSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get", "post", "head", "options"]
    def get_queryset(self):
        return AssignmentSubmission.objects.filter(student=self.request.user).select_related("assignment")
    def perform_create(self, serializer):
        assignment = serializer.validated_data["assignment"]
        if not assignment.is_published: raise permissions.PermissionDenied("Assignment is not available.")
        if assignment.due_at and assignment.due_at < timezone.now(): raise permissions.PermissionDenied("The submission deadline has passed.")
        if not Enrollment.objects.filter(student=self.request.user, course=assignment.course).exclude(status="cancelled").exists(): raise permissions.PermissionDenied("Enroll in the course first.")
        serializer.save(student=self.request.user)

class CertificateListView(ListAPIView):
    serializer_class = CertificateSerializer
    permission_classes = [permissions.IsAuthenticated]
    def get_queryset(self): return Certificate.objects.filter(enrollment__student=self.request.user, revoked_at__isnull=True).select_related("enrollment__course", "enrollment__student")

class CertificateVerifyView(APIView):
    permission_classes = [permissions.AllowAny]
    def get(self, request, code):
        certificate = Certificate.objects.filter(code=code, revoked_at__isnull=True).select_related("enrollment__course", "enrollment__student").first()
        if not certificate: return Response({"valid":False}, status=404)
        return Response({"valid":True, **CertificateSerializer(certificate).data})

class GlobalSearchView(APIView):
    permission_classes = [permissions.AllowAny]
    def get(self, request):
        term = request.query_params.get("q", "").strip()[:120]
        if len(term) < 2: return Response({"courses":[], "articles":[], "lessons":[]})
        courses = Course.objects.filter(status="published").filter(Q(title__icontains=term)|Q(description__icontains=term))[:10]
        articles = ContentItem.objects.filter(status="published").filter(Q(title__icontains=term)|Q(body__icontains=term))[:10]
        lessons = Note.objects.filter(Q(title__icontains=term)|Q(content__icontains=term))[:10]
        return Response({
            "courses":[{"id":x.id,"title":x.title,"slug":x.slug,"type":"course"} for x in courses],
            "articles":[{"id":str(x.pk),"title":x.title,"slug":x.slug,"type":x.content_type} for x in articles],
            "lessons":[{"id":x.pk,"title":x.title,"slug":x.slug,"type":"lesson"} for x in lessons],
        })
