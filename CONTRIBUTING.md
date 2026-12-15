# Contributing to NexaCampus

NexaCampus is a classroom proof of concept for student records and curriculum administration. It is not approved for production student data.

## Local checks

```bash
npm ci
npm run check:server
npm test
npm run build
```

## Engineering guidelines

- Keep student mutations behind authenticated administrator authorization.
- Keep standard-user registration restricted to the read-only role.
- Validate request bodies on the server as well as in the React UI.
- Keep demo accounts disabled until non-placeholder passwords are configured.
- Use a unique `AUTH_SECRET` of at least 32 random characters.
- Restrict CORS to explicitly configured frontend origins.
- Do not commit MongoDB exports, real student data, or `.env` files.

## Pull requests

Describe affected roles, API routes, database changes, and tests performed.
