# FoodLoop

**Find good food. Save money. Reduce waste.**

FoodLoop is a platform that helps people find and reserve surplus food from local restaurants and food businesses at discounted prices. Instead of throwing away extra food, businesses can list it on the platform, giving customers a chance to buy it for less.

### Built With
- **Backend:** Node.js (built-in HTTP server)
- **Database:** SQLite
- **Security:** Scrypt password hashing
- **Frontend:** HTML, CSS and JavaScript

The project uses Node.js built-in features without relying on external packages or paid services. It can run locally without any additional dependencies.

### Getting Started

Make sure you have Node.js 22.13 or a newer version installed.

Clone the project and open its folder:

```bash
git clone YOUR_REPOSITORY_URL
cd foodloop
```

Set up the environment file:

```bash
cp .env.example .env
```

Start the application:

```bash
npm start
```

Open your browser and visit:

`http://localhost:3000`

To run the tests:

```bash
npm test
```

### Database Setup

The database is automatically created when you start the application for the first time.

Sample food listings are added automatically for testing. These listings expire after 7 days.

If you want to start fresh, stop the server and delete `foodloop.db`. The database will be created again the next time you run the application.

You can also create your own partner account by registering through the application.

### Deployment

FoodLoop can be deployed on a Node.js hosting platform that supports persistent storage.

Use the following settings:

- **Start command:** `npm start`
- **Environment:** `NODE_ENV=production`
- **Seed data:** `SEED=false`
- **Database:** Set `DB_FILE` to a location on your persistent disk.

HTTPS is required in production. If the application runs behind a proxy, the login rate limit is shared across visitors.

### Push the Project to GitHub

Create an empty repository on [GitHub](https://github.com/new), then run these commands from your project folder:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/foodloop.git
git push -u origin main
```

That's it! Your FoodLoop project is now uploaded to GitHub.
Later updates: `git add -A && git commit -m "Describe change" && git push`

## Not built yet
Next.js/TypeScript/Tailwind, image uploads, map or GPS discovery (search is by city name), Contact, Privacy and Terms pages, password reset, email verification, online payment.
