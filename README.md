# e-learning (Edumate)

E-learning platform for Egyptian school students, built with an Angular 22 client (`client/`)
and a Spring Boot 4.2 / Java 21 server (`server/`).

## Running locally

```bash
cp .env.example .env      # fill in JWT_SECRET, DB, OTP and S3 values
docker compose up --build
```

- Frontend: http://localhost:4200
- Backend API: http://localhost:8080
- PostgreSQL: `:5432`, Redis: `:6379`

See `AGENTS.md` for the repo map, commands, auth/guard conventions and design system.

## S3 uploads (videos, attachments, homework)

Video/PDF lesson uploads and student homework files use **presigned S3 PUT URLs**.
The browser uploads the file bytes directly to S3; the backend only signs and confirms.

### Backend environment

| Variable | Purpose |
| --- | --- |
| `AWS_REGION` | Bucket region (default `us-east-1`) |
| `AWS_S3_BUCKET` | Target bucket. **Required** — upload intent endpoints return 500 if empty |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | Credentials with `s3:PutObject` / `s3:GetObject` on the bucket |
| `AWS_S3_ENDPOINT` | Optional S3-compatible endpoint (MinIO/LocalStack), e.g. `http://localhost:9000` |
| `AWS_S3_PATH_STYLE` | Set `true` for MinIO/LocalStack |
| `AWS_S3_PRESIGN_EXPIRY_MINUTES` | Presigned URL lifetime (default `15`) |
| `AWS_S3_PUBLIC_BASE_URL` | Optional CDN/public base URL used when persisting material URLs |

### Bucket CORS

The browser at `http://localhost:4200` PUTs directly to the presigned URL, so the bucket needs
CORS allowing that origin (and exposing `ETag` if you want the client to send it on confirm):

```json
[
  {
    "AllowedOrigins": ["http://localhost:4200"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["Content-Type"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3000
  }
]
```

For MinIO, apply the same rules with `mc anonymous`/CORS config or the MinIO console.

### Flow

1. **Lesson material (instructor/admin)** — `POST /api/v1/uploads` with `Idempotency-Key`
   → `{ presignedUrl, objectKey, method, expiresInSeconds, requiredHeaders }`.
   Client `PUT`s the file to `presignedUrl` with `requiredHeaders` and listens for upload progress
   via `GET /api/v1/uploads/{uploadId}/events`.
2. **Confirm** — In production, `POST /api/v1/webhooks/s3` confirms the pending upload when S3
   event notifications are configured. For local/dev setups without webhooks, `POST /api/v1/uploads/confirm`
   with `{ objectKey, sizeBytes, etag }` creates the material + lesson directly.
3. **Homework submissions (student)** — Students submit homework files via the multipart endpoint
   `POST /api/v1/lessons/{lessonId}/homework/submission`.

For running the server locally without Docker, see `server/run.sh` (Linux/macOS) or `server/run.ps1` (Windows).
For full endpoint and integration details, see `FRONTEND-BACKEND-INTEGRATION-REPORT.md`.
