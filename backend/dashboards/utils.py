from .models import AuditLog


def record_activity(
    actor,
    action,
    description,
    target_type="",
    target_id="",
    metadata=None,
):

    return AuditLog.objects.create(

        actor=actor,

        action=action,

        description=description,

        target_type=str(target_type),

        target_id=str(target_id),

        metadata=metadata or {},

    )