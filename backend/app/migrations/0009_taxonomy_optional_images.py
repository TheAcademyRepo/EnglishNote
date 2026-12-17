from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("app", "0008_comment_user_postbookmark")]

    operations = [
        migrations.AddField(model_name="subject", name="image", field=models.ImageField(blank=True, null=True, upload_to="subjects/")),
        migrations.AddField(model_name="topic", name="image", field=models.ImageField(blank=True, null=True, upload_to="topics/")),
        migrations.AddField(model_name="category", name="image", field=models.ImageField(blank=True, null=True, upload_to="categories/")),
        migrations.AlterField(model_name="dailypost", name="title", field=models.CharField(blank=True, default="", max_length=255)),
    ]
