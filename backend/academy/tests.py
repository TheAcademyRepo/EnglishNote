from django.test import TestCase
from django.contrib.auth import get_user_model
from .models import Course, Enrollment

class AcademyModelTests(TestCase):
    def test_course_slug_is_generated_and_unique(self):
        user = get_user_model().objects.create_user(username="teacher", email="teacher@example.com", password="test-password-123")
        first = Course.objects.create(title="Python Basics", description="Intro", instructor=user)
        second = Course.objects.create(title="Python Basics", description="Intro", instructor=user)
        self.assertEqual(first.slug, "python-basics")
        self.assertNotEqual(first.slug, second.slug)

    def test_enrollment_is_unique_per_student_course(self):
        user_model = get_user_model()
        teacher = user_model.objects.create_user(username="teacher", email="t@example.com", password="test-password-123")
        student = user_model.objects.create_user(username="student", email="s@example.com", password="test-password-123")
        course = Course.objects.create(title="Basics", description="Intro", instructor=teacher)
        Enrollment.objects.get_or_create(student=student, course=course)
        Enrollment.objects.get_or_create(student=student, course=course)
        self.assertEqual(Enrollment.objects.filter(student=student, course=course).count(), 1)
