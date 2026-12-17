# Security policy

## Report privately

Email dynatechdesigns@gmail.com with the affected version or commit, deployment assumptions, observed impact, and the smallest safe reproduction. Remove live credentials, personal data, and code you lack permission to share. Use public issues for non-sensitive questions.

## Software and deployment scope

The current development branch and the CLI release listed in [CHANGELOG.md](CHANGELOG.md) are the reference points for triage. Report vulnerabilities in third-party packages to their maintainers as well if warranted.

Use an isolated local deployment and synthetic data for testing. Ordinary scans read source as data. Explicit QNX SDK compilation invokes a locally installed compiler. Optional AI sends selected context to configured providers, and OSV receives direct dependency names and versions. Limit provider access and configure separate secrets and storage for each deployment. Follow [the authentication migration notes](docs/GUARDIAN_AUTH_MIGRATION.md) when moving existing users.
