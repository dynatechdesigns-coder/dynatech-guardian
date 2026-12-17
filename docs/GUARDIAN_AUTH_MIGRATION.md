# Guardian authentication migration

Use this procedure for the standalone Guardian environment. Prepare its own database, OAuth client, JWT secret, and email sender before staging authentication.

## Administrators

1. Verify each intended administrator through an established channel and have them demonstrate control of their Guardian account. Review any previously linked Google subject with the account owner before granting access.
2. Obtain each approved account’s MongoDB user ID from its verified account record. Set `ADMIN_USER_IDS` to those comma-separated IDs in the standalone deployment configuration. A listed account also needs verified email and must be an ordinary account. An empty list grants nobody admin access. `ADMIN_EMAILS` still controls waitlist notification recipients.
3. In staging, confirm that approved administrators can open the admin page and that ordinary and judge accounts are denied. Confirm the expected Team entitlements when billing is enabled. Remove an account ID from the configuration to withdraw the grant.

## Existing accounts and sessions

- Review existing Google subject associations before enabling Google sign-in against migrated data. Earlier versions did not record evidence of account ownership at linking time. Resolve duplicate subjects and disputed or privileged associations while preserving the Guardian account IDs and their reports. The API checks indexes before serving Google sign-in. Its unique partial index supports existing records without a Google subject.
- Existing password users can choose **Link an existing Guardian account** on the sign-in page, enter the current Guardian password, and continue with Google using the same email. Third-party Google addresses also require Guardian mailbox verification. New users with these addresses can register, verify their mailbox, and then link Google. Gmail and Google Workspace users can still create accounts directly through Google sign-in.
- Browser tokens issued before this change require a fresh sign-in. Existing records without a session version start at zero until a credential change increments it. Roll out the API and frontend together and retire older API instances before serving the new configuration. Old API instances do not enforce session versions.
- Password recovery revokes browser sessions. CI API tokens have their own revocation path. Review and revoke them separately if account compromise is suspected.

## Runtime

Run the API on Node.js 20.19.0 or newer. The standalone CLI retains its own runtime requirement.
