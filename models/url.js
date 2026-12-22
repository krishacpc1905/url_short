const mongoose = require('mongoose');
const urlSchema = new mongoose.Schema({
    shortid: {
        type: String,
        required: true,
        unique: true,
    },
  redirectURL: {
    type: String,
    required: true,
  },
  urlKey: {
    type: String,
    unique: true,
    sparse: true,
  },
  visithistory: [{ timestamp: { type: Number } }],
}, { timestamps: true });


const URL = mongoose.model('Url', urlSchema);
module.exports = URL;