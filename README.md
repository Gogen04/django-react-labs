# Учёт сотрудников

Учебная мини-ИС для ведения списка сотрудников и отделов.

## Запуск

```sh
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
docker compose up -d --wait db
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Администрирование доступно по адресу http://127.0.0.1:8000/admin/.

## API

Коллекции `/api/employees/` и `/api/departments/` принимают GET и POST.
На адресе с идентификатором доступны GET, PATCH, PUT и DELETE.

```sh
curl -H 'Accept: application/json' http://127.0.0.1:8000/api/employees/
```
