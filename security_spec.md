# Security Specification — Chaska Bites Admin Panel

## Data Invariants
1. Public catalog overrides in `/productOverrides/{productId}` contain only non-PII product metadata (`productId`, `name`, `serving`, `price`, `compareAtPrice`, `description`, `subCategory`, `badge`, `image`, `updatedBy`, `createdAt`, `updatedAt`).
2. Only a verified administrator (`request.auth.token.email_verified == true` AND either `request.auth.token.email == 'mukhtar.ahmad.okara@gmail.com'` OR an existing `/admins/{uid}` document) may create, update, or delete `/productOverrides/{productId}`.
3. Document IDs must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
4. `productId` inside the payload must equal the path parameter `{productId}` and stay immutable on update.
5. `createdAt` must equal `request.time` on create and remain strictly immutable on update. `updatedAt` must always equal `request.time`.
6. `updatedBy` must strictly equal `request.auth.uid` on both create and update.
7. Clients cannot write, list, or delete `/admins/{adminId}`; users may only read their own `/admins/{uid}` record.
8. Unknown/shadow fields are rejected on create (`hasOnly`) and on update (`affectedKeys().hasOnly(...)`).
9. Every string field enforces strict `min`/`max` length limits; `price` must be a positive number `<= 500000`.

## Dirty Dozen Adversarial Payloads (all MUST return PERMISSION_DENIED)
1. **Unauthenticated Create**: Anonymous caller tries to write `/productOverrides/biotique-shampoo`.
2. **Non-Admin Verified User Write**: Random Google user `attacker@example.com` tries to change `price` to `1`.
3. **Unverified Admin Email Spoof**: Caller with `email: 'mukhtar.ahmad.okara@gmail.com'` and `email_verified: false` tries to update a product.
4. **Shadow Field Injection (Create)**: Admin includes `{ ..., isVerified: true }` on create.
5. **Shadow Field Injection (Update)**: Admin updates `{ price: 1200, role: 'superadmin' }`.
6. **Negative / Zero Price Poisoning**: Admin tries to set `price: -50` or `price: 0`.
7. **Overflow Price Poisoning**: Admin tries to set `price: 999999999`.
8. **ID Poisoning**: Admin tries to write `/productOverrides/../../admins/evil` or a 200-char ID.
9. **Identity Spoofing**: Admin tries to set `updatedBy: 'someone-else-uid'`.
10. **Timestamp Spoofing**: Admin supplies a client `Date` for `createdAt` or `updatedAt` instead of `serverTimestamp()`.
11. **Immutable Field Tampering**: Admin tries to alter `createdAt` or `productId` during an update.
12. **Self-Assigned Admin Escalation**: Regular user tries to create `/admins/{theirUid}` with `{ uid: theirUid, active: true }`.
