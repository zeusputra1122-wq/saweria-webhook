const express = require("express");
const bodyParser = require("body-parser");
const fs = require("fs-extra");
const path = require("path");
const helmet = require("helmet");
const cors = require("cors");

const app = express();
app.use(helmet());
app.use(cors());
app.use(bodyParser.json());

const DATA_FILE = path.join(__dirname, "donations.json");
fs.ensureFileSync(DATA_FILE);

let donations = fs.readJsonSync(DATA_FILE, { throws: false }) || [];

function save() {
    fs.writeJsonSync(DATA_FILE, donations, { spaces: 2 });
}

const SAWERIA_SECRET = "Thirty One"; 
const API_KEY = "roblox-poll-key";

app.post("/saweria-webhook", (req, res) => {
    const secret = req.get("x-saweria-secret");

    if (secret !== SAWERIA_SECRET) {
        return res.status(401).json({ ok: false, msg: "Invalid secret" });
    }

    const payload = {
        id: "d_" + Date.now(),
        name: req.body.donator_name || "Anonymous",
        amount: req.body.amount || req.body.amount_raw || 0,
        message: req.body.message || "",
        timestamp: Date.now()
    };

    donations.push(payload);
    donations = donations.slice(-200);
    save();

    console.log("Donation Received:", payload);
    res.json({ ok: true });
});

app.get("/donations", (req, res) => {
    const key = req.get("x-api-key");
    if (key !== API_KEY) return res.status(401).json({ ok: false });

    const since = Number(req.query.since || 0);
    const newDonations = donations.filter(d => d.timestamp > since);

    res.json({
        ok: true,
        donations: newDonations,
        serverTime: Date.now()
    });
});

app.listen(3000, () => console.log("Server running on port 3000"));
