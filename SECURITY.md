# Security policy

Report vulnerabilities privately to **shubham.meghani.work@gmail.com**. Do not include real student records, database exports, tokens, or passwords.

## Authentication

The API requires a unique `AUTH_SECRET` of at least 32 characters. Demo admin/viewer accounts are disabled when their configured passwords are missing, too short, or still use the sample placeholder. Never publish real demo credentials.

## Authorization and data

Student mutations require the administrator role. Standard accounts are read-only. These controls are application-level protections for a classroom PoC; they do not make it suitable for real student records or production use.

## Network boundaries

Configure `CORS_ORIGINS` explicitly. The API adds content-type, frame, and referrer security headers. Do not expose the local database or API publicly without a production security review.
