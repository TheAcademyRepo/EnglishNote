from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone

from rest_framework.test import APIClient

from app.models import Category, Topic
from app.role_models import RoleAssignment
from app.roles import UserRole

from .models import ContentItem, ContentViewEvent


User = get_user_model()


class PublishingTests(TestCase):

    def setUp(self):

        self.client = APIClient()

        self.author = User.objects.create_user(
            username="author",
            email="author@example.com",
            password="StrongPass123!",
            email_verified=True,
        )

        RoleAssignment.objects.update_or_create(
            user=self.author,
            defaults={"role": UserRole.AUTHOR}
        )

        self.student = User.objects.create_user(
            username="student",
            email="student@example.com",
            password="StrongPass123!",
            email_verified=True,
        )

        RoleAssignment.objects.update_or_create(
            user=self.student,
            defaults={"role": UserRole.STUDENT}
        )

        self.category = Category.objects.create(
            name="Programming",
            slug="programming",
        )
        self.topic = Topic.objects.create(name="Django Basics")

        self.content = ContentItem.objects.create(
            content_type=ContentItem.ContentType.BLOG,
            title="Django Testing",
            body="Learning Django testing.",
            author=self.author,
            category=self.category,
            status=ContentItem.Status.PUBLISHED,
            published_at=timezone.now(),
        )

    def test_public_content_is_accessible(self):

        response = self.client.get(
            "/api/publishing/public/"
        )

        self.assertEqual(response.status_code, 200)

    def test_student_cannot_create_content(self):

        self.client.force_authenticate(
            user=self.student
        )

        response = self.client.post(
            "/api/publishing/manage/",
            {
                "content_type": "blog",
                "title": "Unauthorized",
                "body": "This should not be created.",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    def test_author_can_view_own_management_content(self):

        self.client.force_authenticate(
            user=self.author
        )

        response = self.client.get(
            "/api/publishing/manage/"
        )

        self.assertEqual(response.status_code, 200)

    def test_public_detail_does_not_require_login(self):

        response = self.client.get(
            f"/api/publishing/public/{self.content.slug}/"
        )

        self.assertEqual(response.status_code, 200)

    def test_author_can_save_new_content_as_a_draft(self):
        self.client.force_authenticate(user=self.author)

        response = self.client.post(
            "/api/publishing/manage/",
            {
                "content_type": "blog",
                "title": "Draft article",
                "body": "This article should remain private until published.",
                "category": self.category.id,
                "save_as_draft": True,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["status"], ContentItem.Status.DRAFT)
        self.assertIsNone(response.data["published_at"])

    def test_author_publishes_immediately_when_draft_mode_is_not_requested(self):
        self.client.force_authenticate(user=self.author)

        response = self.client.post(
            "/api/publishing/manage/",
            {
                "content_type": "blog",
                "title": "Published article",
                "body": "This article should be published immediately.",
                "category": self.category.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["status"], ContentItem.Status.PUBLISHED)
        self.assertIsNotNone(response.data["published_at"])


    def test_author_can_create_a_learning_note_for_a_topic(self):
        self.client.force_authenticate(user=self.author)

        response = self.client.post(
            "/api/publishing/manage/",
            {
                "content_type": "note",
                "title": "Introduction to Django Models",
                "body": "A learning note about Django models.",
                "topic": self.topic.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["content_type"], "note")
        self.assertEqual(response.data["topic"], self.topic.id)
        self.assertEqual(response.data["status"], ContentItem.Status.PUBLISHED)

    def test_editor_can_create_a_learning_note_as_a_draft(self):
        editor = User.objects.create_user(
            username="editor",
            email="editor@example.com",
            password="StrongPass123!",
            email_verified=True,
        )
        RoleAssignment.objects.update_or_create(
            user=editor,
            defaults={"role": UserRole.EDITOR},
        )
        self.client.force_authenticate(user=editor)

        response = self.client.post(
            "/api/publishing/manage/",
            {
                "content_type": "note",
                "title": "Editor Learning Note",
                "body": "An editor-created learning note.",
                "topic": self.topic.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["status"], ContentItem.Status.DRAFT)

    def test_editor_cannot_create_an_educational_post(self):
        editor = User.objects.create_user(
            username="editor-post-blocked",
            email="editor-post-blocked@example.com",
            password="StrongPass123!",
            email_verified=True,
        )
        RoleAssignment.objects.update_or_create(
            user=editor,
            defaults={"role": UserRole.EDITOR},
        )
        self.client.force_authenticate(user=editor)

        response = self.client.post(
            "/api/publishing/manage/",
            {
                "content_type": "post",
                "title": "Not allowed",
                "body": "Editors should not create educational posts.",
                "category": self.category.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    def test_view_counter_records_one_timestamped_event_per_session(self):
        first = self.client.post(f"/api/publishing/{self.content.id}/view/")
        second = self.client.post(f"/api/publishing/{self.content.id}/view/")

        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(ContentViewEvent.objects.filter(content=self.content).count(), 1)
        self.content.refresh_from_db()
        self.assertEqual(self.content.views, 1)
