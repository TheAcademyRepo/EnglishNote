from rest_framework.permissions import BasePermission, SAFE_METHODS

from .roles import UserRole
from .role_permissions import (
    get_user_role,
    can_manage_topics_and_lessons,
    is_authorized_administrator,
)


class SubjectPermission(BasePermission):

    def has_permission(self, request, view):

        if request.method in SAFE_METHODS:
            return True

        return can_manage_topics_and_lessons(request.user)


class TopicPermission(BasePermission):

    def has_permission(self, request, view):

        if request.method in SAFE_METHODS:
            return True

        return can_manage_topics_and_lessons(request.user)


class CategoryPermission(BasePermission):

    def has_permission(self, request, view):

        if request.method in SAFE_METHODS:
            return True

        return is_authorized_administrator(request.user)