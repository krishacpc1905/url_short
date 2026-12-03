require('dotenv').config();


const express = require('express');
const {connectToMongoDB}= require("./connect");
const app = express();
const PORT = 8001;
const urlRoutes = require('./routes/url');
app.use("/url", urlRoutes);
connectToMongoDB(process.env.MONGO_URI).then(() => {
  console.log("Connected to MongoDB");
});
app.listen(PORT, () => {
  console.log(`Server is started at port ${PORT}`);
});
