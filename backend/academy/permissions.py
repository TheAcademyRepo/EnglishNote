from rest_framework.permissions import BasePermission, SAFE_METHODS
from app.role_permissions import get_user_role
from app.roles import UserRole

MANAGERS = {UserRole.AUTHOR, UserRole.EDITOR, UserRole.ADMINISTRATOR, UserRole.SUPER_ADMINISTRATOR}
ADMINS = {UserRole.ADMINISTRATOR, UserRole.SUPER_ADMINISTRATOR}

class CoursePermission(BasePermission):
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS: return True
        return bool(request.user.is_authenticated and get_user_role(request.user) in MANAGERS)
    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS: return obj.status == "published" or (request.user.is_authenticated and (obj.instructor_id == request.user.id or get_user_role(request.user) in ADMINS))
        return bool(request.user.is_authenticated and (obj.instructor_id == request.user.id or get_user_role(request.user) in ADMINS))
