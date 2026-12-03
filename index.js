require('dotenv').config();


const express = require('express');
const {connectToMongoDB}= require("./connect");
const app = express();
const PORT = 8001;
const URL = require('./models/url');
const urlRoutes = require('./routes/url');

app.use(express.json());
app.use("/url", urlRoutes);
app.get("/:shortid", async (req, res) => {
  const shortId = req.params.shortid;
  const entry = await URL.findOneAndUpdate(
    { shortid: shortId },
    {
      $push: {
        visithistory: { timestamp: Date.now() },
      },
    },
  );

  if (!entry) {
    return res.status(404).json({ error: "Short URL not found" });
  }

  return res.redirect(entry.redirectURL);
});
async function startServer() {
  try {
    await connectToMongoDB(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    app.listen(PORT, () => {
      console.log(`Server is started at port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to connect to MongoDB:", error.message);
    process.exitCode = 1;
  }
}

startServer();
