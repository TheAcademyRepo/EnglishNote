from datetime import timedelta
import html


from django.db.models import (
    Q,
    Count,
    OuterRef,
    Subquery,
    IntegerField,
    Value,
    F,
    ExpressionWrapper,
)
from django.db.models.functions import Coalesce
from django.utils import timezone
from django.utils.html import strip_tags
from django.utils.dateparse import parse_date

from rest_framework import generics, permissions
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from publishing.models import ContentItem

from engagement.models import (
    Like,
    Comment,
    Share,
)

from app.models import (
    Category,
    Topic,
    Post,
    Note,
    Dailypost,
)

from .serializers import DiscoveryContentSerializer
from .pagination import DiscoveryPagination


def _plain_excerpt(value, limit=220):
    """Return a short, readable text excerpt from rich-text content."""
    text = html.unescape(strip_tags(value or ""))
    text = " ".join(text.split())
    if len(text) > limit:
        return text[:limit].rsplit(" ", 1)[0].rstrip() + "…"
    return text


def _author_avatar_url(user, request):
    """Return the user's uploaded community avatar as an absolute URL."""
    if not user:
        return None

    try:
        avatar = user.community_profile.avatar
        if avatar:
            return request.build_absolute_uri(avatar.url)
    except Exception:
        pass

    try:
        avatar_url = user.profile.avatar_url
        if avatar_url:
            return avatar_url
    except Exception:
        pass

    return None


# =====================================================
# PUBLIC CONTENT QUERYSET
# =====================================================

def public_content_queryset():

    return ContentItem.objects.filter(
        status=ContentItem.Status.PUBLISHED,
        published_at__isnull=False,
        published_at__lte=timezone.now()
    ).select_related(
        "author",
        "category",
        "topic",
        "topic__subject",
    )


# =====================================================
# SEARCH CONTENT
# =====================================================

class SearchContentView(generics.ListAPIView):

    serializer_class = DiscoveryContentSerializer

    permission_classes = [
        permissions.AllowAny
    ]

    pagination_class = DiscoveryPagination

    def get_queryset(self):

        queryset = public_content_queryset()

        params = self.request.query_params

        search = params.get("q", "").strip()

        content_type = params.get("type", "").strip()

        category = params.get("category", "").strip()

        topic = params.get("topic", "").strip()

        author = params.get("author", "").strip()

        date_from = params.get("date_from", "").strip()

        date_to = params.get("date_to", "").strip()

        ordering = params.get("ordering", "newest")

        # ---------------------------------------------
        # SEARCH VALIDATION
        # ---------------------------------------------

        if len(search) > 200:

            raise ValidationError({
                "q": "Search query cannot exceed 200 characters."
            })

        # ---------------------------------------------
        # AUTHOR VALIDATION
        # ---------------------------------------------

        if len(author) > 150:

            raise ValidationError({
                "author": "Author username is too long."
            })

        # ---------------------------------------------
        # DATE VALIDATION
        # ---------------------------------------------

        parsed_from = None

        parsed_to = None

        if date_from:

            parsed_from = parse_date(date_from)

            if not parsed_from:

                raise ValidationError({
                    "date_from": "Use YYYY-MM-DD format."
                })

        if date_to:

            parsed_to = parse_date(date_to)

            if not parsed_to:

                raise ValidationError({
                    "date_to": "Use YYYY-MM-DD format."
                })

        if parsed_from and parsed_to:

            if parsed_from > parsed_to:

                raise ValidationError({
                    "date_to": "End date cannot be earlier than start date."
                })

        # ---------------------------------------------
        # SEARCH TITLE, EXCERPT, BODY AND AUTHOR
        # ---------------------------------------------

        if search:

            queryset = queryset.filter(

                Q(title__icontains=search)

                | Q(excerpt__icontains=search)

                | Q(body__icontains=search)

                | Q(author__username__icontains=search)

            )

        # ---------------------------------------------
        # CONTENT TYPE
        # ---------------------------------------------

        if content_type:

            valid_types = [
                choice[0]
                for choice in ContentItem.ContentType.choices
            ]

            if content_type not in valid_types:

                raise ValidationError({
                    "type": "Invalid content type."
                })

            queryset = queryset.filter(
                content_type=content_type
            )

        # ---------------------------------------------
        # CATEGORY
        # ---------------------------------------------

        if category:

            queryset = queryset.filter(
                category__slug=category
            )

        # ---------------------------------------------
        # TOPIC
        # ---------------------------------------------

        if topic:

            queryset = queryset.filter(
                topic__slug=topic
            )

        # ---------------------------------------------
        # AUTHOR
        # ---------------------------------------------

        if author:

            queryset = queryset.filter(
                author__username__iexact=author
            )

        # ---------------------------------------------
        # PUBLICATION DATES
        # ---------------------------------------------

        if parsed_from:

            queryset = queryset.filter(
                published_at__date__gte=parsed_from
            )

        if parsed_to:

            queryset = queryset.filter(
                published_at__date__lte=parsed_to
            )

        # ---------------------------------------------
        # ORDERING
        # ---------------------------------------------

        allowed_ordering = {

            "newest": "-published_at",

            "oldest": "published_at",

            "most_viewed": "-views",

            "title": "title",

        }

        if ordering not in allowed_ordering:

            raise ValidationError({
                "ordering": "Invalid ordering option."
            })

        return queryset.order_by(
            allowed_ordering[ordering],
            "-pk"
        )


# =====================================================
# TRENDING CONTENT
# =====================================================

class TrendingContentView(generics.ListAPIView):

    serializer_class = DiscoveryContentSerializer

    permission_classes = [
        permissions.AllowAny
    ]

    pagination_class = DiscoveryPagination

    def get_queryset(self):

        period = self.request.query_params.get(
            "period",
            "7d"
        )

        periods = {

            "24h": timedelta(hours=24),

            "7d": timedelta(days=7),

            "30d": timedelta(days=30),

        }

        if period not in periods:

            raise ValidationError({
                "period": "Use 24h, 7d or 30d."
            })

        start_date = timezone.now() - periods[period]

        queryset = public_content_queryset().filter(
            published_at__gte=start_date
        )

        # ---------------------------------------------
        # LIKES SUBQUERY
        # ---------------------------------------------

        likes_subquery = (

            Like.objects

            .filter(
                content_id=OuterRef("pk")
            )

            .values("content_id")

            .annotate(
                total=Count("id")
            )

            .values("total")[:1]

        )

        # ---------------------------------------------
        # COMMENTS SUBQUERY
        # ---------------------------------------------

        comments_subquery = (

            Comment.objects

            .filter(
                content_id=OuterRef("pk"),
                is_hidden=False
            )

            .values("content_id")

            .annotate(
                total=Count("id")
            )

            .values("total")[:1]

        )

        # ---------------------------------------------
        # SHARES SUBQUERY
        # ---------------------------------------------

        shares_subquery = (

            Share.objects

            .filter(
                content_id=OuterRef("pk")
            )

            .values("content_id")

            .annotate(
                total=Count("id")
            )

            .values("total")[:1]

        )

        # ---------------------------------------------
        # ENGAGEMENT COUNTS
        # ---------------------------------------------

        queryset = queryset.annotate(

            likes_count=Coalesce(

                Subquery(
                    likes_subquery,
                    output_field=IntegerField()
                ),

                Value(0)

            ),

            comments_count=Coalesce(

                Subquery(
                    comments_subquery,
                    output_field=IntegerField()
                ),

                Value(0)

            ),

            shares_count=Coalesce(

                Subquery(
                    shares_subquery,
                    output_field=IntegerField()
                ),

                Value(0)

            ),

        )

        # ---------------------------------------------
        # TRENDING SCORE
        # ---------------------------------------------

        queryset = queryset.annotate(

            trending_score=ExpressionWrapper(

                F("views")

                + F("likes_count") * 3

                + F("comments_count") * 4

                + F("shares_count") * 5,

                output_field=IntegerField()

            )

        )

        return queryset.order_by(
            "-trending_score",
            "-published_at",
            "-pk"
        )


# =====================================================
# DISCOVERY FILTERS
# =====================================================

class DiscoveryFiltersView(APIView):

    permission_classes = [
        permissions.AllowAny
    ]

    def get(self, request):

        public_content = public_content_queryset()

        # ---------------------------------------------
        # CATEGORIES
        # ---------------------------------------------

        categories = Category.objects.filter(
            Q(posts__isnull=False)
            | Q(publishing_items__in=public_content)
        ).distinct().values(
            "id",
            "name",
            "slug"
        ).order_by("name")

        # ---------------------------------------------
        # TOPICS
        # ---------------------------------------------

        topics = Topic.objects.filter(
            Q(publishing_items__in=public_content)
            | Q(notes__isnull=False)
        ).distinct().values(
            "id",
            "name",
            "slug",
            "subject_id"
        ).order_by("name")

        # ---------------------------------------------
        # AUTHORS
        # ---------------------------------------------

        author_names = set(
            public_content.exclude(author__isnull=True)
            .values_list("author__username", flat=True)
        )
        author_names.update(
            Post.objects.exclude(author__isnull=True)
            .values_list("author__username", flat=True)
        )
        author_names.update(
            Note.objects.exclude(author__isnull=True)
            .values_list("author__username", flat=True)
        )
        author_names.update(
            Dailypost.objects.exclude(author__isnull=True)
            .values_list("author__username", flat=True)
        )

        return Response({

            "content_types": [

                {
                    "value": "blog",
                    "label": "Articles"
                },

                {
                    "value": "post",
                    "label": "Educational Posts"
                },

                {
                    "value": "note",
                    "label": "Learning Notes"
                },

                {
                    "value": "daily",
                    "label": "Daily Posts"
                },

            ],

            "categories": list(categories),

            "topics": list(topics),

            "authors": [
                {
                    "username": username,
                    "label": username.replace("_", " ").replace(".", " "),
                }
                for username in sorted(author_names, key=str.lower)
                if username
            ],

            "ordering": [

                "newest",
                "oldest",
                "most_viewed",
                "most_liked",
                "title"

            ],

        })


# =====================================================
# UNIFIED LEGACY + NEW CONTENT DISCOVERY
# =====================================================

class UnifiedDiscoveryView(APIView):

    permission_classes = [
        permissions.AllowAny
    ]

    def get(self, request):

        params = request.query_params

        search = params.get("q", "").strip()

        content_type = params.get("type", "").strip()

        category = params.get("category", "").strip()

        topic = params.get("topic", "").strip()

        author = params.get("author", "").strip()

        date_from = params.get("date_from", "").strip()

        date_to = params.get("date_to", "").strip()

        ordering = params.get("ordering", "newest")

        page = params.get("page", "1")

        page_size = params.get("page_size", "12")

        # =============================================
        # VALIDATION
        # =============================================

        if len(search) > 200:

            raise ValidationError({
                "q": "Search query cannot exceed 200 characters."
            })

        if len(author) > 150:

            raise ValidationError({
                "author": "Author username is too long."
            })

        try:

            page = int(page)

            page_size = int(page_size)

        except (ValueError, TypeError):

            raise ValidationError({
                "page": "Page and page_size must be integers."
            })

        if page < 1:

            raise ValidationError({
                "page": "Page must be greater than zero."
            })

        if page_size < 1 or page_size > 50:

            raise ValidationError({
                "page_size": "Page size must be between 1 and 50."
            })

        valid_types = [

            "blog",
            "post",
            "daily",
            "note",
            "legacy_post",
            "legacy_note",
            "legacy_daily",

        ]

        if content_type and content_type not in valid_types:

            raise ValidationError({
                "type": "Invalid content type."
            })

        valid_ordering = [

            "newest",
            "oldest",
            "most_viewed",
            "most_liked",
            "title",

        ]

        if ordering not in valid_ordering:

            raise ValidationError({
                "ordering": "Invalid ordering option."
            })

        # =============================================
        # DATE VALIDATION
        # =============================================

        parsed_from = None

        parsed_to = None

        if date_from:

            parsed_from = parse_date(date_from)

            if not parsed_from:

                raise ValidationError({
                    "date_from": "Use YYYY-MM-DD format."
                })

        if date_to:

            parsed_to = parse_date(date_to)

            if not parsed_to:

                raise ValidationError({
                    "date_to": "Use YYYY-MM-DD format."
                })

        if parsed_from and parsed_to:

            if parsed_from > parsed_to:

                raise ValidationError({
                    "date_to": "End date cannot be earlier than start date."
                })

        results = []

        # =============================================
        # NEW PUBLISHING CONTENT
        # =============================================

        new_content = public_content_queryset().annotate(
            likes_total=Count("likes", distinct=True)
        )

        if content_type in ["blog", "post", "note", "daily"]:

            new_content = new_content.filter(
                content_type=content_type
            )

        elif content_type in [
            "legacy_post",
            "legacy_note",
            "legacy_daily",
        ]:

            new_content = new_content.none()

        # ---------------------------------------------
        # SEARCH
        # ---------------------------------------------

        if search:

            new_content = new_content.filter(

                Q(title__icontains=search)

                | Q(excerpt__icontains=search)

                | Q(body__icontains=search)

                | Q(author__username__icontains=search)

            )

        # ---------------------------------------------
        # CATEGORY
        # ---------------------------------------------

        if category:

            new_content = new_content.filter(
                category__slug=category
            )

        # ---------------------------------------------
        # TOPIC
        # ---------------------------------------------

        if topic:

            new_content = new_content.filter(
                topic__slug=topic
            )

        # ---------------------------------------------
        # AUTHOR
        # ---------------------------------------------

        if author:

            new_content = new_content.filter(
                author__username__iexact=author
            )

        # ---------------------------------------------
        # PUBLICATION DATE
        # ---------------------------------------------

        if parsed_from:

            new_content = new_content.filter(
                published_at__date__gte=parsed_from
            )

        if parsed_to:

            new_content = new_content.filter(
                published_at__date__lte=parsed_to
            )

        # ---------------------------------------------
        # BUILD NEW CONTENT RESULTS
        # ---------------------------------------------

        for item in new_content:

            results.append({

                "id": str(item.id),

                "title": item.title,

                "slug": item.slug,

                "content_type": item.content_type,

                "source": "publishing",

                "excerpt": item.excerpt or _plain_excerpt(item.body),

                "image": (
                    request.build_absolute_uri(item.image.url)
                    if item.image else None
                ),

                "author": item.author.username if item.author else "EnglishNote",

                "author_username": item.author.username if item.author else "EnglishNote",

                "author_avatar": _author_avatar_url(item.author, request),

                "category_name": (
                    item.category.name
                    if item.category else None
                ),

                "topic_name": (
                    item.topic.name
                    if item.topic else None
                ),

                "topic_id": item.topic_id,
                "topic_slug": item.topic.slug if item.topic else None,
                "subject_slug": (
                    item.topic.subject.slug
                    if item.topic and item.topic.subject else None
                ),

                "url": f"/content/{item.slug}",

                "views": item.views,

                "likes": item.likes_total,

                "created_at": item.created_at,

                "published_at": item.published_at,

            })

        # =============================================
        # LEGACY POSTS
        # =============================================

        posts = Post.objects.select_related(
            "category",
            "author",
            "author__community_profile",
        )

        if content_type not in [
            "",
            "post",
            "legacy_post",
        ]:

            posts = posts.none()

        if search:

            posts = posts.filter(

                Q(title__icontains=search)

                | Q(content__icontains=search)

            )

        if category:

            posts = posts.filter(
                category__slug=category
            )

        if parsed_from:
            posts = posts.filter(created_at__date__gte=parsed_from)

        if parsed_to:
            posts = posts.filter(created_at__date__lte=parsed_to)

        if topic:

            posts = posts.none()

        if author:
            posts = posts.filter(author__username__iexact=author)

        for item in posts:

            results.append({

                "id": f"legacy-post-{item.id}",

                "title": item.title,

                "slug": item.slug,

                "content_type": "legacy_post",

                "source": "legacy",

                "excerpt": _plain_excerpt(item.content),

                "image": (
                    request.build_absolute_uri(item.image.url)
                    if item.image else None
                ),

                "author": item.author.username if item.author else "EnglishNote",

                "author_username": item.author.username if item.author else "EnglishNote",

                "author_avatar": _author_avatar_url(item.author, request),

                "category_name": (
                    item.category.name
                    if item.category else None
                ),

                "topic_name": None,

                "url": f"/posts/{item.slug}",

                "views": item.views,

                "likes": item.likes,

                "created_at": item.created_at,

                "published_at": item.created_at,

            })

        # =============================================
        # LEGACY NOTES
        # =============================================

        notes = Note.objects.select_related(
            "topic",
            "topic__subject",
            "author",
            "author__community_profile",
        )

        if content_type not in [
            "",
            "note",
            "legacy_note",
        ]:

            notes = notes.none()

        if search:

            notes = notes.filter(

                Q(title__icontains=search)

                | Q(content__icontains=search)

                | Q(topic__name__icontains=search)

                | Q(topic__subject__title__icontains=search)

            )

        if category:

            notes = notes.none()

        if topic:

            notes = notes.filter(
                topic__slug=topic
            )

        if parsed_from:
            notes = notes.filter(created_at__date__gte=parsed_from)

        if parsed_to:
            notes = notes.filter(created_at__date__lte=parsed_to)

        if author:
            notes = notes.filter(author__username__iexact=author)

        for item in notes:

            subject_slug = (
                item.topic.subject.slug
                if item.topic.subject else ""
            )

            results.append({

                "id": f"legacy-note-{item.id}",

                "title": item.title,

                "slug": item.slug,

                "content_type": "legacy_note",

                "source": "legacy",

                "excerpt": _plain_excerpt(item.content),

                "image": (
                    request.build_absolute_uri(item.image.url)
                    if item.image else None
                ),

                "author": item.author.username if item.author else "EnglishNote",

                "author_username": item.author.username if item.author else "EnglishNote",

                "author_avatar": _author_avatar_url(item.author, request),

                "category_name": (
                    item.topic.subject.title
                    if item.topic.subject else None
                ),

                "topic_name": item.topic.name,
                "topic_id": item.topic_id,
                "topic_slug": item.topic.slug,
                "subject_slug": subject_slug,

                "url": (
                    f"/notes/{subject_slug}/"
                    f"{item.topic.slug}/{item.slug}"
                ),

                "views": item.views,

                "likes": item.likes,

                "created_at": item.created_at,

                "published_at": item.created_at,

            })

        # =============================================
        # LEGACY DAILY POSTS
        # =============================================

        daily_posts = Dailypost.objects.select_related(
            "author",
            "author__community_profile",
        )

        if content_type not in [
            "",
            "daily",
            "legacy_daily",
        ]:

            daily_posts = daily_posts.none()

        if search:

            daily_posts = daily_posts.filter(

                Q(title__icontains=search)

                | Q(content__icontains=search)

            )

        if category or topic:

            daily_posts = daily_posts.none()

        if parsed_from:
            daily_posts = daily_posts.filter(created_at__date__gte=parsed_from)

        if parsed_to:
            daily_posts = daily_posts.filter(created_at__date__lte=parsed_to)

        if author:
            daily_posts = daily_posts.filter(author__username__iexact=author)

        for item in daily_posts:

            results.append({

                "id": f"legacy-daily-{item.id}",

                "title": item.title,

                "slug": item.slug,

                "content_type": "legacy_daily",

                "source": "legacy",

                "excerpt": _plain_excerpt(item.content),

                "image": (
                    request.build_absolute_uri(item.image.url)
                    if item.image else None
                ),

                "author": item.author.username if item.author else "EnglishNote",

                "author_username": item.author.username if item.author else "EnglishNote",

                "author_avatar": _author_avatar_url(item.author, request),

                "category_name": None,

                "topic_name": None,

                "url": f"/daily-posts/{item.slug}",

                "views": item.views,

                "likes": item.likes,

                "created_at": item.created_at,

                "published_at": item.created_at,

            })

        # =============================================
        # COMBINED SORTING
        # =============================================

        if ordering == "newest":

            results.sort(
                key=lambda item: item["published_at"],
                reverse=True
            )

        elif ordering == "oldest":

            results.sort(
                key=lambda item: item["published_at"]
            )

        elif ordering == "most_viewed":

            results.sort(
                key=lambda item: item["views"],
                reverse=True
            )

        elif ordering == "most_liked":

            results.sort(
                key=lambda item: item["likes"],
                reverse=True
            )

        elif ordering == "title":

            results.sort(
                key=lambda item: item["title"].lower()
            )

        # =============================================
        # PAGINATION
        # =============================================

        total = len(results)

        start = (page - 1) * page_size

        end = start + page_size

        paginated_results = results[start:end]

        return Response({

            "count": total,

            "page": page,

            "page_size": page_size,

            "total_pages": (
                (total + page_size - 1) // page_size
            ),

            "results": paginated_results,

        })