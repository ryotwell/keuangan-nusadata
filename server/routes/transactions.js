import express from "express";
import db from "../db.js";

const router = express.Router();

// Get all transactions (optional filters: type, from, to)
router.get("/", (req, res) => {
  try {
    const { type, from, to } = req.query;
    let query = "SELECT * FROM transactions WHERE 1=1";
    const params = [];

    if (type) {
      query += " AND type = ?";
      params.push(type);
    }
    if (from) {
      query += " AND date >= ?";
      params.push(from);
    }
    if (to) {
      query += " AND date <= ?";
      params.push(to);
    }
    query += " ORDER BY date DESC, id DESC";

    const transactions = db.prepare(query).all(...params);
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Summary (total income, expense, balance)
router.get("/summary", (req, res) => {
  try {
    const income = db.prepare("SELECT COALESCE(SUM(amount),0) AS total FROM transactions WHERE type = 'income'").get();
    const expense = db.prepare("SELECT COALESCE(SUM(amount),0) AS total FROM transactions WHERE type = 'expense'").get();
    res.json({
      income: income.total,
      expense: expense.total,
      balance: income.total - expense.total
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create transaction
router.post("/", (req, res) => {
  try {
    const { type, category, description, amount, date, invoice_id } = req.body;
    const result = db.prepare(`
      INSERT INTO transactions (type, category, description, amount, date, invoice_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(type, category, description, amount, date || null, invoice_id || null);

    const newTrx = db.prepare("SELECT * FROM transactions WHERE id = ?").get(result.lastInsertRowid);
    res.status(201).json(newTrx);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update transaction
router.put("/:id", (req, res) => {
  try {
    const { type, category, description, amount, date } = req.body;
    db.prepare(`
      UPDATE transactions SET type = ?, category = ?, description = ?, amount = ?, date = ?
      WHERE id = ?
    `).run(type, category, description, amount, date, req.params.id);

    const updated = db.prepare("SELECT * FROM transactions WHERE id = ?").get(req.params.id);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete transaction
router.delete("/:id", (req, res) => {
  try {
    db.prepare("DELETE FROM transactions WHERE id = ?").run(req.params.id);
    res.json({ message: "Transaction deleted" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
