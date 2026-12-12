from rest_framework import serializers
from django.contrib.auth import get_user_model

from .models import CommunityProfile, Follow

User = get_user_model()


class CommunityProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    full_name = serializers.SerializerMethodField()
    role = serializers.SerializerMethodField()
    is_following = serializers.SerializerMethodField()
    followers_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()

    class Meta:
        model = CommunityProfile
        fields = [
            "id", "username", "full_name", "role", "display_name", "bio",
            "avatar", "cover_image", "website", "location", "occupation",
            "is_following", "followers_count", "following_count", "created_at", "updated_at",
        ]
        read_only_fields = [
            "id", "username", "full_name", "role", "is_following",
            "followers_count", "following_count", "created_at", "updated_at",
        ]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        # Preserve profile details saved by the older UserProfile model.
        legacy = getattr(instance.user, "profile", None)
        if legacy:
            for field in ("display_name", "bio", "website", "location"):
                if not data.get(field):
                    data[field] = getattr(legacy, field, data.get(field))
            if not data.get("avatar") and legacy.avatar_url:
                data["avatar"] = legacy.avatar_url
        return data

    def get_full_name(self, obj):
        return obj.user.get_full_name()

    def get_role(self, obj):
        assignment = getattr(obj.user, "role_assignment", None)
        return assignment.role if assignment else "student"

    def get_is_following(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        return Follow.objects.filter(follower=request.user, following=obj.user).exists()

    def get_followers_count(self, obj):
        return Follow.objects.filter(following=obj.user).count()

    def get_following_count(self, obj):
        return Follow.objects.filter(follower=obj.user).count()


class UserSummarySerializer(serializers.ModelSerializer):
    display_name = serializers.SerializerMethodField()
    avatar = serializers.SerializerMethodField()
    followers_count = serializers.SerializerMethodField()
    is_following = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "username", "display_name", "avatar", "followers_count", "is_following"]

    def get_display_name(self, obj):
        profile = getattr(obj, "community_profile", None)
        return profile.display_name if profile and profile.display_name else obj.username

    def get_avatar(self, obj):
        profile = getattr(obj, "community_profile", None)
        if profile and profile.avatar:
            request = self.context.get("request")
            return request.build_absolute_uri(profile.avatar.url) if request else profile.avatar.url
        return None

    def get_followers_count(self, obj):
        return Follow.objects.filter(following=obj).count()

    def get_is_following(self, obj):
        request = self.context.get("request")
        return bool(request and request.user.is_authenticated and Follow.objects.filter(follower=request.user, following=obj).exists())


class PeopleDirectorySerializer(serializers.ModelSerializer):
    display_name = serializers.SerializerMethodField()
    full_name = serializers.SerializerMethodField()
    role = serializers.CharField(source="role_assignment.role", read_only=True)
    bio = serializers.SerializerMethodField()
    avatar = serializers.SerializerMethodField()
    cover_image = serializers.SerializerMethodField()
    followers_count = serializers.IntegerField(source="directory_followers_count", read_only=True)
    following_count = serializers.SerializerMethodField()
    is_following = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id", "username", "display_name", "full_name", "role", "bio",
            "avatar", "cover_image", "followers_count", "following_count",
            "is_following", "date_joined",
        ]

    def _profile(self, obj):
        return getattr(obj, "community_profile", None)

    def get_display_name(self, obj):
        profile = self._profile(obj)
        if profile and profile.display_name:
            return profile.display_name
        legacy = getattr(obj, "profile", None)
        if legacy and legacy.display_name:
            return legacy.display_name
        return obj.get_full_name() or obj.username

    def get_full_name(self, obj):
        return obj.get_full_name()

    def get_bio(self, obj):
        profile = self._profile(obj)
        if profile and profile.bio:
            return profile.bio
        legacy = getattr(obj, "profile", None)
        return legacy.bio if legacy else ""

    def _media_url(self, obj, field_name):
        profile = self._profile(obj)
        file_value = getattr(profile, field_name, None) if profile else None
        if file_value:
            try:
                url = file_value.url
                request = self.context.get("request")
                return request.build_absolute_uri(url) if request else url
            except (ValueError, AttributeError):
                pass
        if field_name == "avatar":
            legacy = getattr(obj, "profile", None)
            return legacy.avatar_url if legacy and legacy.avatar_url else None
        return None

    def get_avatar(self, obj):
        return self._media_url(obj, "avatar")

    def get_cover_image(self, obj):
        return self._media_url(obj, "cover_image")

    def get_following_count(self, obj):
        return Follow.objects.filter(follower=obj).count()

    def get_is_following(self, obj):
        request = self.context.get("request")
        return bool(
            request and request.user.is_authenticated
            and Follow.objects.filter(follower=request.user, following=obj).exists()
        )
