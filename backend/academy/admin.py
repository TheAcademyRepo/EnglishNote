from django.contrib import admin
from .models import Course, CourseLesson, Enrollment, LessonCompletion, Quiz, Question, Choice, QuizAttempt, Assignment, AssignmentSubmission, Certificate

class CourseLessonInline(admin.TabularInline):
    model = CourseLesson
    extra = 0

@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ("title", "instructor", "status", "created_at")
    list_filter = ("status", "subject")
    search_fields = ("title", "description", "instructor__username")
    prepopulated_fields = {"slug": ("title",)}
    inlines = [CourseLessonInline]

class ChoiceInline(admin.TabularInline):
    model = Choice
    extra = 2

@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ("quiz", "prompt", "kind", "points", "position")
    inlines = [ChoiceInline]

for model in (Enrollment, LessonCompletion, Quiz, QuizAttempt, Assignment, AssignmentSubmission, Certificate):
    admin.site.register(model)
