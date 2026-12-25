"""Loopback-only PhotoHub preview, using a fresh temporary database."""

from pathlib import Path
import tempfile
import secrets
import sys
import django
from django.conf import settings

base = Path(__file__).parent
tmp = tempfile.TemporaryDirectory()
apps = ["users", "studios", "calendar_app", "clients", "references"]
settings.configure(
    SECRET_KEY=secrets.token_urlsafe(),
    ROOT_URLCONF="photohub.urls",
    ALLOWED_HOSTS=["127.0.0.1", "localhost"],
    INSTALLED_APPS=[
        "django.contrib." + n
        for n in (
            "admin",
            "auth",
            "contenttypes",
            "sessions",
            "messages",
            "staticfiles",
        )
    ]
    + apps,
    DATABASES={
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": str(Path(tmp.name) / "demo.db"),
        }
    },
    AUTH_USER_MODEL="users.CustomUser",
    DEFAULT_AUTO_FIELD="django.db.models.AutoField",
    MIGRATION_MODULES={n: None for n in apps},
    LOGIN_URL="/login/",
    LANGUAGE_CODE="ru",
    EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
    STATIC_URL="/static/",
    MEDIA_URL="/media/",
    MEDIA_ROOT=str(Path(tmp.name) / "media"),
    USE_TZ=True,
    TIME_ZONE="Asia/Yekaterinburg",
    MIDDLEWARE=[
        "django.contrib.sessions.middleware.SessionMiddleware",
        "django.middleware.csrf.CsrfViewMiddleware",
        "django.contrib.auth.middleware.AuthenticationMiddleware",
        "django.contrib.messages.middleware.MessageMiddleware",
    ],
    TEMPLATES=[
        {
            "BACKEND": "django.template.backends.django.DjangoTemplates",
            "DIRS": [base / "templates"],
            "APP_DIRS": True,
            "OPTIONS": {
                "context_processors": [
                    "django.template.context_processors.request",
                    "django.contrib.auth.context_processors.auth",
                    "django.contrib.messages.context_processors.messages",
                ]
            },
        }
    ],
)
django.setup()
from django.core.management import call_command
from django.template.loader import get_template
from django.utils import timezone
from datetime import timedelta
from users.models import CustomUser
from studios.models import Studio
from clients.models import Client
from calendar_app.models import Event
from django.test import Client as Browser
from django.urls import reverse


def main():
    call_command("migrate", run_syncdb=True, verbosity=0)
    password = secrets.token_hex(6)
    user = CustomUser.objects.create_user(
        username="demo",
        first_name="Анна",
        last_name="М.",
        email="demo@example.com",
        password=password,
        email_confirmed=True,
    )
    t = timezone.localtime().replace(hour=10, minute=0, second=0, microsecond=0)
    for i, (name, client, place) in enumerate(
        [
            ("Портретная съёмка", "Мария", "Северный свет"),
            ("Лукбук коллекции", "Ольга", "Павильон 12"),
            ("Семейная серия", "Иван", "Сад"),
            ("Деловой портрет", "Елена", "Лофт 8"),
            ("Свадебная серия", "Кирилл", "Галерея"),
        ]
    ):
        customer = Client.objects.create(
            photographer=user, first_name=client, last_name="К."
        )
        studio = Studio.objects.create(
            name=place, created_by=user, city="Челябинск", full_address="Демо"
        )
        Event.objects.create(
            title=name,
            photographer=user,
            client=customer,
            studio=studio,
            start_datetime=t + timedelta(days=i, hours=i),
        )
    if "--test" in sys.argv:
        templates = list((base / "templates").rglob("*.html"))
        for p in templates:
            get_template(p.relative_to(base / "templates").as_posix())
        browser = Browser(HTTP_HOST="localhost")
        assert browser.get("/calendar/").status_code == 302
        assert (
            browser.post(
                "/login/", {"username": user.email, "password": password}
            ).status_code
            == 302
        )
        paths = [
            "/calendar/",
            "/calendar/events/add/",
            "/calendar/events/add/?filter=post",
            "/clients/",
            "/studios/",
            "/references/",
            "/profile/",
            "/references/categories/",
            "/clients/add/",
            "/studios/add/",
            "/studios/search/",
            "/references/search/",
            "/calendar/events/1/",
            "/clients/1/",
            "/studios/1/",
            "/calendar/events/1/edit/",
            "/calendar/events/1/delete/",
        ]
        for path in paths:
            result = browser.get(path)
            assert result.status_code == 200, (path, result.status_code)
        assert "Портретная съёмка" in browser.get("/calendar/").content.decode()
        assert (
            "Портретная съёмка"
            not in browser.get("/calendar/?filter=post").content.decode()
        )
        print("templates", len(templates), "pages", len(paths))
    else:
        print("http://127.0.0.1:8013/login/", user.email, password, flush=True)
        call_command("runserver", "127.0.0.1:8013", use_reloader=False)


if __name__ == "__main__":
    main()
