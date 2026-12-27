# User Registration + JWT Authentication API

Express + TypeScript + MongoDB (mongoose). Access token: 15 min, refresh token: 7 days with rotation (each refresh token works once).

## Test Yourself

### 0) Start server

```bash
npm install
cp .env.example .env   # fill in MONGODB_URI, JWT_SECRET, JWT_REFRESH_SECRET, SMTP_*
npm run dev
```

Production build:

```bash
npm run build
npm start
```

### 1) Prepare users

You need 1 normal user (role `user`) and 1 admin (role `admin`).

**Option A (recommended): seed script**

```bash
npm run seed
```

Creates two verified users in the database from `MONGODB_URI`. Running it again skips users that already exist.

| email | username | password | role |
|---|---|---|---|
| user@example.com | normaluser | Password123! | user |
| admin@example.com | adminuser | Password123! | admin |

**Option B: register through the API**

```bash
curl -s -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"Password123!","username":"normaluser","profile":{"firstName":"Normal","lastName":"User"}}'

curl -s -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"Password123!","username":"adminuser","profile":{"firstName":"Admin","lastName":"User"}}'
```

Login requires a verified email. A verification email is sent on register (Ethereal SMTP). The simplest way is to verify both users and give the admin role directly in MongoDB (`mongosh`, Compass or Atlas):

```js
db.users.updateMany(
  { email: { $in: ["user@example.com", "admin@example.com"] } },
  { $set: { isEmailVerified: true } }
)
db.users.updateOne({ email: "admin@example.com" }, { $set: { roles: ["admin"] } })
```

### 2) Login (get tokens)

```bash
curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"emailOrUsername":"user@example.com","password":"Password123!"}'
```

Expected: `200` with `accessToken` and `refreshToken`.
`emailOrUsername` also accepts the username (`normaluser`).
Missing fields: `400`. Wrong password: `401`.

### 3) Access protected route (/api/me)

```bash
curl -s http://localhost:3000/api/me \
  -H "Authorization: Bearer <ACCESS_TOKEN>"
```

Expected: `200` with your user profile. If token missing/invalid: `401`.

### 4) Update your own profile

```bash
curl -s -X PATCH http://localhost:3000/api/me \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -d '{"profile":{"firstName":"New","lastName":"Name","bio":"Hello"}}'
```

Expected: `200` with updated profile. Invalid fields: `400`.

### 5) Access admin route as user (should fail)

```bash
curl -s http://localhost:3000/api/admin/users \
  -H "Authorization: Bearer <ACCESS_TOKEN>"
```

Expected: `403`.

### 5b) Admin routes (login as admin@example.com first)

```bash
# list all users
curl -s http://localhost:3000/api/admin/users \
  -H "Authorization: Bearer <ADMIN_ACCESS_TOKEN>"

# read one user (id from the list)
curl -s http://localhost:3000/api/admin/users/<USER_ID> \
  -H "Authorization: Bearer <ADMIN_ACCESS_TOKEN>"

# update one user's profile
curl -s -X PATCH http://localhost:3000/api/admin/users/<USER_ID> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ADMIN_ACCESS_TOKEN>" \
  -d '{"profile":{"bio":"Updated by admin"}}'
```

Expected: `200`. Unknown id: `404`.

### 6) Refresh token (get new access)

```bash
curl -s -X POST http://localhost:3000/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"<REFRESH_TOKEN>"}'
```

Expected: `200` with new `accessToken` and new `refreshToken`.
Rotation: the same old refresh token used a second time returns `401`.

### 7) Logout

```bash
curl -i -X POST http://localhost:3000/api/auth/logout \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"<REFRESH_TOKEN>"}'
```

Expected: `204`. Refreshing again with the same refresh token returns `401`.
