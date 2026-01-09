const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
require('dotenv').config(); // Loads variables from your .env file

const app = express();

// Use process.env.PORT for deployment, defaults to 5000 locally
const PORT = process.env.PORT || 5000;

// --- Middleware ---
app.use(cors());
app.use(bodyParser.json());

// --- 1. MONGODB CONNECTION ---
// Pulls the connection string from your .env file
const MONGO_URI = process.env.MONGO_URI;

mongoose.connect(MONGO_URI)
    .then(() => console.log("✅ MongoDB Connected Successfully"))
    .catch(err => console.log("❌ MongoDB Connection Error:", err));

// --- 2. DEFINE SCHEMA ---
const bookSchema = new mongoose.Schema({
    title: { type: String, required: true },
    author: String,
    category: String,
    publishedYear: Number,
    availableCopies: { type: Number, min: [0, 'Stock cannot be negative'] } 
});

const Book = mongoose.model('Book', bookSchema);

// --- 3. API ROUTES ---

// 0. HOME ROUTE (To check if server is running)
app.get('/', (req, res) => {
    res.send("🚀 Library Server is Running!");
});

// 1. READ ALL (With Filters: Category & Year)
app.get('/books', async (req, res) => {
    try {
        const { category, minYear } = req.query;
        let filter = {};

        if (category) filter.category = category;
        if (minYear) filter.publishedYear = { $gt: parseInt(minYear) };

        const books = await Book.find(filter);
        res.json(books);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. INSERT 7 SAMPLE BOOKS (Seed Data)
app.post('/books/seed', async (req, res) => {
    const sampleBooks = [
        { title: "The Great Gatsby", author: "F. Scott Fitzgerald", category: "Fiction", publishedYear: 1925, availableCopies: 5 },
        { title: "Atomic Habits", author: "James Clear", category: "Self-Help", publishedYear: 2018, availableCopies: 10 },
        { title: "Sapiens", author: "Yuval Noah Harari", category: "History", publishedYear: 2011, availableCopies: 3 },
        { title: "1984", author: "George Orwell", category: "Fiction", publishedYear: 1949, availableCopies: 0 },
        { title: "The Alchemist", author: "Paulo Coelho", category: "Fiction", publishedYear: 1988, availableCopies: 8 },
        { title: "Deep Work", author: "Cal Newport", category: "Productivity", publishedYear: 2016, availableCopies: 4 },
        { title: "Rich Dad Poor Dad", author: "Robert Kiyosaki", category: "Finance", publishedYear: 1997, availableCopies: 0 }
    ];
    try {
        await Book.deleteMany({}); 
        await Book.insertMany(sampleBooks);
        res.json({ message: "✅ 7 Books Inserted Successfully!" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. CREATE SINGLE BOOK
app.post('/books', async (req, res) => {
    try {
        const newBook = new Book(req.body);
        await newBook.save();
        res.status(201).json(newBook);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// 4. UPDATE STOCK
app.put('/books/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const updatedBook = await Book.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });

        if (!updatedBook) return res.status(404).json({ error: "❌ Book not found" });
        res.json(updatedBook);
    } catch (err) {
        res.status(400).json({ error: "❌ Error: " + err.message });
    }
});

// 5. DELETE SINGLE BOOK
app.delete('/books/:id', async (req, res) => {
    try {
        await Book.findByIdAndDelete(req.params.id);
        res.json({ message: "Book deleted" });
    } catch (err) {
        res.status(500).json({ error: "Delete failed" });
    }
});

// START SERVER
app.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
});