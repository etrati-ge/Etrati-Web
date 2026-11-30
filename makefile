# Default goal
.DEFAULT_GOAL := help

# Paths (relative)
BACKEND_DIR   := ./backend
FRONTEND_DIR  := ./frontend

PYTHON ?= .venv/bin/python
MANAGE := $(PYTHON) $(BACKEND_DIR)/manage.py

NPX_BIN := $(FRONTEND_DIR)/node_modules/.bin

# backend/.env sets BOOKS_DIR for `make import`; Django reads the same file itself.
-include $(BACKEND_DIR)/.env

# PHONY targets
.PHONY: help install install-backend install-frontend \
        dev run-backend run-frontend \
        import migrations migrate shell superuser check test clean

# Help (default)
help:
	@echo ""
	@echo "Setup:"
	@echo "  make install -------> Create .venv, install backend + frontend dependencies"
	@echo ""
	@echo "Development:"
	@echo "  make dev -----------> Run Django and React together"
	@echo "  make run-backend ---> Migrate and run the Django dev server (:8000)"
	@echo "  make run-frontend --> Run React (:5173, proxies /api, /media and downloads to :8000)"
	@echo ""
	@echo "Books and database:"
	@echo "  make import --------> Import books from BOOKS_DIR in backend/.env"
	@echo "  make migrations ----> Make migrations for the apps"
	@echo "  make migrate -------> Apply migrations"
	@echo "  make superuser -----> Create an admin login (to set categories at /admin/)"
	@echo "  make shell ---------> Django shell"
	@echo ""
	@echo "Checks:"
	@echo "  make check ---------> Django system check, migration check, backend + frontend tests"
	@echo "  make test ----------> Run backend and frontend tests"
	@echo ""
	@echo "  make clean ---------> Remove caches and build output"
	@echo ""

# Setup
install: install-backend install-frontend

install-backend:
	python3 -m venv .venv
	$(PYTHON) -m pip install -q --upgrade pip
	$(PYTHON) -m pip install -q -r $(BACKEND_DIR)/requirements.txt
	@[ -f $(BACKEND_DIR)/.env ] || cp $(BACKEND_DIR)/.env.example $(BACKEND_DIR)/.env

install-frontend:
	cd $(FRONTEND_DIR) && npm install

# Development
dev:
	$(NPX_BIN)/concurrently --names backend,frontend \
		"$(MAKE) run-backend" \
		"$(MAKE) run-frontend"

run-backend: migrate
	$(MANAGE) runserver

run-frontend:
	cd $(FRONTEND_DIR) && npm run dev

# Books and database
import: migrate
	@[ -n "$(BOOKS_DIR)" ] || { echo "Set BOOKS_DIR in $(BACKEND_DIR)/.env, or run: make import BOOKS_DIR=/path/to/Books"; exit 1; }
	$(MANAGE) import_books "$(BOOKS_DIR)"

migrations:
	$(MANAGE) makemigrations library

migrate:
	$(MANAGE) migrate

superuser:
	$(MANAGE) createsuperuser

shell:
	$(MANAGE) shell

# Checks
check:
	$(MANAGE) check
	$(MANAGE) makemigrations --check --dry-run
	$(MAKE) test

test:
	$(MANAGE) test library
	cd $(FRONTEND_DIR) && npm test

clean:
	rm -rf $(FRONTEND_DIR)/dist
	find . -name __pycache__ -not -path "./.venv/*" -not -path "*/node_modules/*" -exec rm -rf {} +
