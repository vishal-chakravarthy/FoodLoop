FoodLoop

Find good food. Save money. Reduce waste.

FoodLoop helps people find and reserve surplus food from local restaurants and food businesses at discounted prices. Instead of throwing away extra food, businesses can list it, and customers can buy it for less.

Live demo: https://foodloop-dnv4.onrender.com

The demo runs on a free plan. It can take about a minute to open after being idle, and new accounts, listings and orders are erased when it restarts.

Features
Separate customer and food partner accounts
Food partners can add, edit and delete listings
Search by name or city, and filter by category
Food reservation, with payment at pickup
Order status tracking
Live countdown showing how long each listing is available
Built With
Part	Technology
Frontend	HTML, CSS, JavaScript
Backend	Node.js (built-in HTTP server)
Database	SQLite
Security	Scrypt password hashing

No external packages are needed.

Getting Started

You need Node.js 22.13 or newer.

bash
git clone https://github.com/vishal-chakravarthy/FoodLoop.git
cd FoodLoop
npm start

Then open http://localhost:3000.

To change the default settings, copy .env.example to .env (cp on Mac or Linux, copy on Windows).

Run the tests
bash
npm test
Database

The database is created automatically on the first start, with sample food listings that expire after 7 days.

To start fresh, stop the server and delete foodloop.db. This also deletes all accounts and orders.

Deployment
Setting	Value
Build command	npm install
Start command	npm start
Environment variable	NODE_ENV=production

Production mode requires HTTPS. To keep data permanently, use a host with persistent storage, set DB_FILE to a location on that disk, and set SEED=false to turn off sample data.
