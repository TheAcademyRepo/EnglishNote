# Django settings for EnglishNote.
# Supports local development and Railway production deployment.

from pathlib import Path
from datetime import timedelta
import os

import dj_database_url
from dotenv import load_dotenv


BASE_DIR = Path(__file__).resolve().parent.parent

# Load local .env without overwriting Railway environment variables.
load_dotenv(BASE_DIR / ".env", override=False)


# =========================================================
# SECURITY AND ENVIRONMENT
# =========================================================

DEBUG = os.getenv("DJANGO_DEBUG", "True").lower() in {
    "1", "true", "yes"
}

SECRET_KEY = os.getenv("DJANGO_SECRET_KEY")

if not SECRET_KEY:
    if DEBUG:
        SECRET_KEY = (
            "django-insecure-local-development-only-change-this-key"
        )
    else:
        raise RuntimeError(
            "DJANGO_SECRET_KEY must be configured in production."
        )


ALLOWED_HOSTS = [
    host.strip()
    for host in os.getenv(
        "DJANGO_ALLOWED_HOSTS",
        "127.0.0.1,localhost"
    ).split(",")
    if host.strip()
]

# Automatically include Railway's assigned public domain.
RAILWAY_PUBLIC_DOMAIN = os.getenv("RAILWAY_PUBLIC_DOMAIN")

if RAILWAY_PUBLIC_DOMAIN:
    ALLOWED_HOSTS.append(RAILWAY_PUBLIC_DOMAIN)


# =========================================================
# APPLICATIONS
# =========================================================

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    "django_ckeditor_5",
    "django_filters",

    "rest_framework",
    "rest_framework_simplejwt",
    "rest_framework_simplejwt.token_blacklist",

    "corsheaders",

    "app",
    "academy.apps.AcademyConfig",
    "security",
    "account_security",
    "publishing",
    "engagement",
    "notifications.apps.NotificationsConfig",
    "dashboards",
    "community.apps.CommunityConfig",
    "discovery.apps.DiscoveryConfig",
]


AUTH_USER_MODEL = "app.User"


# =========================================================
# MIDDLEWARE
# =========================================================

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",

    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]


# =========================================================
# URLS AND APPLICATION CONFIGURATION
# =========================================================

ROOT_URLCONF = "backend.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    }
]

WSGI_APPLICATION = "backend.wsgi.application"
ASGI_APPLICATION = "backend.asgi.application"


# =========================================================
# DATABASE
# =========================================================

DATABASE_URL = os.getenv("DATABASE_URL")

if DATABASE_URL:
    # Railway PostgreSQL connection.
    DATABASES = {
        "default": dj_database_url.parse(
            DATABASE_URL,
            conn_max_age=600,
            conn_health_checks=True,
        )
    }

else:
    # Local PostgreSQL connection.
    DATABASES = {
        "default": {
            "ENGINE": os.getenv(
                "DB_ENGINE",
                "django.db.backends.postgresql"
            ),
            "NAME": os.getenv("DB_NAME", "englishnote"),
            "USER": os.getenv("DB_USER", "englishnote_user"),
            "PASSWORD": os.getenv("DB_PASSWORD", ""),
            "HOST": os.getenv("DB_HOST", "127.0.0.1"),
            "PORT": os.getenv("DB_PORT", "5432"),
            "CONN_MAX_AGE": 600,
            "CONN_HEALTH_CHECKS": True,
        }
    }


# =========================================================
# PASSWORD VALIDATION
# =========================================================

AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "UserAttributeSimilarityValidator"
        )
    },
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "MinimumLengthValidator"
        ),
        "OPTIONS": {
            "min_length": 10
        }
    },
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "CommonPasswordValidator"
        )
    },
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "NumericPasswordValidator"
        )
    },
]


# =========================================================
# INTERNATIONALIZATION
# =========================================================

LANGUAGE_CODE = "en-us"

TIME_ZONE = "UTC"

USE_I18N = True

USE_TZ = True


# =========================================================
# STATIC AND MEDIA FILES
# =========================================================

STATIC_URL = "/static/"

STATIC_ROOT = BASE_DIR / "staticfiles"

STORAGES = {
    "default": {
        "BACKEND": "django.core.files.storage.FileSystemStorage",
    },
    "staticfiles": {
        "BACKEND": (
            "whitenoise.storage."
            "CompressedManifestStaticFilesStorage"
        ),
    },
}

MEDIA_URL = "/media/"

MEDIA_ROOT = BASE_DIR / "media"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"


# =========================================================
# DJANGO REST FRAMEWORK
# =========================================================

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ],

    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticatedOrReadOnly",
    ],

    "DEFAULT_FILTER_BACKENDS": [
        "django_filters.rest_framework.DjangoFilterBackend",
        "rest_framework.filters.SearchFilter",
        "rest_framework.filters.OrderingFilter",
    ],

    "DEFAULT_THROTTLE_CLASSES": [
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
        "rest_framework.throttling.ScopedRateThrottle",
    ],

    "DEFAULT_THROTTLE_RATES": {
        "anon": "100/hour",
        "user": "1000/hour",
        "login": "5/minute",
        "register": "30/hour",
        "password_reset": "3/hour",
        "auth_login": "5/minute",
        "auth_register": "5/hour",
        "auth_verify_email": "10/hour",
        "auth_resend_verification": "3/hour",
        "auth_forgot_password": "3/hour",
        "auth_reset_password": "5/hour",
    },
}


# =========================================================
# JWT AUTHENTICATION
# =========================================================

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=15),

    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),

    "ROTATE_REFRESH_TOKENS": True,

    "BLACKLIST_AFTER_ROTATION": True,

    "UPDATE_LAST_LOGIN": True,

    "AUTH_HEADER_TYPES": ("Bearer",),
}


# =========================================================
# FRONTEND CONFIGURATION
# =========================================================

FRONTEND_URL = os.getenv(
    "FRONTEND_URL",
    "http://localhost:5173"
).rstrip("/")


# =========================================================
# EMAIL CONFIGURATION
# =========================================================

EMAIL_BACKEND = os.getenv(
    "EMAIL_BACKEND",
    "django.core.mail.backends.smtp.EmailBackend"
)

EMAIL_HOST = os.getenv(
    "EMAIL_HOST",
    "smtp.gmail.com"
)

EMAIL_PORT = int(
    os.getenv("EMAIL_PORT", "587")
)

EMAIL_USE_TLS = os.getenv(
    "EMAIL_USE_TLS",
    "True"
).lower() in {"1", "true", "yes"}

EMAIL_HOST_USER = os.getenv(
    "EMAIL_HOST_USER",
    ""
)

EMAIL_HOST_PASSWORD = os.getenv(
    "EMAIL_HOST_PASSWORD",
    ""
)

DEFAULT_FROM_EMAIL = os.getenv(
    "DEFAULT_FROM_EMAIL",
    EMAIL_HOST_USER
)


# =========================================================
# CORS CONFIGURATION
# =========================================================

CORS_ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]


# =========================================================
# CSRF CONFIGURATION
# =========================================================

CSRF_TRUSTED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CSRF_TRUSTED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]


# =========================================================
# RAILWAY PROXY CONFIGURATION
# =========================================================

SECURE_PROXY_SSL_HEADER = (
    "HTTP_X_FORWARDED_PROTO",
    "https"
)

USE_X_FORWARDED_HOST = True


# =========================================================
# CKEDITOR CONFIGURATION
# =========================================================

CKEDITOR_5_CONFIGS = {
    "default": {
        "toolbar": {
            "items": [
                # Text formatting
                "heading",
                "|",
                "fontFamily",
                "fontSize",
                "fontColor",
                "fontBackgroundColor",
                "|",

                # Basic formatting
                "bold",
                "italic",
                "underline",
                "strikethrough",
                "subscript",
                "superscript",
                "highlight",
                "removeFormat",
                "|",

                # Paragraph formatting
                "alignment",
                "outdent",
                "indent",
                "|",

                # Lists
                "bulletedList",
                "numberedList",
                "todoList",
                "|",

                # Insert content
                "link",
                "imageUpload",
                "insertTable",
                "mediaEmbed",
                "blockQuote",
                "horizontalLine",
                "pageBreak",
                "|",

                # Code and advanced editing
                "code",
                "codeBlock",
                "specialCharacters",
                "findAndReplace",
                "sourceEditing",
                "showBlocks",
                "|",

                # History
                "undo",
                "redo",
            ],
            "shouldNotGroupWhenFull": False,
        },

        "image": {
            "toolbar": [
                "imageTextAlternative",
                "toggleImageCaption",
                "imageStyle:inline",
                "imageStyle:block",
                "imageStyle:side",
                "resizeImage",
            ],
        },

        "table": {
            "contentToolbar": [
                "tableColumn",
                "tableRow",
                "mergeTableCells",
                "tableProperties",
                "tableCellProperties",
            ],
        },

        "fontSize": {
            "options": [
                9,
                11,
                13,
                "default",
                17,
                19,
                21,
                25,
                29,
                35,
            ],
        },

        "fontFamily": {
            "options": [
                "default",
                "Arial",
                "Georgia",
                "Times New Roman",
                "Verdana",
                "Trebuchet MS",
            ],
        },

        "fontColor": {
            "colors": [
                {
                    "color": "#000000",
                    "label": "Black",
                },
                {
                    "color": "#434343",
                    "label": "Dark Gray",
                },
                {
                    "color": "#1C4587",
                    "label": "Dark Blue",
                },
                {
                    "color": "#1155CC",
                    "label": "Blue",
                },
                {
                    "color": "#38761D",
                    "label": "Green",
                },
                {
                    "color": "#BF9000",
                    "label": "Gold",
                },
                {
                    "color": "#CC0000",
                    "label": "Red",
                },
            ],
        },

        "fontBackgroundColor": {
            "colors": [
                {
                    "color": "#FFFF00",
                    "label": "Yellow",
                },
                {
                    "color": "#D9EAD3",
                    "label": "Light Green",
                },
                {
                    "color": "#CFE2F3",
                    "label": "Light Blue",
                },
                {
                    "color": "#FCE5CD",
                    "label": "Light Orange",
                },
                {
                    "color": "#F4CCCC",
                    "label": "Light Red",
                },
            ],
        },

        "heading": {
            "options": [
                {
                    "model": "paragraph",
                    "title": "Paragraph",
                    "class": "ck-heading_paragraph",
                },
                {
                    "model": "heading1",
                    "view": "h1",
                    "title": "Heading 1",
                    "class": "ck-heading_heading1",
                },
                {
                    "model": "heading2",
                    "view": "h2",
                    "title": "Heading 2",
                    "class": "ck-heading_heading2",
                },
                {
                    "model": "heading3",
                    "view": "h3",
                    "title": "Heading 3",
                    "class": "ck-heading_heading3",
                },
                {
                    "model": "heading4",
                    "view": "h4",
                    "title": "Heading 4",
                    "class": "ck-heading_heading4",
                },
            ],
        },

        "alignment": {
            "options": [
                "left",
                "center",
                "right",
                "justify",
            ],
        },

        "codeBlock": {
            "languages": [
                {
                    "language": "plaintext",
                    "label": "Plain text",
                },
                {
                    "language": "python",
                    "label": "Python",
                },
                {
                    "language": "javascript",
                    "label": "JavaScript",
                },
                {
                    "language": "typescript",
                    "label": "TypeScript",
                },
                {
                    "language": "html",
                    "label": "HTML",
                },
                {
                    "language": "css",
                    "label": "CSS",
                },
                {
                    "language": "json",
                    "label": "JSON",
                },
                {
                    "language": "bash",
                    "label": "Bash",
                },
                {
                    "language": "sql",
                    "label": "SQL",
                },
            ],
        },

        "mediaEmbed": {
            "previewsInData": True,
        },

        "language": "en",

        "height": 500,
    },
}

CKEDITOR_5_CUSTOM_CSS = "/static/app/css/englishnote-editor.css"
# =========================================================
# PRODUCTION SECURITY
# =========================================================

if not DEBUG:

    SECURE_CONTENT_TYPE_NOSNIFF = True

    SESSION_COOKIE_SECURE = True

    CSRF_COOKIE_SECURE = True

    SECURE_SSL_REDIRECT = os.getenv(
        "SECURE_SSL_REDIRECT",
        "False"
    ).lower() in {"1", "true", "yes"}

    SECURE_HSTS_SECONDS = int(
        os.getenv("SECURE_HSTS_SECONDS", "0")
    )

    SECURE_HSTS_INCLUDE_SUBDOMAINS = (
        SECURE_HSTS_SECONDS > 0
    )

    SECURE_HSTS_PRELOAD = (
        SECURE_HSTS_SECONDS > 0
    )

    SECURE_REFERRER_POLICY = "strict-origin-when-cross-origin"