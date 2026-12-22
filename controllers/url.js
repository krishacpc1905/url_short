const shortid = require("shortid");
const URL = require("../models/url");   
async function handleGenerateShortUrl(req, res) {
    const { url } = req.body || {};
    if (!url)
        return res.status(400).json({ error: "url is required" });

    const existingEntry = await URL.findOne({ redirectURL: url }).sort({
        createdAt: 1,
        _id: 1,
    });

    if (existingEntry) {
        return res.json({ shortid: existingEntry.shortid });
    }

    const shortId = shortid.generate();
    let entry;

    try {
        entry = await URL.findOneAndUpdate(
            { urlKey: url },
            {
                $setOnInsert: {
                    shortid: shortId,
                    redirectURL: url,
                    urlKey: url,
                    visithistory: [],
                },
            },
            { upsert: true, new: true },
        );
    } catch (error) {
        if (error.code !== 11000) {
            throw error;
        }

        entry = await URL.findOne({ urlKey: url });
        if (!entry) {
            throw error;
        }
    }

    return res.json({ shortid: entry.shortid });
}

async function handleGetAnalytics(req, res) {
    const { shortid } = req.params;
    const entry = await URL.findOne({ shortid });

    if (!entry) {
        return res.status(404).json({ error: "Short URL not found" });
    }

    return res.json({
        totalClicks: entry.visithistory.length,
        analytics: entry.visithistory,
    });
}

    module.exports = {
        handleGenerateShortUrl,
        handleGetAnalytics
    };
