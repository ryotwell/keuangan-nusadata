import express from "express";
import db from "../db.js";

const router = express.Router();

// Laba rugi + arus kas per kategori
router.get("/profit-loss", (req, res) => {
  try {
    const { from, to } = req.query;
    let where = "WHERE 1=1";
    const params = [];
    if (from) { where += " AND date >= ?"; params.push(from); }
    if (to) { where += " AND date <= ?"; params.push(to); }

    const income = db.prepare(`
      SELECT category, SUM(amount) AS total FROM transactions
      ${where} AND type = 'income' GROUP BY category ORDER BY total DESC
    `).all(...params);

    const expense = db.prepare(`
      SELECT category, SUM(amount) AS total FROM transactions
      ${where} AND type = 'expense' GROUP BY category ORDER BY total DESC
    `).all(...params);

    const totalIncome = income.reduce((s, r) => s + r.total, 0);
    const totalExpense = expense.reduce((s, r) => s + r.total, 0);

    res.json({
      income,
      expense,
      total_income: totalIncome,
      total_expense: totalExpense,
      net_profit: totalIncome - totalExpense
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Data grafik bulanan (12 bulan terakhir dari data)
router.get("/monthly", (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT
        strftime('%Y-%m', date) AS month,
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS expense
      FROM transactions
      GROUP BY month
      ORDER BY month ASC
    `).all();

    res.json(rows.map(r => ({
      month: r.month,
      income: r.income,
      expense: r.expense,
      profit: r.income - r.expense
    })));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Dashboard overview
router.get("/overview", (req, res) => {
  try {
    const income = db.prepare("SELECT COALESCE(SUM(amount),0) AS total FROM transactions WHERE type = 'income'").get();
    const expense = db.prepare("SELECT COALESCE(SUM(amount),0) AS total FROM transactions WHERE type = 'expense'").get();
    const customers = db.prepare("SELECT COUNT(*) AS count FROM customers WHERE status = 'active'").get();
    const isolated = db.prepare("SELECT COUNT(*) AS count FROM customers WHERE status = 'isolir'").get();
    const unpaid = db.prepare("SELECT COALESCE(SUM(amount),0) AS total, COUNT(*) AS count FROM invoices WHERE status = 'unpaid'").get();
    const assetValue = db.prepare("SELECT COALESCE(SUM(quantity * unit_price),0) AS total FROM assets").get();

    res.json({
      total_income: income.total,
      total_expense: expense.total,
      balance: income.total - expense.total,
      active_customers: customers.count,
      isolated_customers: isolated.count,
      unpaid_amount: unpaid.total,
      unpaid_count: unpaid.count,
      asset_value: assetValue.total
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
