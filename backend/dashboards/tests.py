from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from app.role_models import RoleAssignment
from community.models import Follow
from engagement.models import Bookmark, Comment, Like, Share
from publishing.models import ContentItem, ContentViewEvent


User = get_user_model()


class AuthorAnalyticsViewTests(APITestCase):
    def setUp(self):
        self.author = User.objects.create_user(
            username="analytics-author",
            email="analytics-author@example.test",
            password="test-password-123",
        )
        RoleAssignment.objects.create(user=self.author, role="author")
        self.url = "/api/dashboard/author-analytics/"

    def test_author_can_load_supported_analytics_range(self):
        self.client.force_authenticate(user=self.author)

        response = self.client.get(self.url, {"days": 7})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["range_days"], 7)
        self.assertEqual(len(response.data["series"]), 7)
        self.assertIn("views_history_note", response.data)

    def test_unsupported_range_is_rejected(self):
        self.client.force_authenticate(user=self.author)

        response = self.client.get(self.url, {"days": 14})

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_non_author_cannot_access_author_analytics(self):
        student = User.objects.create_user(
            username="analytics-student",
            email="analytics-student@example.test",
            password="test-password-123",
        )
        RoleAssignment.objects.create(user=student, role="student")
        self.client.force_authenticate(user=student)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_analytics_aggregates_real_events_for_the_authors_own_content(self):
        content = ContentItem.objects.create(
            content_type=ContentItem.ContentType.BLOG,
            title="Analytics test content",
            body="A test body.",
            author=self.author,
        )
        Like.objects.create(user=self.author, content=content)
        Bookmark.objects.create(user=self.author, content=content)
        Comment.objects.create(user=self.author, content=content, body="Useful article.")
        Share.objects.create(user=self.author, content=content, platform=Share.Platform.LINK)
        ContentViewEvent.objects.create(content=content)

        follower = User.objects.create_user(
            username="analytics-follower",
            email="analytics-follower@example.test",
            password="test-password-123",
        )
        Follow.objects.create(follower=follower, following=self.author)

        self.client.force_authenticate(user=self.author)
        response = self.client.get(self.url, {"days": 7})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["totals"]["views_in_period"], 1)
        self.assertEqual(response.data["totals"]["likes"], 1)
        self.assertEqual(response.data["totals"]["bookmarks"], 1)
        self.assertEqual(response.data["totals"]["comments"], 1)
        self.assertEqual(response.data["totals"]["shares"], 1)
        self.assertEqual(response.data["totals"]["followers"], 1)
