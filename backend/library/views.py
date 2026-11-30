from django.http import FileResponse, JsonResponse
from django.shortcuts import get_object_or_404
from django.urls import reverse
from django.views.decorators.http import require_GET

from .models import Book


@require_GET
def book_list(request):
    # shortcut: sends the whole catalogue and filters in the browser; add server-side search and paging past a few hundred books.
    books = [
        {
            "slug": b.slug,
            "title": b.title,
            "author": b.author,
            "year": b.year,
            "category": b.category,
            "cover": b.cover.url,
            "epub": reverse("library:download", args=[b.slug]),
        }
        for b in Book.objects.all()
    ]
    categories = [{"id": value, "label": label} for value, label in Book.Category.choices]
    return JsonResponse({"books": books, "categories": categories})


@require_GET
def download(request, slug):
    book = get_object_or_404(Book, slug=slug)
    return FileResponse(book.epub.open("rb"), as_attachment=True, filename=f"{book.title}.epub")
