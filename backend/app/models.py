from django.db import models
from django.utils.text import slugify
from django_ckeditor_5.fields import CKEditor5Field
from django.contrib.auth.models import AbstractUser
from django.conf import settings
from django.db.models import Q


class User(AbstractUser):
    email = models.EmailField(
        unique=True
    )

    email_verified = models.BooleanField(
        default=False
    )

class Subject (models.Model):
    title = models.CharField (max_length=1000, unique=True)
    slug = models.CharField(max_length=1000, unique=True, blank=True)
    image = models.ImageField(upload_to="subjects/", blank=True, null=True)


    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.title)
        super().save(*args, **kwargs)

    def __str__(self):
      return self.title


class Topic (models.Model):
    name = models.CharField (max_length=1000, unique=True)
    slug = models.CharField(max_length=1000, unique=True, blank=True)
    image = models.ImageField(upload_to="topics/", blank=True, null=True)
    subject = models.ForeignKey(
      Subject,
    on_delete=models.CASCADE,
    related_name="topics",
    null=True,
    blank=True,
      )

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
      return self.name





class Category(models.Model):

    name = models.CharField(
        max_length=1000,
        unique=True
    )

    image = models.ImageField(upload_to="categories/", blank=True, null=True)

    slug = models.SlugField(
        max_length=1000,
        unique=True,
        blank=True
    )

    def save(self, *args, **kwargs):

        if not self.slug:

            base_slug = slugify(self.name)
            slug = base_slug
            counter = 1

            while Category.objects.filter(
                slug=slug
            ).exclude(pk=self.pk).exists():

                slug = f"{base_slug}-{counter}"
                counter += 1

            self.slug = slug

        super().save(*args, **kwargs)

    def __str__(self):
        return self.name





class Post (models.Model):
    title = models.CharField(max_length=1000)
    slug = models.SlugField(
    max_length=255,
    unique=True,
    blank=True )
    content = CKEditor5Field("Content", config_name="default")
    image = models.ImageField(
      upload_to ="posts/",
      blank = True,
      null = True )
    created_at = models.DateTimeField(auto_now_add=True)
    views = models.PositiveIntegerField(default=0)
    likes = models.PositiveIntegerField(default=0)
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="legacy_posts",
    )
    category =  models.ForeignKey(
      Category,
      on_delete=models.CASCADE,
      related_name='posts')



    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.title)
        super().save(*args, **kwargs)

    def __str__(self):
      return self.title
# Create your models here.


class Note(models.Model):

    title = models.CharField(
        max_length=1000
    )

    slug = models.SlugField(
        max_length=1000,
        unique=True,
        blank=True
    )

    content = CKEditor5Field(
        "Content",
        config_name="default"
    )

    image = models.ImageField(
        upload_to="posts/",
        blank=True,
        null=True
    )

    topic = models.ForeignKey(
        Topic,
        on_delete=models.CASCADE,
        related_name="notes"
    )

    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="legacy_notes"
    )

    order = models.PositiveIntegerField(
        default=0,
        db_index=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    views = models.PositiveIntegerField(
        default=0
    )

    likes = models.PositiveIntegerField(
        default=0
    )

    class Meta:
        ordering = [
            "order",
            "created_at",
            "id"
        ]

        indexes = [
            models.Index(
                fields=["topic", "order"]
            )
        ]

    def save(self, *args, **kwargs):

        if not self.slug:
            base_slug = slugify(self.title)
            slug = base_slug
            counter = 1

            while Note.objects.filter(
                slug=slug
            ).exclude(pk=self.pk).exists():

                slug = f"{base_slug}-{counter}"
                counter += 1

            self.slug = slug

        super().save(*args, **kwargs)

    def __str__(self):
        return self.title

class NoteProgress(models.Model):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="learning_progress"
    )

    note = models.ForeignKey(
        Note,
        on_delete=models.CASCADE,
        related_name="student_progress"
    )

    progress_percent = models.PositiveSmallIntegerField(
        default=0
    )

    last_position = models.PositiveIntegerField(
        default=0,
        help_text="Last reading position in seconds."
    )

    completed = models.BooleanField(
        default=False
    )

    completed_at = models.DateTimeField(
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:

        constraints = [
            models.UniqueConstraint(
                fields=["user", "note"],
                name="unique_user_note_progress"
            )
        ]

        ordering = [
            "-updated_at"
        ]

        indexes = [
            models.Index(
                fields=["user", "completed"]
            )
        ]

    def __str__(self):

        return (
            f"{self.user.username} - "
            f"{self.note.title} - "
            f"{self.progress_percent}%"
        )


class NoteReadingHistory(models.Model):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="note_reading_history"
    )

    note = models.ForeignKey(
        Note,
        on_delete=models.CASCADE,
        related_name="reading_history"
    )

    read_count = models.PositiveIntegerField(
        default=1
    )

    first_read_at = models.DateTimeField(
        auto_now_add=True
    )

    last_read_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:

        constraints = [
            models.UniqueConstraint(
                fields=["user", "note"],
                name="unique_user_note_reading_history"
            )
        ]

        ordering = [
            "-last_read_at"
        ]

        indexes = [
            models.Index(
                fields=["user", "-last_read_at"]
            )
        ]

    def __str__(self):

        return (
            f"{self.user.username} read "
            f"{self.note.title}"
        )


class Dailypost (models.Model):

    title = models.CharField(max_length=255, blank=True, default="")
    slug = models.SlugField(unique=True)
    content = CKEditor5Field("Content", config_name="default")
    created_at = models.DateTimeField(auto_now_add=True)
    views = models.PositiveIntegerField(default=0)
    likes = models.PositiveIntegerField(default=0)
    image = models.ImageField(
      blank = True,
      null = True,
      upload_to ="posts/" )

    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="legacy_daily_posts",
    )
    def save(self, *args, **kwargs):
        if not self.slug:
          from django.utils import timezone
          base = slugify(self.title) or f"daily-post-{timezone.now().strftime('%Y%m%d%H%M%S%f')}"
          self.slug = base
        super().save(*args, **kwargs)

    def __str__(self):
      return self.title or "Daily Post"

class Comment(models.Model):

    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="comments"
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="legacy_comments"
    )

    parent = models.ForeignKey(
        "self",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="replies"
    )

    name = models.CharField(max_length=100)

    email = models.EmailField(blank=True)

    content = models.TextField()

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):

        return f"{self.name} - {self.post.title}"
    
    
class PostBookmark(models.Model):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="legacy_post_bookmarks"
    )

    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="bookmarks"
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "post"],
                name="unique_user_legacy_post_bookmark"
            )
        ]

        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user.username} bookmarked {self.post.title}"
class PostLike(models.Model):
    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="post_likes"
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True
    )

    visitor_id = models.CharField(
        max_length=255,
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["post", "user"],
                condition=Q(user__isnull=False),
                name="unique_user_post_like"
            ),
            models.UniqueConstraint(
                fields=["post", "visitor_id"],
                condition=Q(visitor_id__isnull=False),
                name="unique_visitor_post_like"
            ),
        ]

    def __str__(self):
        if self.user:
            return f"{self.user.username} liked {self.post.title}"

        return "Visitor liked {}".format(self.post.title)

# Create your models here.




# Role and profile models
from .role_models import UserProfile, RoleAssignment