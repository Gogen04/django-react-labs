from .base import *  # noqa: F403

SECRET_KEY = "local-testing-only-do-not-use-for-protected-deployments"
EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]
