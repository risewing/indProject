# Lab 3 REST API

## Run

```bash
npm install
copy .env.example .env
npm start
```

## Main endpoints

- `POST /api/auth/register` - registration with password confirmation.
- `POST /api/auth/login` - login and JWT creation.
- `POST /api/auth/refresh` - refresh access token.
- `POST /api/auth/logout` - logout.
- `GET /api/auth/profile` - protected profile route.
- `PUT /api/auth/profile` - update profile.
- `PATCH /api/auth/change-password` - change password.
- `DELETE /api/auth/users/:id` - delete current user or any user as admin.
- `POST /api/auth/forgot-password` - create reset password token.
- `POST /api/auth/reset-password` - reset password by token.
- `GET /api/auth/confirm-email/:token` - confirm email.
- `POST /api/auth/google` - Google login simulation for the lab.
- `GET /api/auth/google/start` - start real Google OAuth login after adding Google credentials.
- `GET /api/auth/google/callback` - real Google OAuth callback.
- `GET /api/auth/admin/users` - admin-only route.

## curl examples

Register:

```bash
curl -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d "{\"name\":\"Oleg\",\"email\":\"oleg3@example.com\",\"password\":\"123456\",\"confirmPassword\":\"123456\",\"role\":\"admin\"}"
```

Login:

```bash
curl -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"oleg3@example.com\",\"password\":\"123456\"}"
```

Protected profile:

```bash
curl http://localhost:3000/api/auth/profile -H "Authorization: Bearer ACCESS_TOKEN"
```
