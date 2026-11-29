# Testing Checklist

## Automated
Run `mvn test` — service-layer unit tests cover inventory deduction/addition, request approval with and without stock, and donation approval/double-review protection.

## Integration scripts (app must be running)
```powershell
$env:ADMIN_EMAIL = 'admin@bloodbank.local'
$env:ADMIN_PASSWORD = '<the ADMIN_PASSWORD used at first startup>'
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\smoke-test.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\negative-tests.ps1
```
- `smoke-test.ps1`: admin login, donor registration/profile/availability/donation, admin approval and stock increase, hospital registration/search/request, admin approval and stock decrease, role restriction. Test account passwords are generated per run, not stored in source.
- `negative-tests.ps1`: all 8 blood groups (including AB+ / AB-), duplicate email (409), invalid group and zero units (400), wrong password (401), missing CSRF token (403), role restrictions (401/403), double decisions (400), rejection remarks, and insufficient-stock auto-rejection.

Both scripts passed against MySQL 8 on 29 Nov 2026, and all three dashboards were exercised in Chromium: registration, login, profile save, availability, donation submission, blood search, request submission and request tracking, with no console errors.

## Manual end-to-end (requires MySQL)
1. Start app, open `http://localhost:8080`.
2. Get the generated admin password from the console (`admin@bloodbank.local`) or set `ADMIN_PASSWORD` before first run.
3. Admin login → dashboard statistics load.
4. Register a donor: valid blood group, password ≥ 8 chars → redirect to login → donor login works.
5. Donor: save profile, toggle availability, submit a donation record (status PENDING).
6. Admin: Donations tab → approve donor donation → inventory units increase; donation history shows APPROVED.
7. Register a hospital → hospital login → search blood availability (all + filtered by group).
8. Hospital: submit a request → status PENDING, visible in “My Requests”.
9. Admin: Requests tab → approve → status APPROVED and inventory decreases by requested units.
10. Verify in MySQL:
   ```sql
   SELECT code, units_available FROM blood_inventory ORDER BY sort_order;
   SELECT id, status, remarks FROM blood_requests;
   SELECT id, status FROM donations;
   ```
11. Reject a request with remarks → hospital sees REJECTED + remarks.
12. Supply insufficient stock → admin approval automatically marks REJECTED with reason.

## Negative tests
- Wrong password → 401 JSON error, no dashboard access.
- Duplicate email / license number → 409 error message.
- Invalid blood group or units = 0 → 400 field validation error.
- Donor token calling `/api/admin/**` → 403.
- Second approval attempt on the same request/donation → 400 “already reviewed”.
- CSRF missing on POST → 403.
