# Security Policy

## Reporting a Vulnerability

If you discover a security or privacy issue in **TRIBE**, please **do not** open a public issue with exploit details or user data.

Instead, report it privately via email at **tarang18@gmail.com** with:
- A clear description of the issue and affected area (Web/PWA, API, or Android shell)
- Steps to reproduce or a minimal proof of concept
- Any suggested fix if you have one

I review reports directly and aim to respond promptly.

## Security & Privacy Highlights

- **Per-Account Isolation**: Signed-in accounts read and write exclusively within their scoped data key (`X-Tribe-Account` + `X-Tribe-Token` verified with timing-safe comparison).
- **Encrypted OAuth Secrets**: Third-party tokens (Google, Spotify) are encrypted at rest with HMAC-signed OAuth state parameters.
- **No Ad Trackers**: TRIBE contains zero third-party ad networks or telemetry brokers.
- **Full Data Deletion**: Users can permanently delete their account and cloud data directly in-app (`Profile → Privacy, Legal & Data Control → Delete Account & Data`) or via `DELETE /api/auth/account`.
