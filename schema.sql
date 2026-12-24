CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, hash TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN('customer','partner')), city TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS partners(user_id INTEGER PRIMARY KEY REFERENCES users(id), business TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS categories(name TEXT PRIMARY KEY);
INSERT OR IGNORE INTO categories VALUES('Meals'),('Bakery'),('Produce'),('Sweets');
CREATE TABLE IF NOT EXISTS listings(id INTEGER PRIMARY KEY, partner_id INTEGER NOT NULL REFERENCES partners(user_id),
 title TEXT NOT NULL, description TEXT NOT NULL, category TEXT NOT NULL REFERENCES categories(name), city TEXT NOT NULL,
 price INTEGER NOT NULL CHECK(price>=0), quantity INTEGER NOT NULL CHECK(quantity>=0), expires INTEGER NOT NULL,
 image TEXT NOT NULL DEFAULT '', deleted INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id),
 listing_id INTEGER NOT NULL REFERENCES listings(id), qty INTEGER NOT NULL, total INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'reserved' CHECK(status IN('reserved','ready','collected','cancelled')), created INTEGER NOT NULL);
