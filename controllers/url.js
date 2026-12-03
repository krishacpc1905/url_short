const shortid = require("shortid");
const URL = require("../models/url");   
async function handleGenerateShortUrl(req, res) {
    const body = req.body;
    if (!body.url) 
        return res.status(400).json({ error: "redirectURL is required" });
    
        const shortId = shortid.generate();
        await URL.create({
            shortid: shortId,
            redirectURL:body.url,
            visithistory: [],
        });
        return res.json({ shortid: shortId });
    }

    module.exports = {
        handleGenerateShortUrl,
    };