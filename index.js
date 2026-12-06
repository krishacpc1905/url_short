require('dotenv').config();


const express = require('express');
const path = require('path');
const {connectToMongoDB}= require("./connect");
const app = express();
const PORT = 8001;
const urlRoutes = require('./routes/url');
const {handleRedirect} = require('./controllers/url');

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use("/url", urlRoutes);
app.get("/:shortid", handleRedirect);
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
