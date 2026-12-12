from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("publishing", "0003_contentviewevent")]

    operations = [
        migrations.AddField("contentitem", "focus_keyword", models.CharField(blank=True, max_length=160)),
        migrations.AddField("contentitem", "canonical_url", models.URLField(blank=True, max_length=500)),
        migrations.AddField("contentitem", "og_title", models.CharField(blank=True, max_length=255)),
        migrations.AddField("contentitem", "og_description", models.CharField(blank=True, max_length=320)),
        migrations.AddField("contentitem", "no_index", models.BooleanField(default=False)),
        migrations.AddField("contentitem", "no_follow", models.BooleanField(default=False)),
    ]
