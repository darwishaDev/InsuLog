# Security Policy

InsuLog stores personal health information, so security reports are treated
with the highest priority.

## Supported Versions

| Version | Supported |
|---------|-----------|
| `main` (latest) | Yes |
| Older tags | No — please upgrade |

## Reporting a Vulnerability

**Please do not open a public issue for security problems.**

Instead, report privately using GitHub's
[private vulnerability reporting](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability)
("Report a vulnerability" under the repository's **Security** tab).

Include where possible:

- A description of the issue and its impact
- Steps to reproduce or a proof of concept
- Affected component (local storage, cloud sync, export, auth, etc.)
- Any suggested fix

### What to expect

- **Acknowledgement** within 72 hours.
- **Assessment and triage** within 7 days.
- A fix or mitigation plan communicated to you before public disclosure.
- Credit in the release notes if you would like it.

Please give us a reasonable window to ship a fix before disclosing publicly.

## Scope

In scope:

- Row-Level Security bypasses or cross-user data access in cloud mode
- Authentication or session-handling flaws
- Data leakage from local-only mode (IndexedDB) to the network
- Injection, XSS, CSRF, or other OWASP Top 10 issues in the app
- Flaws in backup export/import that could corrupt or expose records

Out of scope:

- Vulnerabilities requiring physical access to an unlocked device
- Issues in third-party services (report to Supabase, Vercel, etc. directly)
- Denial of service against your own self-hosted instance

## Handling of health data in reports

Never include real health records, real credentials, or real personal data in
a vulnerability report. Use fictional test data to demonstrate issues.
