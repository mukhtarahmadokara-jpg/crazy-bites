# Security Specification — Chaska Bites Admin Panel & Orders

## Data Invariants
1. Public catalog overrides in `/productOverrides/{productId}` contain only non-PII product metadata.
2. Only a verified administrator (`request.auth.token.email_verified == true` AND either `request.auth.token.email == 'mukhtar.ahmad.okara@gmail.com'` OR an existing `/admins/{uid}` document) may create, update, or delete `/productOverrides/{productId}`.
3. Guest and signed-in shoppers may submit a new order to `/orders/{orderId}` with strict schema, bounded field sizes, valid payment method allowlist, bounded line-item list (`1..50`), and server timestamp `createdAt == request.time`.
4. Customer PII (`fullName`, `phone`, `email`, `area`, `address`) inside `/orders/{orderId}` is strictly isolated: `get`, `list`, and `delete` are restricted exclusively to verified administrators (`isAdmin()`). Updates to orders are disabled (`allow update: if false`).
5. Document IDs must match `^[a-zA-Z0-9_\-]+$` and be bounded in length (`<= 128`, orders `<= 64`).
6. `id` inside `/orders/{orderId}` must equal `{orderId}` and `productId` inside `/productOverrides/{productId}` must equal `{productId}`.
7. Clients cannot write, list, or delete `/admins/{adminId}`; users may only read their own `/admins/{uid}` record.
8. Unknown/shadow fields are rejected on create (`hasOnly`) and on update (`affectedKeys().hasOnly(...)`).
9. Every string field enforces strict `min`/`max` length limits; all numeric money fields enforce safe non-negative bounds.

## Dirty Dozen Adversarial Payloads (all MUST return PERMISSION_DENIED)
1. **Unauthenticated Product Override**: Anonymous caller tries to write `/productOverrides/chicken-karahi`.
2. **Non-Admin Product Write**: Random verified Google user tries to change a product price to `1`.
3. **Unverified Admin Email Spoof**: Caller with admin email string and `email_verified: false` tries to read `/orders` or write `/productOverrides`.
4. **Shadow Field Injection on Order**: Shopper submits `{ ..., isAdmin: true }` or `status: 'paid'` to `/orders/CB-9999`.
5. **Unauthenticated Order List/Get**: Anonymous caller or regular customer tries to `list` or `get` `/orders` containing customer PII.
6. **Order Tampering (Update)**: Anyone (even after creation) tries to `update` `/orders/CB-4821` total to `0`.
7. **Order Delete by Non-Admin**: Non-admin user tries to delete `/orders/CB-4821`.
8. **Negative / Overflow Total Poisoning**: Caller submits `total: -100` or `total: 999999999`.
9. **Empty or Oversized Items Array**: Caller submits `items: []` or 100 items exceeding the 50-item cap.
10. **ID Poisoning**: Caller writes `/orders/../../admins/evil` or mismatched `id !== orderId`.
11. **Timestamp Spoofing**: Caller supplies a fake client timestamp for `createdAt` instead of `serverTimestamp()`.
12. **Self-Assigned Admin Escalation**: Regular user tries to create `/admins/{theirUid}`.
