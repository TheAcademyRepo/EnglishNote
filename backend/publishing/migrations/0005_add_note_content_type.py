from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("publishing", "0004_note_content_and_extended_seo"),
    ]

    operations = [
        migrations.AlterField(
            model_name="contentitem",
            name="content_type",
            field=models.CharField(
                choices=[
                    ("blog", "Blog Article"),
                    ("post", "Educational Post"),
                    ("note", "Learning Note"),
                    ("daily", "Daily Post"),
                ],
                max_length=20,
            ),
        ),
    ]
