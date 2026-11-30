# LifeLine Blood Bank Management System

College PBA project covering **Software Engineering**, **Object-Oriented Programming (Java)** and **DBMS**.

## Technology
- Java 17, Spring Boot 3.3.5, Maven, Spring Security (BCrypt + session + CSRF)
- Spring Data JPA / Hibernate, MySQL 8
- HTML5, CSS3, JavaScript, Bootstrap 5

## Published demo
- Live app: https://blood-bank-management-chi.vercel.app/
- Source: https://github.com/sowmya364/Blood-bank-management
- StarUML project: https://raw.githubusercontent.com/sowmya364/Blood-bank-management/main/docs/uml/BloodBank-UML-Diagrams.mdj
- UML PDF: https://raw.githubusercontent.com/sowmya364/Blood-bank-management/main/docs/uml/BloodBank-UML-Diagrams.pdf

The public demo currently uses the in-memory H2 fallback configured in Vercel, so data resets on redeploy. Set `DB_JDBC_URL` to a cloud MySQL URL for persistent data. Admin credentials are supplied only through Vercel environment variables (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).

## Prerequisites
- JDK 17 (`C:\tools\jdk-17.0.21.1+2` on this machine)
- Maven 3.9.9 (`C:\tools\apache-maven-3.9.9`)
- MySQL Server 8 running on port 3306

## Database setup (one time)
Log in as root and run:

```sql
CREATE DATABASE bloodbank_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'bloodbank_user'@'localhost' IDENTIFIED BY 'your_strong_password';
GRANT ALL PRIVILEGES ON bloodbank_db.* TO 'bloodbank_user'@'localhost';
FLUSH PRIVILEGES;
```

Then, in PowerShell:

```powershell
setx DB_USER bloodbank_user
setx DB_PASSWORD your_strong_password
```

Reopen the terminal after `setx`. The Java code reads these environment variables; no password is stored in source.

## Build and run
```powershell
$env:JAVA_HOME = 'C:\tools\jdk-17.0.21.1+2'
& 'C:\tools\apache-maven-3.9.9\bin\mvn.cmd' clean package
.\run.cmd
```

Open `http://localhost:8080`.

On first startup `src/main/resources/db/schema.sql` creates all 7 tables and seeds the 8 blood groups. If `ADMIN_PASSWORD` is not set, a random admin password is printed once in the console (account: `admin@bloodbank.local`). To choose your own, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before first run.

## Pages
- `/index.html` — homepage
- `/login.html`, `/register.html`
- `/admin/dashboard.html`, `/donor/dashboard.html`, `/hospital/dashboard.html`

## Main REST endpoints
| Method | Endpoint | Role |
|---|---|---|
| POST | `/api/auth/register/donor`, `/api/auth/register/hospital`, `/api/auth/login`, `/api/auth/logout` | public |
| GET | `/api/public/blood-groups` | public |
| GET, PUT | `/api/donor/profile`, `/api/donor/donations` | donor |
| POST | `/api/donor/availability`, `/api/donor/donations` | donor |
| GET | `/api/hospital/inventory`, `/api/hospital/requests` | hospital |
| POST | `/api/hospital/requests` | hospital |
| GET | `/api/admin/dashboard`, `/donors`, `/hospitals`, `/inventory`, `/requests`, `/donations` | admin |
| PUT, DELETE | `/api/admin/donors/{id}`, `/api/admin/hospitals/{id}`, `/api/admin/inventory/{code}` | admin |
| POST | `/api/admin/requests/{id}/decision`, `/api/admin/donations/{id}/decision` | admin |

## Testing
See `docs/TESTING.md`. Run `mvn test` for unit tests, then `scripts\smoke-test.ps1` and `scripts\negative-tests.ps1` while the app is running (set `ADMIN_EMAIL` / `ADMIN_PASSWORD` first).

## Android APK
The `android/` module wraps the same tested web app in a native shell + WebView. Set the backend URL once in `android/app/src/main/res/values/strings.xml` (`http://localhost:8080` for emulator use), then run `scripts\build-apk.ps1`. The installable APK is copied to `apk\LifeLineBloodBank.apk`. See `android\README.md` for install steps and the physical-device LAN URL note.

## UML diagrams
The StarUML project `docs/uml/BloodBank-UML-Diagrams.mdj` contains all eight diagrams: use case, class, sequence, activity, statechart, component, deployment and ER. A print-ready `docs/uml/BloodBank-UML-Diagrams.pdf` is also included. PlantUML sources for the first five remain in `docs/uml/`. See `docs/uml/README.md` for open/regenerate instructions.

## Database tables
`blood_groups`, `users`, `donors`, `hospitals`, `blood_inventory`, `donations`, `blood_requests` — with primary keys, foreign keys, unique constraints and check constraints defined in `src/main/resources/db/schema.sql`.
