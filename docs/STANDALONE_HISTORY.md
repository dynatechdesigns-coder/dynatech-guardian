# Standalone history

The source of the standalone main branch is `remediation/guardian-auth` at `b988c491bd7f37c5e1ac4b8f6b2c8a6d3428b50e`. It has 58 reachable commits, including `9e72ce6d07a8da3929c01a036a768cd90aeb831c`, `1724fa9a972b654fb85189b7237d6192440eda81`, and `fefcbdd9aaca6c24b700c0c7d5e0cf6cbd682eea`. Standalone changes are new commits.

Local references preserve the source branches `feature/qnx-guardian`, `review/qnx-security-audit`, and `remediation/guardian-auth`. Both existing release tag references are preserved. The annotated CLI tag retains its original Git tag object. The lightweight QNX tag points to the same commit as the source repository.

The original repository's `main`, mobile-feedback branch, and other separate hotfix refs were left out of the standalone ref set. The authoritative ancestry already contains the relevant Guardian commits, including earlier Firebase work. Unrelated branch tips, working-tree artifacts, and release binaries were outside this source import. A historic gitlink to the earlier Threat Modeler checkout is preserved as part of the original tree.

The [QNX release](https://github.com/dynatechdesigns-coder/threat-modeler/releases/tag/guardian-qnx-v1.0.0) and [CLI release](https://github.com/dynatechdesigns-coder/threat-modeler/releases/tag/guardian-cli-v1.1.0) remain in the original repository. The retained tags are source references. See [third-party notices](../THIRD_PARTY_NOTICES.md) for the inherited dependency tree and image attribution.
