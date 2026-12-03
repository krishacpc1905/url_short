const {}= require("nanoid");
const URL = require("../models/url");   
async function handleGenerateShortUrl(req, res) {
    const body = req.body;
    if (!body.url) 
        return res.status(400).json({ error: "redirectURL is required" });
    
        const shortid = nanoid(8);
        await URL.create({
            shortid,
            redirectURL:body.url,
            visithistory: [],
        });
        return res.json({ shortid });
    }

    module.exports = {
        handleGenerateShortUrl,
    };