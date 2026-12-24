# FoodLoop
Reserve surplus food at lower prices.

**Stack:** Node.js (built-in HTTP, SQLite, scrypt) and plain HTML, CSS and JavaScript. No packages or paid services, so it runs offline.

## Run locally
Install Node 22.13 or newer, then:

    cp .env.example .env
    npm start        # http://localhost:3000
    npm test

The database is created from `schema.sql` on first start, with sample listings (they expire after 7 days; delete `foodloop.db` to reseed). Sample partner accounts have random passwords, so register your own.

## Deploy
Use a Node host with a persistent disk. Start command `npm start`; set `NODE_ENV=production` (requires HTTPS), `SEED=false`, and point `DB_FILE` at the disk. Behind a proxy, the login rate limit is shared by all visitors.

## Upload to GitHub
Create an empty repository at github.com/new (no README), then in this folder:

    git init
    git add .
    git commit -m "Initial FoodLoop"
    git branch -M main
    git remote add origin https://github.com/YOUR_USERNAME/foodloop.git
    git push -u origin main

Later updates: `git add -A && git commit -m "Describe change" && git push`

## Not built yet
Next.js/TypeScript/Tailwind, image uploads, map or GPS discovery (search is by city name), Contact, Privacy and Terms pages, password reset, email verification, online payment.
