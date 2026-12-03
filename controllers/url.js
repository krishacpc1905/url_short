const shortid = require("shortid");
const URL = require("../models/url");   
async function handleGenerateShortUrl(req, res) {
    const { url } = req.body || {};
    if (!url)
        return res.status(400).json({ error: "redirectURL is required" });
    
        const shortId = shortid.generate();
        await URL.create({
            shortid: shortId,
            redirectURL: url,
            visithistory: [],
        });
        return res.json({ shortid: shortId });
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
