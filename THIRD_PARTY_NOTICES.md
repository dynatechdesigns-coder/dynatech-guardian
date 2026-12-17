# Third-party notices

Dynatech Guardian's own license is in [LICENSE](LICENSE). The licenses below apply to third-party works and remain separate from that MIT grant.

## Firebase JavaScript SDK and its historical distribution

The original Guardian ancestry includes a vendored npm dependency tree, starting at `4a3e5b6`. The independent checkout preserves these Git objects as history. For current development, install from the component lockfiles. The frontend still uses the `firebase` dependency in the client lockfile for the optional AI patch action through Firebase AI Logic and App Check.

- [Historical package inventory](licenses/vendored-npm-inventory.tsv) identifies vendored package versions and their declared licenses from tracked manifests. The Firebase SDK and the `@firebase/*` packages declare Apache-2.0.
- [Firebase SDK license and notices](licenses/Firebase-JS-SDK-13.3.0.txt) reproduce the complete upstream license from commit `06fd360fcae4f2b61571a7ca772f5172a0bf2084`, tagged `firebase@13.3.0`. The single upstream file includes the Apache text, the tslib permission and disclaimer, and the BSD terms and copyright notice for the Google Protocol Buffers source. The tagged repository root lists no separate NOTICE file.
- [Historical bundled license and notice texts](licenses/Historical-NPM-Notices.txt) reproduce the license and attribution files recorded in the vendored Git tree. They include the separate BSD-3-Clause terms for `protobufjs` and its nine `@protobufjs/*` packages, as well as other package-specific copyright and notice text.

## Images

The project owner confirmed redistribution permission for `client/public/bg.jpg` and `client/public/og-image.png`. The confirmation does not identify their creators or original sources.
