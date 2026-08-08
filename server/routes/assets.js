import express from "express";
import db from "../db.js";

const router = express.Router();

// Get all assets
router.get("/", (req, res) => {
  try {
    const assets = db.prepare("SELECT * FROM assets ORDER BY name ASC").all();
    res.json(assets);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Total nilai aset
router.get("/summary", (req, res) => {
  try {
    const result = db.prepare(
      "SELECT COALESCE(SUM(quantity * unit_price),0) AS total_value, COALESCE(SUM(quantity),0) AS total_items FROM assets"
    ).get();
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create asset
router.post("/", (req, res) => {
  try {
    const { name, category, quantity, unit_price, purchase_date, condition, notes } = req.body;
    const result = db.prepare(`
      INSERT INTO assets (name, category, quantity, unit_price, purchase_date, condition, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(name, category, quantity, unit_price, purchase_date, condition || "good", notes);

    const newAsset = db.prepare("SELECT * FROM assets WHERE id = ?").get(result.lastInsertRowid);
    res.status(201).json(newAsset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update asset
router.put("/:id", (req, res) => {
  try {
    const { name, category, quantity, unit_price, purchase_date, condition, notes } = req.body;
    db.prepare(`
      UPDATE assets SET name = ?, category = ?, quantity = ?, unit_price = ?, purchase_date = ?, condition = ?, notes = ?
      WHERE id = ?
    `).run(name, category, quantity, unit_price, purchase_date, condition, notes, req.params.id);

    const updated = db.prepare("SELECT * FROM assets WHERE id = ?").get(req.params.id);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete asset
router.delete("/:id", (req, res) => {
  try {
    db.prepare("DELETE FROM assets WHERE id = ?").run(req.params.id);
    res.json({ message: "Asset deleted" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
