# Учёт сотрудников

Учебная мини-ИС для ведения списка сотрудников и отделов.

## Запуск

```sh
python -m venv .venv
source .venv/bin/activate
pip install -r requirements/dev.txt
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

## Смена модели пользователя в лабораторной №3

Схему учебной базы создают заново после выгрузки сотрудников и отделов.
Исходная миграция Django Admin создала внешний ключ журнала действий к
`auth_user`. После смены `AUTH_USER_MODEL` этот ключ должен вести в
`accounts_user`. Django ожидает кастомную модель в первой миграции её
приложения. На чистой базе порядок зависимостей сразу будет корректным.

Демонстрационные записи можно загрузить командой
`python manage.py loaddata employees_demo`.
Для своих данных перед пересозданием учебной базы сохраните их командой
`python manage.py dumpdata employees --indent 2 > employees_data.json`.

## Разработка в Docker

```sh
cp .env.example .env
docker compose up -d --build --wait
docker compose exec web python manage.py migrate
docker compose exec web python manage.py loaddata employees_demo
docker compose exec web python manage.py createsuperuser
docker compose exec web python manage.py test
```

Данные PostgreSQL сохраняются в томе `pgdata`. Ветка `develop` служит
для разработки, `main` для выпусков. Изменения начинаются в `feature/*`.
Для выпусков используются `release/*`, для срочных исправлений — `hotfix/*`.

Локальный Git хранит историю. Для проверки Pull Request, правила защиты
веток и ветки по умолчанию нужен удалённый репозиторий GitHub.
