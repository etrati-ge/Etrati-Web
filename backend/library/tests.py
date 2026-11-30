import json
import shutil
import tempfile
from io import StringIO
from pathlib import Path

from django.core.management import call_command
from django.test import SimpleTestCase, TestCase, override_settings

from .management.commands.import_books import parse_year
from .models import Book


class ParseYearTests(SimpleTestCase):
    def test_reads_the_year_from_any_date_shape(self):
        self.assertEqual(parse_year("1887"), 1887)
        self.assertEqual(parse_year(1887), 1887)
        self.assertEqual(parse_year("1887-05-01"), 1887)

    def test_missing_or_unreadable_dates_give_none(self):
        for date in (None, "", "უცნობი", "87"):
            self.assertIsNone(parse_year(date))


def make_book(root, name, **meta):
    d = Path(root) / name
    d.mkdir()
    metadata = {"title": name, "author": "ილია ჭავჭავაძე", "date": None, "rights": "Public domain", "description": ""}
    metadata.update(meta)
    (d / f"{name}.json").write_text(json.dumps({"metadata": metadata, "blocks": []}), encoding="utf-8")
    (d / f"{name}.epub").write_bytes(b"epub-bytes")
    (d / "cover.png").write_bytes(b"png-bytes")


class ImportAndApiTests(TestCase):
    def setUp(self):
        self.media = tempfile.mkdtemp()
        self.src = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.media)
        self.addCleanup(shutil.rmtree, self.src)
        override = override_settings(MEDIA_ROOT=self.media)
        override.enable()
        self.addCleanup(override.disable)

    def run_import(self):
        call_command("import_books", self.src, stdout=StringIO(), stderr=StringIO())

    def test_imports_public_domain_and_skips_the_rest(self):
        make_book(self.src, "ოთარაანთ-ქვრივი", title="ოთარაანთ ქვრივი", date="1887")
        make_book(self.src, "უცნობი", rights="All rights reserved")
        self.run_import()
        book = Book.objects.get()
        self.assertEqual((book.slug, book.title, book.year), ("ოთარაანთ-ქვრივი", "ოთარაანთ ქვრივი", 1887))

    def test_reimport_updates_without_duplicating_files(self):
        make_book(self.src, "გლახის-ნაამბობი")
        self.run_import()
        self.run_import()
        book = Book.objects.get()
        self.assertEqual(book.epub.name, "epubs/გლახის-ნაამბობი.epub")
        self.assertEqual(len(list(Path(self.media, "epubs").iterdir())), 1)

    def test_list_and_download(self):
        make_book(self.src, "გლახის-ნაამბობი", title="გლახის ნაამბობი")
        self.run_import()
        data = self.client.get("/api/books/").json()
        self.assertEqual(data["books"][0]["title"], "გლახის ნაამბობი")
        self.assertEqual({c["id"] for c in data["categories"]}, {"prose", "poetry", "drama"})

        response = self.client.get(data["books"][0]["epub"])
        self.assertEqual(response.status_code, 200)
        self.assertEqual(b"".join(response.streaming_content), b"epub-bytes")
        self.assertIn("attachment", response["Content-Disposition"])

    def test_download_unknown_book_is_404(self):
        self.assertEqual(self.client.get("/books/არარის/download/").status_code, 404)

    def test_skips_folders_missing_a_file(self):
        make_book(self.src, "უყდო")
        (Path(self.src) / "უყდო" / "cover.png").unlink()
        err = StringIO()
        call_command("import_books", self.src, stdout=StringIO(), stderr=err)
        self.assertFalse(Book.objects.exists())
        self.assertIn("უყდო", err.getvalue())

    def test_takes_a_known_category_and_ignores_unknown_ones(self):
        make_book(self.src, "ა", category="poetry")
        make_book(self.src, "ბ", category="science-fiction")
        self.run_import()
        self.assertEqual(Book.objects.get(slug="ა").category, "poetry")
        self.assertEqual(Book.objects.get(slug="ბ").category, "")

    def test_reimport_keeps_a_category_set_in_the_admin(self):
        make_book(self.src, "ა")
        self.run_import()
        Book.objects.filter(slug="ა").update(category="drama")
        self.run_import()
        self.assertEqual(Book.objects.get(slug="ა").category, "drama")

    def test_list_is_newest_first(self):
        make_book(self.src, "ა")
        self.run_import()
        make_book(self.src, "ბ")
        self.run_import()
        slugs = [b["slug"] for b in self.client.get("/api/books/").json()["books"]]
        self.assertEqual(slugs, ["ბ", "ა"])

    def test_endpoints_are_read_only(self):
        self.assertEqual(self.client.post("/api/books/").status_code, 405)

    def test_missing_folder_is_an_error(self):
        from django.core.management.base import CommandError

        with self.assertRaises(CommandError):
            call_command("import_books", Path(self.src) / "არარის")
