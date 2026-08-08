import express from "express";
import db from "../db.js";

const router = express.Router();

// Get all packages
router.get("/", (req, res) => {
  try {
    const packages = db.prepare("SELECT * FROM packages ORDER BY price ASC").all();
    res.json(packages);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get package by ID
router.get("/:id", (req, res) => {
  try {
    const pkg = db.prepare("SELECT * FROM packages WHERE id = ?").get(req.params.id);
    if (!pkg) return res.status(404).json({ error: "Package not found" });
    res.json(pkg);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create package
router.post("/", (req, res) => {
  try {
    const { name, speed_mbps, price, description } = req.body;
    const result = db.prepare(
      "INSERT INTO packages (name, speed_mbps, price, description) VALUES (?, ?, ?, ?)"
    ).run(name, speed_mbps, price, description);

    const newPackage = db.prepare("SELECT * FROM packages WHERE id = ?").get(result.lastInsertRowid);
    res.status(201).json(newPackage);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update package
router.put("/:id", (req, res) => {
  try {
    const { name, speed_mbps, price, description, active } = req.body;
    db.prepare(
      "UPDATE packages SET name = ?, speed_mbps = ?, price = ?, description = ?, active = ? WHERE id = ?"
    ).run(name, speed_mbps, price, description, active, req.params.id);

    const updated = db.prepare("SELECT * FROM packages WHERE id = ?").get(req.params.id);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete package
router.delete("/:id", (req, res) => {
  try {
    db.prepare("DELETE FROM packages WHERE id = ?").run(req.params.id);
    res.json({ message: "Package deleted" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
