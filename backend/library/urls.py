from django.urls import path

from . import views

app_name = "library"

urlpatterns = [
    path("api/books/", views.book_list, name="book-list"),
    # str, not slug: book slugs are Georgian, which the slug converter rejects
    path("books/<str:slug>/download/", views.download, name="download"),
]
