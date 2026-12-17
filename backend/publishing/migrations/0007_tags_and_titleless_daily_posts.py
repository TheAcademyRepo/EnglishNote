from django.db import migrations, models
import django.db.models.deletion
from django.utils.text import slugify


class Migration(migrations.Migration):
    dependencies = [("publishing", "0006_merge_20261215_0124")]

    operations = [
        migrations.CreateModel(
            name="ContentTag",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=60, unique=True)),
                ("slug", models.SlugField(max_length=80, unique=True)),
            ],
            options={"ordering": ["name"]},
        ),
        migrations.AddField(
            model_name="contentitem", name="tags",
            field=models.ManyToManyField(blank=True, related_name="content_items", to="publishing.contenttag"),
        ),
        migrations.AlterField(
            model_name="contentitem", name="title",
            field=models.CharField(blank=True, default="", max_length=255),
        ),
    ]
