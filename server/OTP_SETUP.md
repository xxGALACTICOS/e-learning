# SMS OTP setup

The authentication API uses Redis for short-lived OTP state and PostgreSQL for accounts.
OTP codes are six numeric digits, generated server-side, expire after five minutes, allow five attempts,
and have a 60-second resend cooldown. The code is stored as an HMAC-SHA256 digest (not plaintext).
A successful verification creates a five-minute, purpose-bound, single-use registration/reset ticket.

## Configure SMS sender

The backend sends OTP SMS via a generic HTTP SMS gateway (`SmsMessageService`).

Environment variables (root `.env`, never commit real secrets):
- `SMS_GATEWAY_URL`: HTTP endpoint that accepts a JSON POST `{"to":"+20...", "from":"01115871696", "message":"..."}`.
- `SMS_GATEWAY_API_KEY`: optional bearer token sent as `Authorization: Bearer <key>`.
- `SMS_FROM_NUMBER`: sender number (default `01115871696`).

If `SMS_GATEWAY_URL` is empty, the code is logged to the server log (dev/test only) so the flow is still testable.

Note: sending SMS "from" a personal mobile number requires an SMS gateway/device/telecom provider that owns/bridges that sender.
A plain web backend cannot dispatch SMS directly from a SIM number by itself.

## API endpoints

### Request an OTP
`POST /api/auth/otp/send`
```json
{ "phone": "01012345678", "purpose": "SIGNUP" }
```
Use `PASSWORD_RESET` for account recovery. Password-reset requests for unknown numbers return a generic response.

### Verify an OTP
`POST /api/auth/otp/verify`
```json
{ "phone": "01012345678", "code": "123456", "purpose": "SIGNUP" }
```
Response contains a short-lived `verificationToken` (tied to phone+purpose, single-use).

### Register
`POST /api/auth/register` — include `verificationToken` plus registration fields.

### Reset password
`POST /api/auth/reset-password` — `phone`, `newPassword`, and the password-reset `verificationToken`.
