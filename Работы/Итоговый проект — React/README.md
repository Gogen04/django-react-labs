# Настольная полка

Решетов Георгий, ИС301

Учебный интернет-магазин настольных игр на Django REST Framework и React.
Предварительная тема — настольные игры, модуль М4 «Отчёты для менеджера».
Вариант итоговой работы предстоит сверить с таблицей из задания №0.3.

## Роли и сценарии

1. Гость открывает каталог, выбирает категорию, поиск, сортировку и страницу.
2. Гость открывает карточку игры и добавляет товар в локальную корзину.
3. Покупатель регистрируется, входит и возвращается на исходную страницу.
4. После входа гостевая корзина объединяется с серверной. Количество ограничивается остатком.
5. Покупатель оформляет заказ с доставкой или самовывозом.
6. Крупноформатные игры можно заказать только самовывозом. Интерфейс показывает это ограничение, сервер повторно проверяет его внутри транзакции.
7. Покупатель просматривает свои заказы и отменяет новые.
8. Сотрудник фильтрует заказы и меняет статус в пределах разрешённых переходов.
9. Сотрудник создаёт и редактирует карточки с фотографией.
10. Сотрудник выбирает период отчёта, видит выручку и топ игр, скачивает CSV.

## Запуск

В первом терминале

```sh
cd backend
cp .env.example .env
docker compose up -d --wait db
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

Во втором терминале

```sh
cd frontend
npm ci
npm run dev
```

Откройте [http://localhost:5173](http://localhost:5173).
Фронтенд использует прокси Vite для `/api` и `/media`; переменная
`VITE_API_URL` позволяет указать адрес API отдельно. Рабочее место
сотрудника открывается по маршруту `/manager/orders`.

| Роль | Логин | Пароль |
| --- | --- | --- |
| Покупатель | buyer | buyer12345 |
| Сотрудник | manager | manager12345 |

Команда `seed_demo` готовит 24 игры, четыре категории и две локальные
учётные записи. Для проверки ограничений найдите товары фильтром
«Только самовывоз».

## REST API

| Метод | URL | Доступ | Назначение |
| --- | --- | --- | --- |
| POST | `/api/auth/register/` | Все | Регистрация |
| POST | `/api/auth/token/` | Все | Access и refresh |
| POST | `/api/auth/token/refresh/` | С refresh | Обновление access |
| GET | `/api/auth/me/` | С JWT | Профиль и роль |
| GET | `/api/catalog/categories/`, `/api/catalog/categories/{slug}/` | Все | Категории |
| GET | `/api/catalog/products/`, `/api/catalog/products/{slug}/` | Все | Каталог и карточка |
| GET, POST | `/api/catalog/products/{slug}/reviews/` | Чтение всем, создание с JWT | Отзывы |
| GET | `/api/cart/` | С JWT | Корзина |
| POST | `/api/cart/items/`, `/api/cart/merge/` | С JWT | Добавление и перенос |
| PATCH, DELETE | `/api/cart/items/{product_id}/` | С JWT | Количество позиции |
| GET, POST | `/api/orders/` | С JWT | История и оформление |
| GET | `/api/orders/{id}/` | Владелец или сотрудник | Детали |
| POST | `/api/orders/{id}/cancel/` | Владелец | Отмена нового заказа |
| POST | `/api/orders/{id}/status/` | Сотрудник | Смена статуса |
| GET, POST | `/api/manager/products/` | Сотрудник | Список и создание |
| GET, PATCH | `/api/manager/products/{id}/` | Сотрудник | Просмотр и редактирование |
| GET | `/api/manager/sales/`, `/api/manager/sales/export/` | Сотрудник | Отчёт и CSV |
| GET, POST | `/api/employees/`, `/api/departments/` | Пользователь с правами Django | Служебные справочники |
| GET, PUT, PATCH, DELETE | `/api/employees/{id}/`, `/api/departments/{id}/` | Пользователь с правами Django | Записи справочников |
| GET | `/api/schema/`, `/api/docs/` | В разработке открыто | OpenAPI и Swagger UI |

Примеры тел запросов

```json
{"username":"player","email":"player@example.org","password":"A-local-demo-password-2026"}
```

```json
{"product":1,"quantity":2}
```

```json
{"full_name":"Игрок","email":"player@example.org","phone":"+79130000000","delivery_method":"pickup"}
```

```json
{"status":"confirmed","comment":"Товар зарезервирован"}
```

## Расширения и проверки

Выбраны Р1 (строгий TypeScript с типами из OpenAPI), Р4 (тесты
Vitest, React Testing Library и MSW) и Р8 (серверная корзина с
объединением гостевой и серверной). При объединении количества суммируются
в пределах остатка. Снятые с продажи товары пропускаются. Сценарий
покрывают тесты API и React.

```sh
cd backend
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py test --settings=config.settings.test
python manage.py spectacular --validate --fail-on-warn --file schema.yml
cd ../frontend
npm run api:types
npm run lint
npm run build
npm test
npx playwright install chromium
npm run e2e
```

[Репозиторий на GitHub](https://github.com/Gogen04/django-react-labs)
