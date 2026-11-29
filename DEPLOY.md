# Vercel deployment

The root `Dockerfile` builds the Spring Boot JAR and serves the complete web app (HTML/CSS/JS + APIs) from one container. In Vercel project settings, set **Framework Preset** to **Container** so the Dockerfile is used.

## Required Vercel environment variables
Set these in the Vercel project settings (never in source):

| Variable | Meaning |
| --- | --- |
| `DB_JDBC_URL` | Cloud MySQL JDBC URL, e.g. `jdbc:mysql://host:3306/bloodbank_db?useSSL=true&requireSSL=true&allowPublicKeyRetrieval=true`. For a public demo without MySQL, use an in-memory H2 URL: `jdbc:h2:mem:bloodbank;MODE=MySQL;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE;CASE_INSENSITIVE_IDENTIFIERS=TRUE` |
| `DB_USER` | Database user |
| `DB_PASSWORD` | Database password |
| `ADMIN_EMAIL` | Initial admin email |
| `ADMIN_PASSWORD` | Initial admin password |

The database user must be allowed to create tables; `schema.sql` runs on startup. With in-memory H2, data resets whenever the container restarts.

## Deploy from GitHub
1. Push this repository to GitHub.
2. In Vercel, choose **Add New > Project** and import the repo.
3. Add the five environment variables above.
4. Deploy. Vercel builds the root `Dockerfile` and prints the public URL.

## Deploy with CLI
```powershell
npm install -g vercel
vercel login
vercel --prod
```
