# User Registration + JWT Authentication API

Учебный API на Express, TypeScript и MongoDB: регистрация, подтверждение email, вход с JWT, профиль пользователя, личные Todo и административные операции. React-клиент содержит формы регистрации и подтверждения email.

## Advanced RBAC + Ownership (IDOR Protection)

Этот этап продолжает задания User Registration System и JWT Authentication. RBAC ограничивает действия по роли, а ownership — по владельцу конкретного документа.

### Технологии

Указаны диапазоны из `package.json`, а не версии установленного окружения. Знак `^` разрешает совместимые обновления внутри основной версии.

| Назначение | Зависимости |
|---|---|
| Сервер и язык | Node.js, TypeScript `^7.1.2`, Express `^5.3.0`, tsx `^4.23.16` |
| База данных | MongoDB, Mongoose `^9.13.4` |
| Пароли и токены | bcrypt `^6.0.0`, jsonwebtoken `^9.0.3` |
| Проверка запросов | express-validator `^7.3.2`, validator `^13.15.35` |
| Ограничения и заголовки | express-rate-limit `^8.7.6`, Helmet `^9.0.0`, CORS `^2.8.6` |
| Почта и конфигурация | Nodemailer `^10.6.6`, dotenv `^18.0.10` |
| Логи и тесты | Morgan `^1.12.1`, Vitest `^5.1.2` |
| Клиент | React `^19.3.1`, react-hook-form `^7.93.0`, Vite `^8.4.2` |

Версия Node.js не закреплена через `engines` в `package.json`.

### Структура проекта

```text
app.ts                         Middleware, маршруты и запуск сервера
src/
  config/
    config.ts                  Обязательные переменные окружения
    dataBase.ts                Подключение, состояние и закрытие MongoDB
  middleware/
    auth.ts                    Проверка access JWT, роли и email
    authValidation.ts          Проверки регистрации
    loginLimiter.ts            Лимиты регистрации и входа
    errorHandler.ts            Ошибки и неизвестные маршруты
  models/
    User.ts                    Пользователь и хеширование пароля
    RefreshToken.ts            Хеш, срок и отзыв refresh токена
    Todo.ts                    Задача и её владелец
  routes/
    auth.ts                    Регистрация, email, login, refresh, logout
    profile.ts                 Собственный и публичный профиль
    protectedTodos.ts           Личные задачи и статистика
    admin.ts                   Пользователи, роли, статусы и статистика
  services/
    registrationService.ts     Регистрация и подтверждение email
    authService.ts             Вход, обновление токенов и выход
    profileService.ts          Чтение и изменение профиля
    adminService.ts            Административные запросы к базе
  types/                       Типы пользователей, Todo, токенов и Express
  utils/
    tokenUtils.ts              Создание токенов
    emailService.ts            Письмо подтверждения
    HttpError.ts               Ошибка с HTTP-статусом
client/                        React-формы, стили и настройка Vite
scripts/seed.ts                Два учебных пользователя, включая администратора
tests/
  registrationService.test.ts  Два исходных теста регистрации
  authService.test.ts          Модульные проверки login, refresh и logout
package.json                   Команды и зависимости
tsconfig.json                  Настройки TypeScript
```

В `types` находятся `userTypes.ts`, `refreshTokenTypes.ts`, `adminTypes.ts`, `todoTypes.ts` и расширение `express.d.ts` для `req.user`.

### Установка и запуск

Нужны Node.js/npm, доступная MongoDB и SMTP-конфигурация. Из корня проекта установи зависимости, уже объявленные в `package.json`:

```bash
npm install
```

Создай локальный `.env`, ориентируясь на существующий `.env.example` и список переменных ниже. `.env` исключён из Git; реальные значения не следует добавлять в README или отчёты.

| Переменная | Назначение |
|---|---|
| `PORT` | Порт API. Для текущего Vite proxy используй `3000` |
| `NODE_ENV` | Режим: например, `development` или `test` |
| `MONGODB_URI` | Адрес MongoDB с явно выбранной базой |
| `JWT_SECRET` | Секрет подписи access токенов |
| `JWT_REFRESH_SECRET` | Отдельный секрет подписи refresh токенов |
| `APP_URL` | Обязательная настройка; генератор письма пока её не использует |
| `SMTP_HOST` | Адрес SMTP-сервера; для учебных писем подходит Ethereal |
| `SMTP_PORT` | Порт SMTP |
| `SMTP_SECURE` | Строка `true` для TLS с начала соединения, иначе `false` |
| `SMTP_USER` | SMTP-пользователь |
| `SMTP_PASS` | SMTP-пароль |

Все перечисленные значения обязательны. При отсутствии значения приложение останавливается с названием переменной. Числовые значения `PORT` и `SMTP_PORT` отдельно не валидируются.

Для ручных проверок используй отдельную одноразовую базу. Команда ниже направляет процесс в локальную тестовую базу независимо от `MONGODB_URI` в `.env`:

```bash
MONGODB_URI='mongodb://127.0.0.1:27017/rbac_manual_test' PORT=3000 NODE_ENV=test npm run dev
```

Значения перед командой — переменные окружения процесса. `dev` запускает `tsx watch app.ts`: TypeScript выполняется напрямую, изменения файлов перезапускают сервер. Команда требует уже запущенную локальную MongoDB. Убедись, что выбранная тестовая база не содержит нужных данных.

В другом терминале:

```bash
npm run dev:client
```

Клиент доступен на `http://localhost:5173`. Vite перенаправляет `/api` на `http://127.0.0.1:3000`. CORS сервера разрешает браузерный origin `http://localhost:5173`. Ссылка в письме тоже задана на этот адрес.

Проверка и сборка:

```bash
npx tsc --noEmit
npm run build
npm run build:client
npm start
```

`--noEmit` проверяет TypeScript без создания JavaScript. `build` создаёт серверный JavaScript в `dist`, `build:client` — клиентскую сборку в `client/dist`, `start` запускает `dist/app.js` с текущими переменными окружения. Express сейчас не раздаёт клиентскую сборку.

Перед запуском сервер подключается к MongoDB. `SIGINT` и `SIGTERM` вызывают закрытие HTTP-сервера и соединения с базой. В `production` подключение к MongoDB повторяется до пяти раз, в остальных режимах — одна попытка.

### Реальные API endpoints

`JWT` означает access токен в `Authorization: Bearer <ACCESS_TOKEN>`. Пользователь должен существовать, быть активным и не иметь действующей блокировки.

Префикс Todo: `/api/protected/todos`, как в задании.

| Метод | Путь | Доступ и назначение | Основные статусы |
|---|---|---|---|
| GET | `/` | Публичная информация об API | 200 |
| GET | `/DBhealth` | Публичное состояние соединения MongoDB | 200, 503 |
| POST | `/api/auth/register` | Публичная регистрация | 201, 400, 409, 429 |
| GET | `/api/auth/verify-email?token=...` | Подтверждение email | 200, 400 |
| POST | `/api/auth/resend-verification` | Повторное письмо, тело `{ "email": "..." }` | 200, 400, 404, 409 |
| POST | `/api/auth/login` | Вход по `emailOrUsername` и `password` | 200, 400, 401, 403, 423, 429 |
| POST | `/api/auth/refresh` | Обновление токенов, тело `{ "refreshToken": "..." }` | 200, 400, 401 |
| POST | `/api/auth/logout` | Отзыв переданного refresh токена | 204, 400 |
| GET | `/api/profile` | JWT, собственный профиль | 200, 401, 404 |
| PUT | `/api/profile` | JWT + подтверждённый email, изменение профиля | 200, 400, 401, 403, 404 |
| GET | `/api/profile/:id` | Публичный профиль активного пользователя | 200, 400, 404 |
| GET | `/api/protected/todos` | JWT + подтверждённый email, собственные Todo | 200, 400, 401, 403 |
| POST | `/api/protected/todos` | JWT + подтверждённый email, создание Todo | 201, 400, 401, 403 |
| PUT | `/api/protected/todos/:id` | JWT + подтверждённый email, изменение своего Todo | 200, 400, 401, 403, 404 |
| DELETE | `/api/protected/todos/:id` | JWT + подтверждённый email, удаление своего Todo | 204, 400, 401, 403, 404 |
| GET | `/api/protected/todos/stats` | JWT + подтверждённый email, статистика своих Todo | 200, 401, 403 |
| GET | `/api/admin/users` | JWT + `admin`, список пользователей | 200, 400, 401, 403 |
| PUT | `/api/admin/users/:id/role` | JWT + `admin`, изменение чужой роли | 200, 400, 401, 403, 404, 429 |
| PUT | `/api/admin/users/:id/status` | JWT + `admin`, изменение активности | 200, 400, 401, 403, 404, 429 |
| GET | `/api/admin/statistics` | JWT + `admin`, общая статистика | 200, 401, 403 |
| GET | `/api/admin/users/:id/todos` | JWT + `admin`, задачи выбранного пользователя | 200, 400, 401, 403, 404 |

Неожиданная серверная ошибка может дать `500`. Неизвестный маршрут обрабатывает `notFoundHandler`. Старые `/api/me`, `PATCH /api/me`, `GET /api/admin/users/:id` и `PATCH /api/admin/users/:id` отсутствуют. Профиль теперь меняется через `PUT /api/profile` с полями верхнего уровня; прежний клиентский контракт несовместим.

### Данные запросов и ответы

Регистрация принимает `email`, `password`, `username` и объект `profile` с `firstName`, `lastName`, необязательным `bio`. Username имеет длину 6–20 символов, имя и фамилия — 2–20, `bio` — до 200. Пароль: минимум 8 символов, строчная и заглавная буква, цифра, специальный символ. Сервис явно выбирает поля создания, поэтому переданные клиентом `role`, `isEmailVerified`, `isActive`, `loginAttempts`, `lockUntil` не назначаются пользователю.

`PUT /api/profile` принимает только `firstName`, `lastName`, `bio`, без обёртки `profile`. `checkExact` отклоняет неизвестные поля, `matchedData` оставляет проверенные значения. Пустое обновление даёт `400`.

Создание Todo принимает `text`, необязательные `priority`, `dueDate`. Изменение дополнительно принимает логический `completed`. Маршруты и модель ограничивают `text` 1–500 символами после `trim`. `priority`: `low`, `medium`, `high`; `dueDate`: строка ISO 8601. Неизвестные поля Todo отбрасываются; `userId` определяется сервером.

Todo принимает `page` от 1 до 10000, административные списки — от 1 до 100000 и `limit` от 1 до 100; по умолчанию — 1 и 10. Ответ содержит `data: { items, page, limit, total }`. Todo поддерживает `completed=true|false` и `priority`. Пользователи: `search`, `role=user|admin`, `status=active|inactive`. Поиск выполняется по email/username без учёта регистра; специальные символы регулярных выражений экранируются.

Обычный успешный ответ:

```json
{ "success": true, "data": {} }
```

Ошибка:

```json
{ "success": false, "error": "USER_NOT_FOUND", "message": "User not found" }
```

`success` показывает результат, `error` — постоянный код для клиента, `message` — объяснение для человека. Ошибки валидации могут содержать `errors` или `details`. В `development` глобальный обработчик может добавлять `stack`.

Исключения: login возвращает `success`, `accessToken`, `refreshToken`, `user`; refresh — `success`, `accessToken`, `refreshToken`; успешные logout и DELETE Todo имеют `204` без тела. Служебные `/` и успешный `/DBhealth` пока не используют общую обёртку `success/data`.

### Authentication, email guard и RBAC

`authenticateToken` проверяет Bearer-заголовок, подпись и срок JWT, назначение `type: "access"`, поля `sub` и `role`. Затем читает пользователя из MongoDB: отвергает отсутствующего, неактивного или заблокированного пользователя и заполняет `req.user` полями `id`, `email`, `role`, `isEmailVerified`.

Роль берётся из актуального документа MongoDB. Поэтому смена `admin` на `user` должна лишать административного доступа при следующем запросе даже со старым JWT. `requireRole("admin")` пропускает только администратора. Самому себе нельзя поменять роль или установить `isActive: false`.

`requireEmailVerified` возвращает `403` для неподтверждённого email. Он подключён ко всем Todo-маршрутам и изменению собственного профиля. Чтение собственного профиля требует только authentication; публичный профиль не требует JWT. На admin-маршрутах отдельного email guard нет.

### Ownership и защита от IDOR

IDOR — доступ к чужому объекту через подстановку его ID. Создание Todo задаёт владельца из `req.user.id`. Чтение списка и статистики фильтруется по этому же ID. Изменение и удаление ищут документ одновременно по `_id` и `userId`.

Чужая задача не попадает в такой запрос. API отвечает одинаковым `404` и для отсутствующей, и для чужой задачи: ответ не раскрывает, существует ли чужой документ. Администратор читает чужие задачи через отдельный `/api/admin/users/:id/todos`; обычные Todo-маршруты ограничивают и администратора его собственными задачами.

Статистика содержит `total`, `completed`, `pending`, `overdue`. Просроченными считаются невыполненные задачи с `dueDate` раньше текущего времени. Задачи без даты и выполненные задачи в `overdue` не входят.

### HTTP-статусы и ограничения запросов

| Статус | Значение в проекте |
|---|---|
| 400 | Неверные поля, JSON, ObjectId или пустое обновление |
| 401 | Нет действительной аутентификации; также отсутствующий, неактивный или заблокированный пользователь в middleware |
| 403 | Пользователь распознан, но нет роли, подтверждения email или права менять самого себя |
| 404 | Маршрут/документ отсутствует либо Todo не принадлежит пользователю |
| 409 | Уже заняты email/username или email уже подтверждён |
| 423 | Вход временно заблокирован из-за неудачных попыток |
| 429 | Превышен лимит запросов |
| 500 | Внутренняя ошибка сервера |
| 503 | Соединение MongoDB не готово в `/DBhealth` |

Регистрация: пять запросов за 15 минут на IP. Login: пять учитываемых запросов за 15 минут на IP, успешные запросы исключаются из счётчика. Отдельно после пяти неверных паролей пользователь блокируется на 15 минут. У admin PUT-маршрутов общий лимит 30 запросов за 15 минут на IP, применяемый после проверки роли. Счётчики rate limiting находятся в памяти процесса.

Helmet устанавливает защитные HTTP-заголовки. CORS управляет доступом браузерного JavaScript к ответам; он не заменяет проверку JWT и прав.

### Email, access и refresh токены

Пароль хешируется bcrypt перед сохранением. Email verification использует случайный токен, его SHA-256-хеш хранится в User, срок — 24 часа. После подтверждения хеш и срок удаляются. Повторное письмо заменяет прежний хеш, поэтому старый токен больше не должен работать.

Access JWT содержит `sub`, `type: "access"`, `role`, уникальный `jti`, `iat`, `exp`; срок — 15 минут. Refresh JWT имеет `type: "refresh"`, отдельный секрет подписи и срок 7 дней. В базе хранится SHA-256-хеш refresh токена, владелец, срок и `revokedAt`.

Refresh ищет запись по хешу, проверяет срок/отзыв и меняет хеш на новый: последовательный повтор старого токена должен дать `401`. Текущий сервис выполняет условную замену хеша через findOneAndUpdate; реальную конкурентную проверку новой версии ещё нужно повторить. Refresh сейчас не вызывает `jwt.verify`, а доверяет точному совпадению с ранее сохранённым хешем.

Logout помечает переданный refresh токен отозванным и возвращает `204`; неизвестный непустой токен тоже даёт `204`. Access токены при logout не помещаются в blacklist — это необязательная возможность, её отсутствие не считается дефектом задания.

### Безопасная подготовка тестового администратора

Используй отдельную одноразовую MongoDB. `scripts/seed.ts` не проверяет безопасность окружения: команда ниже задаёт явный тестовый адрес.

```bash
MONGODB_URI='mongodb://127.0.0.1:27017/rbac_manual_test' NODE_ENV=test npm run seed
```

Seed создаёт `user@example.com` (`normaluser`, роль `user`) и `admin@example.com` (`adminuser`, роль `admin`), оба с подтверждённым email. Пароли — учебные константы в `scripts/seed.ts`; не используй эти учётные записи вне изолированной тестовой базы. Существующий email или username приводит к пропуску записи, а не изменению её роли. Seed не отправляет письма.

Полная матрица: User A/B — активные и подтверждённые; User C — неподтверждённый email; User D — `isActive: false`; User E — `lockUntil` в будущем; Admin A/B — активные администраторы. Дополнительные записи создавай через регистрацию в проверенной тестовой базе. Тестовое состояние меняй через Compass или mongosh после проверки имени базы. Для блокировки используй время относительно текущего момента. Роль администратора назначается вне публичной регистрации.

Запускай API с тем же тестовым `MONGODB_URI`. По завершении останови свой сервер и удаляй только созданную для этого запуска базу. Не используй рабочую базу и не очищай чужую тестовую базу.

### Manual Testing

Команды обращаются к тестовому API на порту 3000. Замени значения в угловых скобках локальными тестовыми данными. `curl -i` показывает статус и заголовки, `-X` задаёт метод, `-H` — заголовок, `-d` — JSON-тело. `-G --data-urlencode` добавляет закодированный параметр URL. URL с `<...>` заключены в кавычки, чтобы shell не принял скобки за перенаправление. Реальные пароли и токены не отправляй в отчёт.

Регистрация User A:

```bash
curl -i -X POST http://localhost:3000/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"user-a@example.com","password":"<STRONG_TEST_PASSWORD>","username":"testusera","profile":{"firstName":"User","lastName":"Alpha"}}'
```

Ожидается `201`; повтор email/username — `409`; неверные поля — `400`. Для User B используй `user-b@example.com` и `testuserb`. С Ethereal после отправки приложение выводит ссылку предпросмотра письма. Реальная отправка требует доступной сети и корректных SMTP-настроек.

```bash
curl -i -G http://localhost:3000/api/auth/verify-email \
  --data-urlencode 'token=<VERIFICATION_TOKEN>'
curl -i -X POST http://localhost:3000/api/auth/resend-verification \
  -H 'Content-Type: application/json' \
  -d '{"email":"user-a@example.com"}'
curl -i -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"emailOrUsername":"user-a@example.com","password":"<STRONG_TEST_PASSWORD>"}'
```

Подтверждение — `200`, повтор/неверный токен — `400`. Повторное письмо неподтверждённому пользователю — `200`, уже подтверждённому — `409`. Вход — `200`, неверный пароль — `401`, неподтверждённый email — `403`, блокировка — `423`. Для login по username передай `testusera` в `emailOrUsername`. Получи отдельные access токены A/B и администратора.

Профиль и запрет изменения роли:

```bash
curl -i http://localhost:3000/api/profile \
  -H 'Authorization: Bearer <ACCESS_A>'
curl -i -X PUT http://localhost:3000/api/profile \
  -H 'Authorization: Bearer <ACCESS_A>' -H 'Content-Type: application/json' \
  -d '{"firstName":"New","bio":"Updated bio"}'
curl -i -X PUT http://localhost:3000/api/profile \
  -H 'Authorization: Bearer <ACCESS_A>' -H 'Content-Type: application/json' \
  -d '{"role":"admin"}'
curl -i 'http://localhost:3000/api/profile/<USER_A_ID>'
```

Ожидается `200`, `200`, `400`, `200`. Публичный ответ содержит только `id`, `username`, `profile`.

Создание и просмотр Todo:

Без access токена защищённый маршрут возвращает 401:

```bash
curl -i http://localhost:3000/api/protected/todos
```

При создании Todo с JWT пользователя с неподтверждённым email ожидается 403 EMAIL_NOT_VERIFIED.


```bash
curl -i -X POST http://localhost:3000/api/protected/todos \
  -H 'Authorization: Bearer <ACCESS_A>' -H 'Content-Type: application/json' \
  -d '{"text":"First test todo","priority":"high","dueDate":"2030-01-01T12:00:00.000Z","userId":"<USER_B_ID>"}'
curl -i 'http://localhost:3000/api/protected/todos?page=1&limit=10&completed=false&priority=high' \
  -H 'Authorization: Bearer <ACCESS_A>'
curl -i http://localhost:3000/api/protected/todos/stats \
  -H 'Authorization: Bearer <ACCESS_A>'
```

Создание — `201`: `data.userId` принадлежит A, несмотря на переданный ID B. Список и статистика — `200`, только задачи A. Сохрани ID задачи как `<TODO_A_ID>`.

```bash
curl -i -X PUT 'http://localhost:3000/api/protected/todos/<TODO_A_ID>' \
  -H 'Authorization: Bearer <ACCESS_A>' -H 'Content-Type: application/json' \
  -d '{"completed":true}'
curl -i -X PUT 'http://localhost:3000/api/protected/todos/<TODO_A_ID>' \
  -H 'Authorization: Bearer <ACCESS_B>' -H 'Content-Type: application/json' \
  -d '{"text":"Foreign update"}'
curl -i -X DELETE 'http://localhost:3000/api/protected/todos/<TODO_A_ID>' \
  -H 'Authorization: Bearer <ACCESS_B>'
curl -i -X DELETE 'http://localhost:3000/api/protected/todos/<TODO_A_ID>' \
  -H 'Authorization: Bearer <ACCESS_A>'
```

Ожидается `200`, `404`, `404`, `204` без тела. После запросов B документ A должен остаться неизменным; повторное удаление от A — `404`. Сверяй состояние в тестовой MongoDB.

Административные операции:

Сначала войди как администратор:

```bash
curl -i -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"emailOrUsername":"admin@example.com","password":"<ADMIN_TEST_PASSWORD>"}'
```

Ожидается `200` с `accessToken` и `refreshToken`. Подставь полученный access токен вместо `<ADMIN_ACCESS>`. Список пользователей должен возвращаться без паролей, токенов и внутренних полей безопасности.

```bash
curl -i 'http://localhost:3000/api/admin/users?role=user&status=active&search=testuser&page=1&limit=10' \
  -H 'Authorization: Bearer <ADMIN_ACCESS>'
curl -i http://localhost:3000/api/admin/users \
  -H 'Authorization: Bearer <ACCESS_A>'
curl -i -X PUT 'http://localhost:3000/api/admin/users/<USER_B_ID>/role' \
  -H 'Authorization: Bearer <ADMIN_ACCESS>' -H 'Content-Type: application/json' \
  -d '{"role":"admin"}'
curl -i -X PUT 'http://localhost:3000/api/admin/users/<USER_B_ID>/status' \
  -H 'Authorization: Bearer <ADMIN_ACCESS>' -H 'Content-Type: application/json' \
  -d '{"isActive":false}'
curl -i http://localhost:3000/api/admin/statistics \
  -H 'Authorization: Bearer <ADMIN_ACCESS>'
curl -i 'http://localhost:3000/api/admin/users/<USER_A_ID>/todos' \
  -H 'Authorization: Bearer <ADMIN_ACCESS>'
```

Ожидается `200`, `403`, `200`, `200`, `200`, `200`. Собственная смена роли/деактивация — `403`. После деактивации B его старый access токен должен получить `401` на защищённом маршруте. Для проверки отзыва роли снова активируй B, установи роль `user` и обратись к admin endpoint с прежним JWT B: ожидается `403`.

Обновление и отзыв токенов:

```bash
curl -i -X POST http://localhost:3000/api/auth/refresh \
  -H 'Content-Type: application/json' \
  -d '{"refreshToken":"<REFRESH_A>"}'
curl -i -X POST http://localhost:3000/api/auth/logout \
  -H 'Content-Type: application/json' \
  -d '{"refreshToken":"<NEW_REFRESH_A>"}'
```

Обновление — `200`; запомни новый refresh токен. Повтор старого — `401`. Logout нового токена — `204` без тела; последующий refresh этого токена — `401`.

Ошибки инфраструктуры:

```bash
curl -i http://localhost:3000/DBhealth
curl -i http://localhost:3000/unknown-route
curl -i http://localhost:3000/api/profile
curl -i -X POST http://localhost:3000/api/auth/register \
  -H 'Content-Type: application/json' -d '{'
```

Ожидается `200` при готовом соединении, `404`, `401`, `400 INVALID_JSON`. Проверь заголовки Helmet. Для CORS добавь `-H 'Origin: http://localhost:5173'` и проверь `Access-Control-Allow-Origin`.

В свежем тестовом процессе отправь шесть запросов регистрации с `-d '{}'`: первые пять — `400`, шестой — `429`. Аналогично проверь login с пустым телом. Для admin-лимита отправь 31 PUT-запрос к `/api/admin/users/not-an-id/role` с admin JWT и телом `{ "role": "user" }`: первые 30 — `400`, затем `429`. Эти запросы не должны менять документы. Предыдущие сценарии с того же IP могут исчерпать лимит раньше: дождись конца окна или перезапусти только свой тестовый процесс.

### Test Yourself (Manual, no automated tests required)

Перед проверкой настрой `.env` и подготовь тестовую базу с пользователями из раздела [Безопасная подготовка тестового администратора](#безопасная-подготовка-тестового-администратора). Seed создаёт подтверждённого пользователя `user@example.com` и администратора `admin@example.com`.

#### 0) Start the server

```bash
npm install
npm run dev
```

#### 1) Login as normal user (get access token)

```bash
curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"emailOrUsername":"user@example.com","password":"Password123!"}'
```

Ожидается `200`; тело содержит `accessToken` и `refreshToken`. Сохрани `accessToken` для следующих запросов.

#### 2) Try protected todos without token (should fail)

```bash
curl -i http://localhost:3000/api/protected/todos
```

Ожидается `401`.

#### 3) Create a todo (requires verified email)

```bash
curl -i -X POST http://localhost:3000/api/protected/todos \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"text":"Buy milk","priority":"low"}'
```

Если email не подтверждён — ожидается `403` с кодом `EMAIL_NOT_VERIFIED`; если подтверждён — `201` с созданной задачей. Сохрани ID задачи для следующего шага.

#### 4) List your todos

```bash
curl -s "http://localhost:3000/api/protected/todos?page=1&limit=10" \
  -H "Authorization: Bearer <ACCESS_TOKEN>"
```

Ожидается `200` и только собственные задачи.

#### 5) Ownership check (IDOR) — try to update someone else's todo

```bash
curl -i -X PUT "http://localhost:3000/api/protected/todos/<SOMEONE_ELSE_TODO_ID>" \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"text":"hacked"}'
```

Ожидается `404`, чтобы не раскрывать существование чужой задачи.

#### 6) Access admin endpoint as user (should fail)

```bash
curl -i http://localhost:3000/api/admin/users \
  -H "Authorization: Bearer <ACCESS_TOKEN>"
```

Ожидается `403`.

#### 7) Login as admin and list users

```bash
curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"emailOrUsername":"admin@example.com","password":"Admin123!"}'
```

Затем подставь access token администратора:

```bash
curl -s "http://localhost:3000/api/admin/users?page=1&limit=10" \
  -H "Authorization: Bearer <ADMIN_ACCESS_TOKEN>"
```

Ожидается `200`; в ответе нет паролей, refresh-токенов и других чувствительных полей.

### Существующие тесты

```bash
npm test
```

Команда запускает Vitest. В `tests/registrationService.test.ts` два теста: успешная регистрация и повторный email. Отправка почты заменена тестовой функцией, но используется настоящая MongoDB.

**Тест жёстко выбирает базу `registration_system_test` и перед каждым сценарием удаляет всех пользователей из неё.** Другое имя базы в `MONGODB_URI` это не меняет. Запускай исходный тест только на отдельном одноразовом MongoDB instance, где эта база принадлежит данному запуску и не содержит нужных данных:

```bash
MONGODB_URI='mongodb://127.0.0.1:27017/registration_system_test' NODE_ENV=test npm test
```

Адрес `127.0.0.1` сам по себе не гарантирует безопасность: сначала убедись, что это выделенная тестовая MongoDB. Остальные обязательные переменные тоже нужны. Тест закрывает соединение, но не удаляет всю базу.
