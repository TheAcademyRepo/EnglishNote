from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("publishing", "0002_contentitem_seo_fields"),
    ]

    operations = [
        migrations.CreateModel(
            name="ContentViewEvent",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("content", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="view_events", to="publishing.contentitem")),
            ],
            options={"ordering": ["-created_at"]},
        ),
        migrations.AddIndex(
            model_name="contentviewevent",
            index=models.Index(fields=["content", "created_at"], name="publishing__content_e36534_idx"),
        ),
    ]
