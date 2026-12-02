from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver

from publishing.models import ContentItem, ContentReview
from engagement.models import Like, Comment
from community.models import Follow

from .models import Notification


# =====================================================
# LIKE NOTIFICATIONS
# =====================================================

@receiver(post_save, sender=Like)
def create_like_notification(sender, instance, created, **kwargs):

    if not created:
        return

    content = instance.content
    actor = instance.user
    recipient = content.author

    if recipient.pk == actor.pk:
        return

    Notification.objects.create(
        recipient=recipient,
        actor=actor,
        notification_type=Notification.NotificationType.LIKE,
        content=content,
        message=f"{actor.username} liked your content."
    )


# =====================================================
# COMMENT AND REPLY NOTIFICATIONS
# =====================================================

@receiver(post_save, sender=Comment)
def create_comment_notification(sender, instance, created, **kwargs):

    if not created:
        return

    content = instance.content
    actor = instance.user

    recipients = set()

    # Notify content author.
    if content.author_id != actor.pk:
        recipients.add(content.author_id)

    # Notify parent comment author.
    if instance.parent_id:

        parent_author_id = instance.parent.user_id

        if parent_author_id != actor.pk:
            recipients.add(parent_author_id)

    for recipient_id in recipients:

        notification_type = (
            Notification.NotificationType.REPLY
            if instance.parent_id
            else Notification.NotificationType.COMMENT
        )

        message = (
            f"{actor.username} replied to your comment."
            if instance.parent_id
            else f"{actor.username} commented on your content."
        )

        Notification.objects.create(
            recipient_id=recipient_id,
            actor=actor,
            notification_type=notification_type,
            content=content,
            comment=instance,
            message=message
        )


# =====================================================
# EDITORIAL REVIEW NOTIFICATIONS
# =====================================================

@receiver(post_save, sender=ContentReview)
def notify_author_about_review(sender, instance, created, **kwargs):

    if not created:
        return

    content = instance.content
    reviewer = instance.reviewer

    if content.author_id == reviewer.pk:
        return

    decision = instance.decision

    if decision == ContentReview.Decision.APPROVED:

        message = (
            "Your content has been recommended for final approval "
            "or approved by an administrator."
        )

    elif decision == ContentReview.Decision.REVISION:

        message = (
            "Your content requires revision. "
            "Please check the editorial feedback."
        )

    elif decision == ContentReview.Decision.REJECTED:

        message = (
            "Your content was rejected. "
            "Please check the editorial feedback."
        )

    else:
        return

    if instance.feedback:
        message = f"{message} Feedback: {instance.feedback[:120]}"

    Notification.objects.create(
        recipient=content.author,
        actor=reviewer,
        notification_type=Notification.NotificationType.REVIEW,
        content=content,
        message=message
    )


# =====================================================
# REMEMBER PREVIOUS PUBLICATION STATUS
# =====================================================

@receiver(pre_save, sender=ContentItem)
def remember_previous_content_status(sender, instance, **kwargs):

    if not instance.pk:

        instance._previous_status = None

        return

    instance._previous_status = (
        ContentItem.objects
        .filter(pk=instance.pk)
        .values_list("status", flat=True)
        .first()
    )


# =====================================================
# PUBLICATION NOTIFICATIONS
# =====================================================

@receiver(post_save, sender=ContentItem)
def notify_followers_when_content_is_published(
    sender,
    instance,
    created,
    **kwargs
):

    previous_status = getattr(
        instance,
        "_previous_status",
        None
    )

    was_published = (
        previous_status == ContentItem.Status.PUBLISHED
    )

    is_published = (
        instance.status == ContentItem.Status.PUBLISHED
    )

    if not is_published or was_published:
        return

    followers = Follow.objects.filter(
        following=instance.author
    ).exclude(
        follower=instance.author
    ).values_list(
        "follower_id",
        flat=True
    )

    notifications_to_create = [

        Notification(
            recipient_id=follower_id,
            actor=instance.author,
            notification_type=Notification.NotificationType.PUBLISHED,
            content=instance,
            message=f"{instance.author.username} published new content: {instance.title}"
        )

        for follower_id in followers

    ]

    if notifications_to_create:

        Notification.objects.bulk_create(
            notifications_to_create
        )