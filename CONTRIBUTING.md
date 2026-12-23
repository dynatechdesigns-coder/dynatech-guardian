# Contributing to Dynatech Guardian

Use the package lockfiles in `server/` and `client/` to set up development. The [README](README.md#tests) lists the test commands and optional test dependencies.

For rule changes, include minimal positive and negative fixtures and explain what observation triggers the finding. Keep fixture credentials synthetic. In QNX changes, preserve rule IDs, check source and policy paths, and test comparable baseline coverage. Run the CLI against the fixture yourself and include the expected exit code in the pull request description.

For frontend or API changes, describe the user flow and any environment variables needed to reproduce it. Keep generated bundles and real environment files outside commits. Report vulnerabilities privately using [SECURITY.md](SECURITY.md).

Changes should keep the copyright and license notices of any material they incorporate. Add attribution for new third-party material and state its license.

## Getting started

You do not need to change scanner code to contribute. Reproducing reported findings, checking false positives, suggesting documentation fixes, and testing the CLI on supported platforms are useful contributions.

1. Look through the [existing issues](https://github.com/dynatechdesigns-coder/dynatech-guardian/issues) before opening a new one.
2. For a bug report, provide the Guardian version, operating system, Node.js version, command, expected behavior, and actual behavior. Use a minimal synthetic reproduction rather than private source code.
3. For a larger change, discuss the proposed scope in an issue first to avoid duplicate effort.
4. Fork the repository, make a focused branch, and run the relevant tests. Submit a pull request with a summary, linked issue if applicable, and the checks you ran. Mention any checks you could not run.
5. Respond to review feedback. Do not include live credentials, private data, or unrelated changes in the PR.

Security vulnerabilities should be reported privately using [SECURITY.md](SECURITY.md), not through public issues.
