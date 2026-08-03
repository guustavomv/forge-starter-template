# Email template backups

Verbatim copies of the two Resend templates this app sends, exported on 2026-08-02. Kept only as
a backup — Resend hosts the live templates and renders them server-side, so nothing here is read
at runtime and editing a file does not change the sent email.

The branding in these files is still the pre-template "Chatbot" one, matching what is live in
Resend.

| File | Purpose | Resend alias | ID |
| --- | --- | --- | --- |
| `otp-code.html` | Sign-in one-time code | `chatbot-otp` | `3168c52f-4b5f-42d3-acde-aef56ff71f75` |
| `organization-invitation.html` | Organization invitation | `chatbot-invitation` | `dec43fda-2aaa-4e24-bc61-99ce4cb8d0b9` |

Both are sent from `src/lib/auth.ts` and referenced by ID through `RESEND_TEMPLATE_OTP` and
`RESEND_TEMPLATE_INVITATION`.

## Variables

Resend interpolates with triple braces (`{{{VAR}}}`, unescaped). The names must match the
`template.variables` object passed in `src/lib/auth.ts`.

**`otp-code.html`** — subject `Your Chatbot verification code`

| Variable | Type | Fallback |
| --- | --- | --- |
| `OTP_CODE` | string | — |
| `EXPIRES_MINUTES` | number | `5` |

Plain-text alternative:

```
Your Chatbot verification code is {{{OTP_CODE}}}. It expires in {{{EXPIRES_MINUTES}}} minutes. If you did not request this code, you can ignore this email.
```

**`organization-invitation.html`** — subject `You have been invited to {{{ORG_NAME}}} on Chatbot`

| Variable | Type | Fallback |
| --- | --- | --- |
| `ORG_NAME` | string | — |
| `INVITE_URL` | string | — |
| `ROLE_NAME` | string | `member` |

Plain-text alternative:

```
You have been invited to join the organization {{{ORG_NAME}}} on Chatbot as {{{ROLE_NAME}}}. Accept the invitation at: {{{INVITE_URL}}}
```

## Restoring or reusing

Create the templates in the [Resend dashboard](https://resend.com/templates), paste the HTML and
the plain-text alternative, declare the variables above with their fallbacks, publish (a draft
cannot be sent), then put the two IDs in `apps/api/.env`. Both are required — the API refuses to
boot without them.
