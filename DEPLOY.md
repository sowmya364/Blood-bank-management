# Vercel deployment

The root `Dockerfile` builds the Spring Boot JAR and serves the complete web app (HTML/CSS/JS + APIs) from one container. In Vercel project settings, set **Framework Preset** to **Container** so the Dockerfile is used.

## Required Vercel environment variables
Set these in the Vercel project settings (never in source):

| Variable | Meaning |
| --- | --- |
| `DB_JDBC_URL` | Cloud MySQL JDBC URL, e.g. `jdbc:mysql://host:3306/bloodbank_db?useSSL=true&requireSSL=true&allowPublicKeyRetrieval=true` |
| `DB_USER` | MySQL user |
| `DB_PASSWORD` | MySQL password |
| `ADMIN_EMAIL` | Initial admin email |
| `ADMIN_PASSWORD` | Initial admin password |

The database user must be allowed to create tables; `schema.sql` runs on startup.

## Deploy from GitHub
1. Push this repository to GitHub.
2. In Vercel, choose **Add New > Project** and import the repo.
3. Add the five environment variables above.
4. Deploy. Vercel builds `Dockerfile.vercel` and prints the public URL.

## Deploy with CLI
```powershell
npm install -g vercel
vercel login
vercel --prod
```
