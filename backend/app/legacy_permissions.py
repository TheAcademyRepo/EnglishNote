from rest_framework.permissions import BasePermission, SAFE_METHODS

from .roles import UserRole
from .role_permissions import get_user_role


ADMIN_ROLES = {
    UserRole.ADMINISTRATOR,
    UserRole.SUPER_ADMINISTRATOR,
}

POST_ROLES = ADMIN_ROLES | {
    UserRole.AUTHOR,
}

NOTE_ROLES = ADMIN_ROLES | {
    UserRole.AUTHOR,
    UserRole.EDITOR,
}


class LegacyPostPermission(BasePermission):
    """
    Public users can read posts.

    Authors can create posts and manage their own posts.

    Administrators can manage all posts.
    """

    message = "You do not have permission to manage this post."

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True

        user = request.user

        if not user or not user.is_authenticated:
            return False

        return get_user_role(user) in POST_ROLES

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True

        user = request.user
        role = get_user_role(user)

        if role in ADMIN_ROLES:
            return True

        return (
            role == UserRole.AUTHOR
            and obj.author_id == user.id
        )


class LegacyNotePermission(BasePermission):
    """
    Public users can read notes.

    Authors and editors can create notes and manage
    their own notes.

    Administrators can manage all notes.
    """

    message = "You do not have permission to manage this note."

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True

        user = request.user

        if not user or not user.is_authenticated:
            return False

        return get_user_role(user) in NOTE_ROLES

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True

        user = request.user
        role = get_user_role(user)

        if role in ADMIN_ROLES:
            return True

        return (
            role in {UserRole.AUTHOR, UserRole.EDITOR}
            and obj.author_id == user.id
        )


class LegacyDailyPostPermission(BasePermission):
    """
    Public users can read daily posts.

    Authors can create and manage their own daily posts.

    Administrators can manage all daily posts.
    """

    message = "You do not have permission to manage this daily post."

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True

        user = request.user

        if not user or not user.is_authenticated:
            return False

        return get_user_role(user) in POST_ROLES

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True

        user = request.user
        role = get_user_role(user)

        if role in ADMIN_ROLES:
            return True

        return (
            role == UserRole.AUTHOR
            and obj.author_id == user.id
        )