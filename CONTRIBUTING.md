# Contributing to Dynatech Guardian

Use the package lockfiles in `server/` and `client/` to set up development. The [README](README.md#tests) lists the test commands and optional test dependencies.

For rule changes, include minimal positive and negative fixtures and explain what observation triggers the finding. Keep fixture credentials synthetic. In QNX changes, preserve rule IDs, check source and policy paths, and test comparable baseline coverage. Run the CLI against the fixture yourself and include the expected exit code in the pull request description.

For frontend or API changes, describe the user flow and any environment variables needed to reproduce it. Keep generated bundles and real environment files outside commits. Report vulnerabilities privately using [SECURITY.md](SECURITY.md).

Changes should keep the copyright and license notices of any material they incorporate. Add attribution for new third-party material and state its license.
