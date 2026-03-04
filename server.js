const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

mongoose.connect("mongodb://127.0.0.1:27017/expenseDB")
.then(() => console.log("MongoDB Connected"));

const ExpenseSchema = new mongoose.Schema({
  title: String,
  amount: Number,
  type: String,
  category: String,
  date: String,
  note: String
});

const Expense = mongoose.model("Expense", ExpenseSchema);

app.post("/add-expense", async (req, res) => {
  try {
    const newExpense = new Expense(req.body);
    await newExpense.save();
    res.send("Expense saved successfully");
  } catch (err) {
    console.log(err);
  }
});

app.listen(5000, () => {
  console.log("Server started on port 5000");
});