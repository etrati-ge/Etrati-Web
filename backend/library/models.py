from django.db import models


class Book(models.Model):
    class Category(models.TextChoices):
        PROSE = "prose", "პროზა"
        POETRY = "poetry", "პოეზია"
        DRAMA = "drama", "დრამა"

    slug = models.SlugField(max_length=200, unique=True, allow_unicode=True)
    title = models.CharField(max_length=300)
    author = models.CharField(max_length=200)
    year = models.PositiveSmallIntegerField(null=True, blank=True)
    category = models.CharField(max_length=20, choices=Category.choices, blank=True)
    description = models.TextField(blank=True)
    cover = models.FileField(upload_to="covers/")
    epub = models.FileField(upload_to="epubs/")
    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-added_at", "-id"]

    def __str__(self):
        return f"{self.title} — {self.author}"
