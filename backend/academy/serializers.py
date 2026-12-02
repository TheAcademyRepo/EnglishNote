from rest_framework import serializers
from .models import Course, CourseLesson, Enrollment, LessonCompletion, Quiz, Question, Choice, QuizAttempt, Assignment, AssignmentSubmission, Certificate

class CourseLessonSerializer(serializers.ModelSerializer):
    note_title = serializers.CharField(source="note.title", read_only=True)
    note_slug = serializers.CharField(source="note.slug", read_only=True)
    topic_slug = serializers.CharField(source="note.topic.slug", read_only=True, allow_null=True)
    subject_slug = serializers.CharField(source="note.topic.subject.slug", read_only=True, allow_null=True)
    class Meta:
        model = CourseLesson
        fields = ["id", "note", "note_title", "note_slug", "topic_slug", "subject_slug", "position", "is_preview"]

class CourseSerializer(serializers.ModelSerializer):
    instructor_name = serializers.CharField(source="instructor.username", read_only=True)
    lessons = CourseLessonSerializer(source="course_lessons", many=True, read_only=True)
    enrollment_count = serializers.IntegerField(source="enrollments.count", read_only=True)
    class Meta:
        model = Course
        fields = ["id", "title", "slug", "description", "image", "instructor", "instructor_name", "subject", "status", "prerequisites", "completion_requires_all_lessons", "pass_mark", "lessons", "enrollment_count", "created_at", "updated_at"]
        read_only_fields = ["slug", "instructor", "created_at", "updated_at"]

class EnrollmentSerializer(serializers.ModelSerializer):
    course_title = serializers.CharField(source="course.title", read_only=True)
    course_slug = serializers.CharField(source="course.slug", read_only=True)
    progress = serializers.SerializerMethodField()
    class Meta:
        model = Enrollment
        fields = ["id", "course", "course_title", "course_slug", "status", "enrolled_at", "completed_at", "progress"]
        read_only_fields = ["status", "enrolled_at", "completed_at"]
    def get_progress(self, obj):
        total = obj.course.course_lessons.count()
        return round(obj.lesson_completions.count() * 100 / total) if total else 0

class ChoicePublicSerializer(serializers.ModelSerializer):
    class Meta:
        model = Choice
        fields = ["id", "text"]

class QuestionPublicSerializer(serializers.ModelSerializer):
    choices = ChoicePublicSerializer(many=True, read_only=True)
    class Meta:
        model = Question
        fields = ["id", "prompt", "kind", "points", "position", "choices"]

class QuizSerializer(serializers.ModelSerializer):
    questions = QuestionPublicSerializer(many=True, read_only=True)
    class Meta:
        model = Quiz
        fields = ["id", "course", "title", "instructions", "duration_minutes", "pass_mark", "max_attempts", "is_published", "questions"]

class QuizAttemptSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuizAttempt
        fields = ["id", "quiz", "answers", "score", "total_points", "passed", "started_at", "submitted_at"]
        read_only_fields = ["score", "total_points", "passed", "started_at", "submitted_at"]

class AssignmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Assignment
        fields = "__all__"
        read_only_fields = ["id"]

class AssignmentSubmissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = AssignmentSubmission
        fields = ["id", "assignment", "text", "attachment", "status", "score", "feedback", "submitted_at", "graded_at"]
        read_only_fields = ["status", "score", "feedback", "submitted_at", "graded_at"]

class CertificateSerializer(serializers.ModelSerializer):
    course_title = serializers.CharField(source="enrollment.course.title", read_only=True)
    student_name = serializers.CharField(source="enrollment.student.username", read_only=True)
    class Meta:
        model = Certificate
        fields = ["code", "course_title", "student_name", "issued_at", "revoked_at"]
