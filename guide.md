# URL Shortener Guide

## 1. Clone the repository

```bash
git clone https://github.com/krishacpc1905/url_short.git
cd url_short
```

## 2. Install dependencies

Node.js, npm, and MongoDB must be installed first.

```bash
npm install
```

## 3. Start MongoDB

On a Linux system that manages MongoDB with systemd:

```bash
mongosh

use url_short
db.createCollection("urls")

db.getName()
show dbs
show collections
(expected : urls)
```

Alternatively, start MongoDB directly and store its data in a local directory:

```bash
mkdir -p ./data/db
mongod --dbpath ./data/db
```

Keep this terminal open while the application is running.

## 4. Configure the database connection

Create a `.env` file in the project root:

```bash
printf 'MONGO_URI=mongodb://127.0.0.1:27017/url_short\n' > .env
```

For MongoDB Atlas, replace the value with your Atlas connection string.

## 5. Start the server

```bash
npm start
```

The server runs at `http://localhost:8001`.

## Available requests

Use these requests in Postman while the server is running with `npm start`.

### 1. Create a short URL

- Method: `POST`
- URL:

```text
http://localhost:8001/url
```

- Body → `raw` → `JSON`:

```json
{
  "url": "https://example.com"
}
```

Expected response:

```json
{
  "shortid": "generated-id"
}
```

Submitting the same exact destination URL again returns its existing `shortid` instead of creating another short link.

### 2. Open the short URL

Replace `generated-id` with the returned `shortid`.

- Method: `GET`
- URL:

```text
http://localhost:8001/generated-id
```

This records a visit and redirects to `https://example.com`.

### 3. View analytics

- Method: `GET`
- URL:

```text
http://localhost:8001/url/analytics/generated-id
```

Expected response:

```json
{
  "totalClicks": 1,
  "analytics": [
    {
      "timestamp": 1796553000000,
      "_id": "..."
    }
  ]
}
```


## Request summary

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/url` | Create a shortened URL |
| `GET` | `/:shortid` | Record a visit and redirect to the original URL |
| `GET` | `/url/analytics/:shortid` | Return click count and visit history |
