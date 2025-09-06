const express = require("express");
const cors = require("cors");
const { nanoid } = require("nanoid");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

// In-memory storage (simple)
const urls = {}; // { shortcode: { originalUrl, expiryDate, clicks, clickDetails } }

// Create short URL
app.post("/shorturls", (req, res) => {
  const { url, validity = 30, shortcode } = req.body;
  if (!url) return res.status(400).json({ error: "URL is required" });

  const code = shortcode || nanoid(6);
  if (urls[code]) return res.status(409).json({ error: "Shortcode already in use" });

  const expiryDate = new Date(Date.now() + validity * 60000);
  urls[code] = {
    originalUrl: url,
    expiryDate,
    clicks: 0,
    clickDetails: [],
  };

  res.json({ shortLink: `http://localhost:${PORT}/${code}`, expiry: expiryDate });
});

// Redirect
app.get("/:shortcode", (req, res) => {
  const data = urls[req.params.shortcode];
  if (!data) return res.status(404).json({ error: "Not found" });
  if (new Date() > data.expiryDate) return res.status(410).json({ error: "Expired" });

  data.clicks++;
  data.clickDetails.push({ time: new Date(), ua: req.get("User-Agent") });
  res.redirect(data.originalUrl);
});

// Stats
app.get("/shorturls/:shortcode", (req, res) => {
  const data = urls[req.params.shortcode];
  if (!data) return res.status(404).json({ error: "Not found" });
  res.json({
    originalUrl: data.originalUrl,
    expiryDate: data.expiryDate,
    totalClicks: data.clicks,
    clickDetails: data.clickDetails,
  });
});

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));