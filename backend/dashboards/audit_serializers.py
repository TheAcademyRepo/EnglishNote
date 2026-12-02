from rest_framework import serializers

from .models import AuditLog


class AuditLogSerializer(serializers.ModelSerializer):

    actor_username = serializers.CharField(
        source="actor.username",
        read_only=True,
        default="System"
    )

    class Meta:

        model = AuditLog

        fields = [
            "id",
            "actor",
            "actor_username",
            "action",
            "description",
            "target_type",
            "target_id",
            "metadata",
            "created_at",
        ]

        read_only_fields = fields