from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("publishing", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="contentitem",
            name="seo_title",
            field=models.CharField(blank=True, help_text="Optional search-engine title. Falls back to the content title when empty.", max_length=255),
        ),
        migrations.AddField(
            model_name="contentitem",
            name="seo_description",
            field=models.CharField(blank=True, help_text="Optional search-engine description.", max_length=320),
        ),
    ]
