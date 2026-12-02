# Etrati-Web

Etrati: a free digital library of Georgian public-domain books, as EPUBs.

This is the website, [etrati.ge](https://etrati.ge): a Django + React app showing the
catalogue and serving the downloads. The EPUBs read well on any phone or e-reader.

The books themselves are kept apart from this code. Each is made with
[Booksmith](https://github.com/andriaberi/Booksmith) and published only once its rights are
checked.

## Development

The backend (`backend/`) is Django; the frontend (`frontend/`) is React on Vite, which
forwards `/api`, `/media` and EPUB downloads to Django.

```sh
make install       # .venv, backend and frontend packages, backend/.env from .env.example
make import        # books from BOOKS_DIR in backend/.env: one folder per book (.json, .epub, cover.png)
make dev           # Django on :8000 and React on :5173; open http://localhost:5173
```

The importer only takes books whose metadata says `"rights": "Public domain"`, and
running it again updates books already there. Set each book's category in the Django
admin (`/admin/`, after `make superuser`).

`make check` runs Django's checks, a check for missing migrations, and the backend and
frontend tests, as CI does on every push. `make help` lists everything else.

| `backend/.env` | |
|---|---|
| `DJANGO_DEBUG` | `1` for local work: a throwaway secret key, and Django serves covers and EPUBs itself |
| `DJANGO_SECRET_KEY`, `DJANGO_ALLOWED_HOSTS` | Required when `DJANGO_DEBUG` isn't `1` |
| `BOOKS_DIR` | The folder `make import` reads books from |

## License

[GNU AGPL-3.0](LICENSE) or later, © 2026 Andria Beridze.
