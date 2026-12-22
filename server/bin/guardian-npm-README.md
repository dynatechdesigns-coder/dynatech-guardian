# Dynatech Guardian CLI

Dynatech Guardian is an offline static security scanner maintained by Dynatech Labs. It scans supported source files, project directories, and ZIP archives, and can compare a rescan against a saved baseline.

## Install

Requires Node.js 18.11 or newer. Use a currently maintained Node.js LTS release for daily use.

**Registry installation is pending publication.** After the package is published:

```sh
npm install --global dynatech-guardian-cli
guardian --version
```

To install a locally built or downloaded tarball without a registry connection:

```sh
npm install --global --offline --ignore-scripts ./dynatech-guardian-cli-1.1.0.tgz
guardian --version
```

On Windows, use `npm.cmd` and `guardian.cmd` if PowerShell blocks the generated scripts.

## Use the scanner

```sh
guardian help
guardian languages
guardian scan ./project
guardian scan ./project --json
guardian scan ./project --save-baseline baseline.json
guardian verify ./project --baseline baseline.json --json
```

Run the last command after making changes. Keep relative paths consistent between scans. JSON goes to stdout and diagnostics go to stderr. The CLI returns `0` for a clean scan or successful verification, `2` for findings or unresolved verification, and `1` for input or operational errors. Baseline saving can return `2` and still write the baseline.

Standard scanning runs locally and does not execute or upload source code. Reports can contain filenames and source excerpts, so review them before sharing. Static findings are review flags. A clean scan does not establish runtime security, and some formats or inputs may be skipped. Explicit SDK compilation is separate from scanning and requires your own installed toolchain.

[Source and issues](https://github.com/dynatechdesigns-coder/dynatech-guardian) · [Detailed CLI guide](https://github.com/dynatechdesigns-coder/dynatech-guardian/blob/main/docs/qnx/CLI.md)
