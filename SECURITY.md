# Security Policy

## Supported Versions

Only the latest commit on the `main` branch and the current production deployment receive security fixes.

## Reporting a Vulnerability

If you discover a security issue in AI Scam Shield, please report it responsibly through GitHub Security Advisories on this repository (`https://github.com/CodeCatalyst-07/ai_scam_shield/security/advisories/new`) rather than opening a public issue.

Please include:

- A clear description of the issue and potential impact.
- Minimal reproduction steps (do not send real personal data, live API keys, or third-party user messages).
- Any suggested fix or mitigation if available.

## Scope & Architecture Notes

- AI Scam Shield is stateless: it stores no user messages, credentials, or personal data.
- Detailed architecture controls, rate-limit boundaries, CSP notes, and offline abuse-case verification are documented in [`docs/SECURITY.md`](./docs/SECURITY.md).
