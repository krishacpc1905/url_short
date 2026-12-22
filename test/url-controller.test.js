const test = require("node:test");
const assert = require("node:assert/strict");
const { createUrlHandlers } = require("../controllers/url");

function createResponse() {
    return {
        statusCode: 200,
        body: undefined,
        redirectURL: undefined,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        },
        redirect(url) {
            this.redirectURL = url;
            return this;
        },
    };
}

test("create rejects a missing or invalid URL", async (t) => {
    const handlers = createUrlHandlers({});

    for (const url of [undefined, "not-a-url", "javascript:alert(1)"]) {
        await t.test(String(url), async () => {
            const res = createResponse();
            await handlers.handleGenerateShortUrl({ body: { url } }, res);
            assert.equal(res.statusCode, 400);
            assert.match(res.body.error, /valid URL/);
        });
    }
});

test("create stores a valid URL and returns its short ID", async () => {
    let savedDocument;
    const Model = {
        findOne() {
            return { sort: async () => null };
        },
        async findOneAndUpdate(query, update, options) {
            assert.deepEqual(query, { urlKey: "https://example.com/docs" });
            assert.deepEqual(options, { upsert: true, new: true });
            savedDocument = update.$setOnInsert;
            return savedDocument;
        },
    };
    const handlers = createUrlHandlers(Model, () => "test-id");
    const res = createResponse();

    await handlers.handleGenerateShortUrl(
        { body: { url: "https://example.com/docs" } },
        res,
    );

    assert.equal(res.statusCode, 201);
    assert.deepEqual(res.body, { shortid: "test-id" });
    assert.deepEqual(savedDocument, {
        shortid: "test-id",
        redirectURL: "https://example.com/docs",
        urlKey: "https://example.com/docs",
        visithistory: [],
    });
});

test("create returns the existing short ID for a repeated URL", async () => {
    const entries = [];
    let upsertCount = 0;
    const Model = {
        findOne(query) {
            return {
                sort: async () => entries.find(
                    (entry) => entry.redirectURL === query.redirectURL,
                ) || null,
            };
        },
        async findOneAndUpdate(query, update) {
            upsertCount += 1;
            const entry = update.$setOnInsert;
            entries.push(entry);
            return entry;
        },
    };
    const handlers = createUrlHandlers(Model, () => "test-id");
    const firstResponse = createResponse();
    const secondResponse = createResponse();

    await handlers.handleGenerateShortUrl(
        { body: { url: "https://example.com/docs" } },
        firstResponse,
    );
    await handlers.handleGenerateShortUrl(
        { body: { url: "https://example.com/docs" } },
        secondResponse,
    );

    assert.deepEqual(firstResponse.body, { shortid: "test-id" });
    assert.deepEqual(secondResponse.body, { shortid: "test-id" });
    assert.equal(upsertCount, 1);
});

test("create returns the URL inserted by a concurrent request", async () => {
    const concurrentEntry = {
        shortid: "concurrent-id",
        redirectURL: "https://example.com/",
        urlKey: "https://example.com/",
    };
    const Model = {
        findOne(query) {
            if (query.urlKey) {
                return Promise.resolve(concurrentEntry);
            }
            return { sort: async () => null };
        },
        async findOneAndUpdate() {
            const error = new Error("duplicate key");
            error.code = 11000;
            throw error;
        },
    };
    const handlers = createUrlHandlers(Model, () => "another-id");
    const res = createResponse();

    await handlers.handleGenerateShortUrl(
        { body: { url: "https://example.com" } },
        res,
    );

    assert.equal(res.statusCode, 201);
    assert.deepEqual(res.body, { shortid: "concurrent-id" });
});

test("create returns 500 when storage fails", async (t) => {
    t.mock.method(console, "error", () => {});
    const Model = {
        async create() {
            throw new Error("database unavailable");
        },
    };
    const handlers = createUrlHandlers(Model, () => "test-id");
    const res = createResponse();

    await handlers.handleGenerateShortUrl(
        { body: { url: "https://example.com" } },
        res,
    );

    assert.equal(res.statusCode, 500);
    assert.deepEqual(res.body, { error: "Failed to create short URL" });
});

test("analytics returns click count and visit history", async () => {
    const visits = [{ timestamp: 100 }, { timestamp: 200 }];
    const Model = {
        async findOne(query) {
            assert.deepEqual(query, { shortid: "test-id" });
            return { visithistory: visits };
        },
    };
    const handlers = createUrlHandlers(Model);
    const res = createResponse();

    await handlers.handleGetAnalytics({ params: { shortid: "test-id" } }, res);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { totalClicks: 2, analytics: visits });
});

test("analytics returns 404 when the short ID does not exist", async () => {
    const handlers = createUrlHandlers({ findOne: async () => null });
    const res = createResponse();

    await handlers.handleGetAnalytics({ params: { shortid: "missing" } }, res);

    assert.equal(res.statusCode, 404);
    assert.deepEqual(res.body, { error: "Short URL not found" });
});

test("analytics returns 500 when storage fails", async (t) => {
    t.mock.method(console, "error", () => {});
    const handlers = createUrlHandlers({
        findOne: async () => {
            throw new Error("database unavailable");
        },
    });
    const res = createResponse();

    await handlers.handleGetAnalytics({ params: { shortid: "test-id" } }, res);

    assert.equal(res.statusCode, 500);
    assert.deepEqual(res.body, { error: "Failed to load analytics" });
});

test("redirect records a visit and redirects to the saved URL", async () => {
    let receivedQuery;
    let receivedUpdate;
    const Model = {
        async findOneAndUpdate(query, update) {
            receivedQuery = query;
            receivedUpdate = update;
            return { redirectURL: "https://example.com/target" };
        },
    };
    const handlers = createUrlHandlers(Model);
    const res = createResponse();

    await handlers.handleRedirect({ params: { shortid: "test-id" } }, res);

    assert.deepEqual(receivedQuery, { shortid: "test-id" });
    assert.equal(typeof receivedUpdate.$push.visithistory.timestamp, "number");
    assert.equal(res.redirectURL, "https://example.com/target");
});

test("redirect returns 404 when the short ID does not exist", async () => {
    const handlers = createUrlHandlers({ findOneAndUpdate: async () => null });
    const res = createResponse();

    await handlers.handleRedirect({ params: { shortid: "missing" } }, res);

    assert.equal(res.statusCode, 404);
    assert.deepEqual(res.body, { error: "Short URL not found" });
});

test("redirect returns 500 when storage fails", async (t) => {
    t.mock.method(console, "error", () => {});
    const handlers = createUrlHandlers({
        findOneAndUpdate: async () => {
            throw new Error("database unavailable");
        },
    });
    const res = createResponse();

    await handlers.handleRedirect({ params: { shortid: "test-id" } }, res);

    assert.equal(res.statusCode, 500);
    assert.deepEqual(res.body, { error: "Failed to open short URL" });
});
