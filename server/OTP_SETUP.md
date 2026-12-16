# WhatsApp OTP setup

The authentication API uses Redis for short-lived OTP state and PostgreSQL for accounts.
OTP codes are six numeric digits, expire after five minutes, allow five attempts,
and have a 60-second resend cooldown. The code is stored as an HMAC-SHA256 digest, not plaintext.
A successful verification creates a five-minute, purpose-bound, single-use registration/reset ticket.

## Configure Meta WhatsApp Cloud API

1. Create or select a WhatsApp Business app and a Cloud API phone number.
2. Create an **Authentication** message template in WhatsApp Manager and wait until Meta approves it.
   Use these settings so they match the project configuration:
   - Name: `e_learning_otp`
   - Language: `en_US`
   - Category: `AUTHENTICATION`
   - Body: Meta's standard authentication message with the security recommendation enabled.
   - Footer: code expiration set to 5 minutes.
   - Button: OTP button with the `COPY_CODE` type.
3. Set the following values in the root `.env` file (never commit that file):
   - `WHATSAPP_PHONE_NUMBER_ID`: the sending phone number ID, not the displayed phone number.
   - `WHATSAPP_ACCESS_TOKEN`: a valid access token with WhatsApp messaging permission.
   - `WHATSAPP_API_VERSION`: the supported Graph API version (the project default is `v27.0`).
   - `WHATSAPP_OTP_TEMPLATE_NAME`: the exact approved template name.
   - `WHATSAPP_OTP_TEMPLATE_LANGUAGE`: the approved language code, e.g. `en_US`.
4. Restart the stack with `docker compose up -d --build backend`.

Do not send access tokens through chat or commit them to source control. Authentication templates
must be approved by Meta; the code is sent in the template body and its OTP button component.
The exact components depend on the approved template. Current implementation expects a body
parameter and a URL-style OTP button parameter for the copy-code authentication template.

## API endpoints

### Request an OTP

`POST /api/auth/otp/send`

```json
{
  "phone": "01012345678",
  "purpose": "SIGNUP"
}
```

Use `PASSWORD_RESET` for account recovery. Password-reset requests for unknown numbers return
a generic response and do not send a message.

### Verify an OTP

`POST /api/auth/otp/verify`

```json
{
  "phone": "01012345678",
  "code": "123456",
  "purpose": "SIGNUP"
}
```

The response contains a short-lived `verificationToken`. Send it with the registration request.
The token is tied to the phone number and purpose and must only be used once.

### Register

`POST /api/auth/register`

Send the existing registration fields plus `verificationToken`. Registration without a verified
ticket is rejected.

### Reset password

`POST /api/auth/reset-password`

Send `phone`, `newPassword`, and the password-reset `verificationToken`.

## Local services

- Angular app: http://localhost:4200
- Spring Boot API: http://localhost:8080
- PostgreSQL: localhost:5432
- Redis: localhost:6379

The root `.env.example` is a placeholder reference. The generated local `.env` contains local
signing secrets and is ignored by Git. Replace the default local database password before deployment.
