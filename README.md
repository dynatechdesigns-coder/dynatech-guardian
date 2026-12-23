# Dynatech Guardian

An open-source security scanning platform for identifying application security weaknesses, vulnerable dependencies, and platform-specific security risks.

Guardian gives developers, application security teams, and QNX integrators a way to review code and policy changes before release. It reports the rule, severity, location, and available evidence so teams can triage findings and verify fixes against a baseline. Guardian is maintained by **Dynatech Labs**.

## Try Guardian locally

The standalone CLI requires Node.js 18.11 or newer and has no external npm runtime dependencies. It scans locally without uploading source code, telemetry, or AI services. The first invocation through npm may download the package.

From a project directory you have permission to scan:

```sh
npx dynatech-guardian-cli@1.1.0 scan .
```

Use the version number for reproducible results. Exit code `0` means the check completed cleanly, `2` means findings were reported, and `1` indicates an input or operational error. A clean scan is not proof that an application is secure.

- [Published npm package](https://www.npmjs.com/package/dynatech-guardian-cli)
- [Guardian release notes](artifacts/guardian-cli-v1.1.0/RELEASE-NOTES.md)
- [Project introduction on DEV Community](https://dev.to/dynatechlabs/i-built-an-open-source-security-scanner-that-doesnt-upload-your-source-code-2nbb)

Early testers are welcome. If a rule misses a suspicious pattern or flags safe code, [open an issue](https://github.com/dynatechdesigns-coder/dynatech-guardian/issues/new) with a small synthetic example, the CLI version, and the expected result. For private vulnerabilities, follow [SECURITY.md](SECURITY.md).


![Guardian CLI verifies a QNX baseline: one finding fixed, one remaining, no new or unverified findings.](docs/guardian-cli-demo.png)

*Actual Linux CLI output, rendered as a terminal capture of the bundled QNX correlation fixtures. The broader policy grant is fixed; the source still requests hardware I/O privileges.*

## Architecture

| Component | What it does |
| --- | --- |
| React and Vite frontend | Uploads projects, shows scan status and results, compares reports, and exports PDFs. |
| Express API and MongoDB | Authenticates users, manages uploads and reports, and runs server-side scans. Local disk is the default upload store. An operator can configure private R2 storage. |
| Shared scanner | Reads source and manifests as data, evaluates deterministic rules, and correlates QNX source with policy. The server can query OSV and call an operator-configured AI provider. |
| Guardian CLI | Runs the shared deterministic scanner against local files, directories, and ZIP archives. It can audit policy, export JSON, and verify a saved baseline offline. |

The web app's optional **Fix with AI** action sends a saved finding snippet to Firebase AI Logic after App Check attestation. Firebase is an active dependency for that browser feature. Local CLI scans and the API's deterministic scanning use no Firebase services.

## Scanning capabilities

- **Source and configuration rules** cover patterns including unsafe API use, injection risks, weak cryptography, credential handling, and selected Docker, Kubernetes, Terraform, and GitHub Actions issues. Run `guardian languages` for the CLI's current list.
- **QNX code checks** include shell execution (`qnx-shell-exec`, CWE-78) and hardware I/O privilege requests (`qnx-threadctl-io`, CWE-250). The diagnostics include multiline calls.
- **QNX policy auditing** checks supported `.secpol` patterns, including unrestricted attaches, wildcard file types, and unlocked or unbounded abilities.
- **Source-policy correlation** uses `guardian-qnx.json` to bind source and policy files to an explicit process type. Scan the source, policy, and mapping together using the same relative paths when verifying a fix.
- **Dependency findings** use OSV for direct npm dependencies in supported manifests. Guardian uses a matching lockfile version when available.
- **Reports and verification** include severity, CWE where available, baseline comparisons, and coverage for findings marked fixed, remaining, new, or unverified.

Read the [QNX guide](docs/qnx/README.md), [CLI reference](docs/qnx/CLI.md), and [source-policy fixtures](action/qnx-correlation/).

## Run the CLI

The npm quickstart above is recommended for first-time users. To install the published CLI globally instead:

```sh
npm install -g dynatech-guardian-cli@1.1.0
guardian --version
guardian scan .
```

If PowerShell blocks the npm-generated scripts, use `npx.cmd`, `npm.cmd`, or `guardian.cmd`. After installation, scans run offline. Review output for private information before sharing it with others.

[Send beta tester feedback](https://github.com/dynatechdesigns-coder/dynatech-guardian/issues/new?template=beta-tester-feedback.md) using a synthetic or redacted reproduction.

To run from a source checkout, use Node.js 18.11 or newer and run from the repository root:

```powershell
node server/bin/guardian.mjs --version
node server/bin/guardian.mjs help
node server/bin/guardian.mjs scan action/guardian-privilege-fixed.c
node server/bin/guardian.mjs policy-check action/guardian-demo.secpol --json
node server/bin/guardian.mjs scan action/qnx-correlation/before --save-baseline guardian-baseline.json
node server/bin/guardian.mjs verify action/qnx-correlation/after --baseline guardian-baseline.json
```

The baseline scan returns exit code `2` and still saves the report. The correlation fixture's verification also returns `2`. The broader policy grant is fixed and the source still requests I/O privileges. Exit code `0` means the check completed cleanly. Exit code `1` indicates an input or operational error. For installation from a locally built tarball on Windows, macOS, or Linux, see the [CLI setup instructions](docs/qnx/CLI.md#setup-windows-powershell) and [Linux release verification guide](artifacts/guardian-cli-v1.1.0/VERIFY-LINUX.md).

## Run the web application locally

Use a supported Node.js release such as Node.js 24 LTS and a dedicated local MongoDB database. Install the API and frontend from their own lockfiles. The private npm package names retain their original identifiers for compatibility.

**Windows (PowerShell)**

```powershell
npm.cmd --prefix server ci
npm.cmd --prefix client ci
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env.local
```

**macOS / Linux**

```sh
npm --prefix server ci
npm --prefix client ci
cp server/.env.example server/.env
cp client/.env.example client/.env.local
```

Set `MONGODB_URI` in `server/.env` to your local Guardian database and choose a random `JWT_SECRET`. Set `HOST=127.0.0.1` for a loopback-only API. Start the API and frontend in separate terminals:

**Windows (PowerShell)**

```powershell
npm.cmd --prefix server start
npm.cmd --prefix client run dev
```

**macOS / Linux**

```sh
npm --prefix server start
npm --prefix client run dev
```

The default UI is `http://localhost:5173` and its Vite proxy forwards `/api` to port 5000. Keep `CLIENT_ORIGIN` aligned with the UI origin. Optional features and the required settings for each are in [the server template](server/.env.example) and [the client template](client/.env.example). Google sign-in uses matched server and client client IDs. Password reset delivery and account verification require a configured Brevo sender. See the [authentication migration guide](docs/GUARDIAN_AUTH_MIGRATION.md) before using migrated records.

## Use the API

```powershell
Invoke-RestMethod http://127.0.0.1:5000/api/health
```

```sh
# macOS / Linux
curl http://127.0.0.1:5000/api/health
```

Sign in with `POST /api/auth/login` using JSON with `email` and `password`. Use the returned browser token in `Authorization: Bearer <token>` for authenticated requests such as `GET /api/scans`. For a configured CI API token, `POST /api/ci/scan` accepts a multipart ZIP in the `file` field, and `GET /api/ci/scans/:id` polls the result. The [GitHub Action guide](action/README.md) covers the token and workflow inputs.

In the web UI, open Code Vault, upload your project, start a scan, and review the report. For fix verification, scan the corrected inputs with matching relative paths and compare the result with the original report.

## Tests

**Windows (PowerShell)**

```powershell
npm.cmd --prefix server test
npm.cmd --prefix client run build
```

**macOS / Linux**

```sh
npm --prefix server test
npm --prefix client run build
```

Install Info-ZIP on your test PATH to run the GitHub Action integration cases. To enable the real MongoDB authentication integration test, start a disposable loopback MongoDB instance and set `GUARDIAN_TEST_MONGO_PORT` to its port before running the server suite. The test creates and drops a randomly named database. CI starts a disposable MongoDB service and runs the CLI fixture checks.

## Security and scope

Ordinary scanning reads submitted files as data. The CLI's explicit QNX SDK compile mode is separate and accepts a locally configured SDK. Use it with trusted source and toolchains. Static analysis can miss issues or flag benign behavior. A clean scan does not establish runtime security. Coverage is limited by file types, archive and analysis limits, and supported policy syntax. OSV checks direct npm dependencies and may fall back to the version inferred from a manifest when a lockfile is unavailable.

Only enable AI features for source you can share with the configured provider. Review suggested changes before applying them. Use [SECURITY.md](SECURITY.md) for private vulnerability reports.

## Roadmap and community

Repository watching exists in the web API. Future work includes extending repository monitoring coverage, exploring network analysis and incident detection, and improving language and policy coverage.

See [CONTRIBUTING.md](CONTRIBUTING.md) for changes and test guidance, [CHANGELOG.md](CHANGELOG.md) for release history, and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for dependency and asset attribution. Guardian's project code is distributed under the [MIT license](LICENSE).

- [Dynatech Labs](https://dynatechlabs.dev/)
- [Hosted Dynatech Guardian](https://dynatechguardian.vercel.app)
- [Dynatech Labs maintainer on GitHub](https://github.com/dynatechdesigns-coder)
- Maintainer contact for project and security questions: dynatechdesigns@gmail.com
