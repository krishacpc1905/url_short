const shortid = require("shortid");
const UrlModel = require("../models/url");

function getValidUrl(value) {
    if (typeof value !== "string") return null;

    try {
        const parsedUrl = new URL(value);
        if (!["http:", "https:"].includes(parsedUrl.protocol)) return null;
        return parsedUrl.href;
    } catch {
        return null;
    }
}

function createUrlHandlers(Model, generateShortId = shortid.generate) {
    async function handleGenerateShortUrl(req, res) {
        const redirectURL = getValidUrl(req.body?.url);
        if (!redirectURL) {
            return res.status(400).json({
                error: "A valid URL beginning with http:// or https:// is required",
            });
        }

        try {
            const shortId = generateShortId();
            await Model.create({
                shortid: shortId,
                redirectURL,
                visithistory: [],
            });
            return res.status(201).json({ shortid: shortId });
        } catch (error) {
            console.error("Failed to create short URL:", error.message);
            return res.status(500).json({ error: "Failed to create short URL" });
        }
    }

    async function handleGetAnalytics(req, res) {
        try {
            const entry = await Model.findOne({ shortid: req.params.shortid });

            if (!entry) {
                return res.status(404).json({ error: "Short URL not found" });
            }

            return res.json({
                totalClicks: entry.visithistory.length,
                analytics: entry.visithistory,
            });
        } catch (error) {
            console.error("Failed to load analytics:", error.message);
            return res.status(500).json({ error: "Failed to load analytics" });
        }
    }

    async function handleRedirect(req, res) {
        try {
            const entry = await Model.findOneAndUpdate(
                { shortid: req.params.shortid },
                { $push: { visithistory: { timestamp: Date.now() } } },
            );

            if (!entry) {
                return res.status(404).json({ error: "Short URL not found" });
            }

            return res.redirect(entry.redirectURL);
        } catch (error) {
            console.error("Failed to redirect short URL:", error.message);
            return res.status(500).json({ error: "Failed to open short URL" });
        }
    }

    return {
        handleGenerateShortUrl,
        handleGetAnalytics,
        handleRedirect,
    };
}

const handlers = createUrlHandlers(UrlModel);

module.exports = {
    ...handlers,
    createUrlHandlers,
    getValidUrl,
};
