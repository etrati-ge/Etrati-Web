import json
import re
from pathlib import Path

from django.core.files import File
from django.core.management.base import BaseCommand, CommandError

from library.models import Book


def parse_year(date):
    match = re.match(r"\d{4}", str(date or ""))
    return int(match.group()) if match else None


class Command(BaseCommand):
    help = (
        "Import books from a folder of Booksmith outputs: one subfolder per book holding "
        "its .json, .epub and cover.png. The subfolder name becomes the book's URL slug. "
        "Re-running updates books already imported."
    )

    def add_arguments(self, parser):
        parser.add_argument("folder", type=Path)

    def handle(self, folder, **options):
        if not folder.is_dir():
            raise CommandError(f"Not a folder: {folder}")

        for book_dir in sorted(p for p in folder.iterdir() if p.is_dir()):
            jsons, epubs = list(book_dir.glob("*.json")), list(book_dir.glob("*.epub"))
            cover = book_dir / "cover.png"
            if len(jsons) != 1 or len(epubs) != 1 or not cover.is_file():
                self.stderr.write(f"Skipped {book_dir.name}: needs exactly one .json, one .epub and cover.png")
                continue

            meta = json.loads(jsons[0].read_text(encoding="utf-8"))["metadata"]
            # Only rights-checked books go public (see README).
            if meta.get("rights") != "Public domain":
                self.stderr.write(f"Skipped {book_dir.name}: rights are {meta.get('rights')!r}, not 'Public domain'")
                continue

            slug = book_dir.name
            book = Book.objects.filter(slug=slug).first() or Book(slug=slug)
            book.title = meta["title"]
            book.author = meta["author"]
            book.year = parse_year(meta.get("date"))
            book.description = meta.get("description") or ""
            if meta.get("category") in Book.Category.values:
                book.category = meta["category"]

            # Replace files instead of letting storage add a random suffix to the new copy.
            for field, src, name in [("cover", cover, f"{slug}.png"), ("epub", epubs[0], f"{slug}.epub")]:
                getattr(book, field).delete(save=False)
                with src.open("rb") as f:
                    getattr(book, field).save(name, File(f), save=False)
            created = book.pk is None
            book.save()
            self.stdout.write(f"{'Added' if created else 'Updated'} {book.title}")
