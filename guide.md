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
sudo systemctl start mongod
sudo systemctl status mongod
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

### Create a short URL

```bash
curl -X POST http://localhost:8001/url \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://example.com"}'
```

Example response:

```json
{"shortid":"generated-id"}
```

### Open a short URL

Replace `generated-id` with the ID returned by the create request:

```bash
curl -L http://localhost:8001/generated-id
```

This records a visit and redirects to the original URL.

### View URL analytics

```bash
curl http://localhost:8001/url/analytics/generated-id
```

Example response:

```json
{
  "totalClicks": 1,
  "analytics": [
    {"timestamp": 1796553000000, "_id": "..."}
  ]
}
```

## Request summary

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/url` | Create a shortened URL |
| `GET` | `/:shortid` | Record a visit and redirect to the original URL |
| `GET` | `/url/analytics/:shortid` | Return click count and visit history |
