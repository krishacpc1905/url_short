# URL Shortener

A simple REST API that converts long URLs into short IDs. Opening a generated short URL redirects the user to the original address and records the visit. The API can also return click analytics for each short URL.

## Features

- Create a unique short ID for a long URL
- Reuse the same short ID when the same normalized URL is submitted again
- Redirect short URLs to their original destinations
- Record a timestamp for every visit
- View the total clicks and visit history for a short URL
- Store URLs and analytics persistently in MongoDB
- Use a responsive browser interface with copy and analytics controls
- Keep the five most recently created links in browser storage

## Technologies

- Node.js
- Express.js
- MongoDB and Mongoose
- `shortid` for generating short IDs
- `dotenv` for environment configuration
- Nodemon for development (restarts server)
- HTML, CSS, and browser JavaScript
- Node.js's built-in test runner

## Project structure

```text
url_short/
├── controllers/
│   └── url.js       # Request handlers for creating URLs and analytics
├── models/
│   └── url.js       # Mongoose URL model and schema
├── routes/
│   └── url.js       # URL API routes
├── public/
│   ├── css/          # Responsive interface styles
│   ├── js/           # API calls and recent-link storage
│   └── index.html    # Browser interface
├── test/
│   └── url-controller.test.js # Request-handler tests
├── connect.js       # MongoDB connection helper
├── index.js         # Express application and redirect route
├── guide.md         # Installation, startup, and request commands
└── package.json     # Dependencies and npm scripts
```

## How it works

1. A client sends a long URL to `POST /url`.
2. The server reuses an existing short ID for the same normalized URL, or generates and saves a new one.
3. Visiting `GET /:shortid` records the visit and redirects the client.
4. `GET /url/analytics/:shortid` returns the click count and visit timestamps.

## API endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/url` | Create a short URL |
| `GET` | `/:shortid` | Record a visit and redirect |
| `GET` | `/url/analytics/:shortid` | Get click analytics |

Example request body for `POST /url`:

```json
{
  "url": "https://example.com"
}
```

Example response:

```json
{
  "shortid": "generated-id"
}
```

## Getting started

See [guide.md](./guide.md) for commands to:

- Clone the repository
- Install dependencies
- Start and configure MongoDB
- Start the server
- Test every endpoint with `curl`

## Concepts learned

This project demonstrates the following backend development concepts:

- **REST API design:** Using HTTP methods and routes to expose application features.
- **Express routing:** Separating route definitions from request-handling logic.
- **MVC-style organization:** Keeping routes, controllers, and database models in separate modules.
- **Middleware:** Using `express.json()` to parse JSON request bodies.
- **CRUD operations:** Creating, reading, and updating MongoDB documents with Mongoose.
- **Database schemas:** Defining required, unique, nested, and timestamped fields.
- **Asynchronous JavaScript:** Using `async` and `await` for database operations.
- **Environment variables:** Keeping the MongoDB connection string outside the source code.
- **HTTP redirects:** Redirecting a short URL to its saved destination.
- **Analytics tracking:** Updating a document with visit timestamps and calculating click totals.
- **Error handling:** Returning appropriate responses when input or a short URL is missing.
- **Modular Node.js:** Sharing functionality with CommonJS `require` and `module.exports`.
- **Browser APIs:** Using Fetch, Clipboard, and localStorage from client-side JavaScript.
- **Responsive design:** Adapting the interface for desktop, mobile, and reduced-motion preferences.
- **Accessibility:** Adding semantic markup, keyboard focus management, and live status announcements.
- **Automated testing:** Testing success and failure paths with mocked database operations.

## Data model

Each URL document stores:

```text
shortid       Unique ID used in the short URL
redirectURL   Original destination URL
visithistory  List of visit timestamps
createdAt     Document creation time
updatedAt     Last update time
```

Mongoose creates the MongoDB collection as `urls` from the `Url` model.
