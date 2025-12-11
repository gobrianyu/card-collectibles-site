/**
 * app.js
 * ------------------------------
 * Author: Brian Yu
 * Date: 2025-12-06
 * CSE 154 AC
 *
 * Backend for Card Collectibles.
 * Provides user authentication, product browsing, search,
 * purchase processing, order history retrieval, and feedback
 * through interacting with a SQLite DB.
 */

"use strict";

const express = require("express");
const sqlite3 = require("sqlite3");
const sqlite = require("sqlite");
const multer = require("multer");

const app = express();
app.use(express.urlencoded({extended: true}));
app.use(express.json());
app.use(multer().none());

const DB_PATH = "database.db";
const SORT_OPTIONS = {
  "newest": "p.date DESC",
  "price-asc": "p.price ASC",
  "price-desc": "p.price DESC",
  "name-asc": "p.name ASC",
  "name-desc": "p.name DESC",
  "rating": "avg_rating DESC"
};
const REQUIRED_FIELDS = [
  "cart", "user_id", "name", "address", "card_number", "exp_date", "cvv", "total", "date", "pass"
];
const MAX_STARS = 5;

// Registers a new user from given username, email, and password.
app.post("/auth/register", async (req, res) => {
  const username = req.body.username;
  const email = req.body.email;
  const password = req.body.password;
  if (!username || !email || !password) {
    res.type("text").status(400)
      .send("Invalid registration data.");
  }
  let db;
  try {
    db = await getDBConnection();
    await db.run(
      "INSERT INTO users (username, email, password) VALUES (?, ?, ?)",
      [username, email, password]
    );
    res.json({success: true});
  } catch (err) {
    res.type("text").status(500)
      .send("Server error creating user.");
  } finally {
    if (db) {
      await db.close();
    }
  }
});

// Authenticates and logs in user with given email and password.
app.post("/auth/login", async (req, res) => {
  const email = req.body.email;
  const password = req.body.password;
  if (!email || !password) {
    res.type("text").status(400)
      .send("Invalid email or password.");
  }
  let db;
  try {
    db = await getDBConnection();
    const user = await db.get(
      "SELECT * FROM users WHERE email = ? AND password = ?",
      [email, password]
    );
    if (!user) {
      res.type("text").status(401)
        .send("Login information is incorrect.");
    }
    res.json({success: true, username: user.username, pass: encodePassword(user.password)});
  } catch (err) {
    res.type("text").status(500)
      .send("Server error during login.");
  } finally {
    if (db) {
      await db.close();
    }
  }
});

// Retrieves basic user profile info from given username.
app.post("/profile/info", async (req, res) => {
  const username = req.body.username;
  if (!username) {
    res.type("text").status(400)
      .send("Invalid username.");
  }
  let db;
  try {
    db = await getDBConnection();
    const userInfo = await db.get(
      "SELECT id, email FROM users WHERE username = ?",
      [username]
    );
    if (!userInfo) {
      res.type("text").status(404)
        .send("User not found.");
    }
    res.json(userInfo);
  } catch (err) {
    res.type("text").status(500)
      .send("Server error fetching user info.");
  } finally {
    if (db) {
      await db.close();
    }
  }
});

// Returns list of all products.
app.get("/products", async (_, res) => {
  let db;
  try {
    db = await getDBConnection();
    const products = await db.all("SELECT * FROM products");
    res.json(products);
  } catch (err) {
    res.type("text").status(500)
      .send("Server error fetching products.");
  } finally {
    if (db) {
      await db.close();
    }
  }
});

// Searches and filters products by given search, category, and sort-by.
app.get("/products/search", async (req, res) => {
  const search = req.query.search;
  const category = req.query.category;
  const sortBy = req.query["sort_by"];

  const {query, params} = buildQuery(search, category, sortBy);

  let db;
  try {
    db = await getDBConnection();
    const products = await db.all(query, params);
    res.json(products);
  } catch (err) {
    res.type("text").status(500)
      .json("Server error fetching products.");
  } finally {
    if (db) {
      await db.close();
    }
  }
});

// Fetches details for a specific product.
app.get("/products/:id", async (req, res) => {
  const id = req.params.id;
  let db;
  try {
    db = await getDBConnection();
    const product = await db.get("SELECT * FROM products WHERE id = ?", [id]);
    if (!product) {
      res.type("text").status(404)
        .send("Item not found.");
    }
    res.json(product);
  } catch (err) {
    res.type("text").status(500)
      .send("Server error fetching product.");
  } finally {
    if (db) {
      await db.close();
    }
  }
});

// Processes a purchase transaction.
app.post("/purchase", async (req, res) => {
  const validPurchase = validatePurchase(req.body);
  const validUser = await validateUser(req.body["user_id"], req.body.pass);
  if (!validPurchase || !validUser) {
    res.type("text").status(401)
      .send("Invalid purchase request.");
  }
  let db;
  try {
    db = await getDBConnection();
    await db.run("BEGIN TRANSACTION");

    const orderId = await insertTransaction(db, req.body);
    await processCartItems(db, orderId, JSON.parse(req.body.cart));

    await db.run("COMMIT");

    res.json({orderId: orderId});
  } catch (err) {
    if (db) {
      await db.run("ROLLBACK");
    }
    res.type("text").status(500)
      .json("Server error processing purchase.");
  } finally {
    if (db) {
      await db.close();
    }
  }
});

// Retrieves purchase history for a given user.
app.post("/profile/orders", async (req, res) => {
  const userId = req.body.userId;
  const pass = req.body.pass;
  const validated = await validateUser(userId, pass);
  if (!validated) {
    res.type("text").status(401)
      .send("User not authenticated.");
  }
  let db;
  try {
    db = await getDBConnection();
    const orders = await db.all(
      "SELECT id, total, date FROM transactions WHERE user_id = ? ORDER BY date DESC",
      [userId]
    );
    const fullOrders = [];
    for (let order of orders) {
      const items = await getOrderItems(db, order.id);
      fullOrders.push({id: order.id, date: order.date, total: order.total, items: items});
    }
    res.json(fullOrders);
  } catch (err) {
    res.type("text").status(500)
      .send("Server error fetching purchase history.");
  } finally {
    if (db) {
      await db.close();
    }
  }
});

// Handles user feedback submission for a given item.
app.post("/feedback/submit/:id", async (req, res) => {
  const {rating, comment} = req.body;
  const itemId = req.params.id;
  const userId = req.body["user_id"];
  const orderId = req.body["transaction_id"];
  if (!rating || rating <= 0 || rating > MAX_STARS || !comment || !userId || !orderId) {
    res.type("text").status(400)
      .send("Invalid feedback data.");
  }
  let db;
  try {
    db = await getDBConnection();
    await validateFeedbackSubmission(db, itemId, userId, orderId);
    const now = new Date().toISOString();
    await db.run(
      `INSERT INTO product_feedback (product_id, user_id, transaction_id, rating, comment, date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [itemId, userId, orderId, rating, comment, now]
    );
    res.type("text")
      .send("Feedback submitted successfully.");
  } catch (err) {
    res.type("text").status(500)
      .send("Server error submitting feedback.");
  } finally {
    if (db) {
      await db.close();
    }
  }
});

// Get list of all feedback for a given item.
app.get("/feedback/products/:id", async (req, res) => {
  let db;
  try {
    db = await getDBConnection();
    const feedback = await db.all(
      `SELECT pf.rating, pf.comment, pf.date, u.username
       FROM product_feedback pf
       JOIN users u ON u.id = pf.user_id
       WHERE pf.product_id = ?
       ORDER BY pf.date DESC`,
      [req.params.id]
    );
    const avg = await db.get(
      "SELECT AVG(rating) AS avgRating FROM product_feedback WHERE product_id = ?",
      [req.params.id]
    );
    if (avg) {
      res.json({average: avg.avgRating, feedback: feedback});
    } else {
      res.json({average: 0, feedback: feedback});
    }
  } catch (err) {
    res.type("text").status(500)
      .send("Server error loading feedback.");
  } finally {
    if (db) {
      await db.close();
    }
  }
});

// Checks whether feedback has already been left.
app.post("/feedback/check", async (req, res) => {
  const productId = req.body["product_id"];
  const transactionId = req.body["transaction_id"];
  const userId = req.body["user_id"];
  if (!productId || !transactionId || !userId) {
    res.type("text").status(400)
      .send("Missing parameters.");
  }
  let db;
  try {
    db = await getDBConnection();
    const exists = await db.get(
      `SELECT id FROM product_feedback
       WHERE product_id = ? AND user_id = ? AND transaction_id = ?
       LIMIT 1`,
      [productId, userId, transactionId]
    );
    res.json({exists: !!exists});
  } catch (err) {
    res.type("text").status(500)
      .send("Server error checking feedback.");
  } finally {
    if (db) {
      await db.close();
    }
  }
});

// Verify that the user purchased a specific product in a specific transaction
app.post("/transactions/verify", async (req, res) => {
  const {product_id: itemId, transaction_id: transactionId, user_id: userId} = req.body;
  if (!itemId || !transactionId || !userId) {
    res.type("text").status(400)
      .send("Missing required fields.");
  }
  let db;
  try {
    db = await getDBConnection();
    const transaction = await db.get(
      "SELECT * FROM transactions WHERE id = ? AND user_id = ?",
      [transactionId, userId]
    );
    const item = await db.get(
      "SELECT * FROM transaction_items WHERE order_id = ? AND product_id = ?",
      [transactionId, itemId]
    );
    if (!item || !transaction) {
      res.json({verified: false});
    }
    res.json({verified: true});
  } catch (err) {
    res.type("text").status(500)
      .send("Server error verifying purchase.");
  } finally {
    if (db) {
      await db.close();
    }
  }
});

/**
 * Opens and returns a SQLite DB connection.
 * @returns {Promise<sqlite.Database>} - The database connection.
 */
async function getDBConnection() {
  const db = await sqlite.open({
    filename: DB_PATH,
    driver: sqlite3.Database
  });
  return db;
}

/**
 * Builds SQL query with parameters with given user search and filters.
 * @param {string} search - Search query.
 * @param {string} category - Category filter.
 * @param {string} sortBy - Sort-by selection.
 * @returns {{query: string, params: Array<string>}} SQL query and params.
 */
function buildQuery(search, category, sortBy) {
  let query = `
    SELECT p.*, IFNULL(AVG(f.rating), 0) AS avg_rating
    FROM products p
    LEFT JOIN product_feedback f ON p.id = f.product_id
    WHERE 1=1
  `;
  let params = [];

  if (search) {
    query += " AND (p.name LIKE ? OR p.category LIKE ? OR p.description LIKE ?)";
    const fuzzySearch = `%${search}%`;
    params.push(fuzzySearch, fuzzySearch, fuzzySearch);
  }

  if (category && category !== "all") {
    query += " AND p.category = ?";
    params.push(category);
  }

  query += " GROUP BY p.id";

  if (sortBy && SORT_OPTIONS[sortBy]) {
    query += ` ORDER BY ${SORT_OPTIONS[sortBy]}`;
  }

  return {query, params};
}

/**
 * Validates purchase fields.
 * @param {Object} body - Request body. Should include all required fields.
 * @returns {boolean} Whether payload is valid.
 */
function validatePurchase(body) {
  for (let field of REQUIRED_FIELDS) {
    if (!body[field]) {
      return false;
    }
  }
  return true;
}

/**
 * Validates user from given ID and encoded password.
 * @param {number} userId - User ID.
 * @param {string} password - Encoded password.
 * @returns {Promise<boolean>} Whether the user is validated.
 */
async function validateUser(userId, password) {
  let db;
  try {
    db = await getDBConnection();
    const user = await db.get(
      "SELECT * FROM users WHERE id = ? AND password = ?",
      [userId, decodePassword(password)]
    );
    if (!user) {
      return false;
    }
    return true;
  } catch (err) {
    return false;
  } finally {
    if (db) {
      await db.close();
    }
  }
}

/**
 * Encodes string.
 * @param {string} password - Password to encode.
 * @returns {string} Encoded string.
 */
function encodePassword(password) {
  return btoa(password);
}

/**
 * Decodes string.
 * @param {string} string - String to decode.
 * @returns {string} Decoded string.
 */
function decodePassword(string) {
  return atob(string);
}

/**
 * Inserts a new transaction into the DB.
 * @param {Object} db - Database connection object.
 * @param {Object} data - Transaction data to insert. Should include all required fields.
 * @returns {Promise<number>} ID of the newly inserted transaction.
 */
async function insertTransaction(db, data) {
  const result = await db.run(
    `INSERT INTO transactions
       (user_id, name, address, card_number, exp_date, cvv, total, date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data["user_id"], data.name, data.address, data["card_number"],
      data["exp_date"], data.cvv, data.total, data.date
    ]
  );
  return result.lastID;
}

/**
 * Processes the items in the cart of the given order. For each
 * item, checks if the product exists, verifies that there is enough
 * stock, updates the product stock by subtracting purchased quantity,
 * and inserts a linked record into the `transaction_items` table.
 * @param {Object} db - Database connection object.
 * @param {number} orderId - ID of the order to associate with the cart items.
 * @param {Array<Object>} cart - Array of cart items to process.
 * @throws {Error} Throws error if an item does not exist.
 * @throws {Error} Throws error if there is not enough stock for an item.
 */
async function processCartItems(db, orderId, cart) {
  for (let item of cart) {
    const product = await db.get("SELECT stock, price FROM products WHERE id = ?", [item.id]);

    if (!product) {
      throw new Error(`Product ${item.id} not found.`);
    }

    if (product.stock < item.quantity) {
      throw new Error(`Not enough stock for item ID ${item.id}.`);
    }

    await db.run("UPDATE products SET stock = stock - ? WHERE id = ?", [
      item.quantity, item.id
    ]);

    await db.run(
      `INSERT INTO transaction_items (order_id, product_id, quantity, price)
       VALUES (?, ?, ?, ?)`,
      [orderId, item.id, item.quantity, product.price]
    );
  }
}

/**
 * Retrieves all items for a given order, including product details.
 * @param {Object} db - Database connection object.
 * @param {number} orderId - ID of the order to fetch items for.
 * @returns {Promise<Array<Object>>} Promise that resolves to an array of order items.
 */
function getOrderItems(db, orderId) {
  return db.all(
    `SELECT ti.product_id AS itemId, ti.quantity, ti.price, p.name, p.image
     FROM transaction_items ti
     JOIN products p ON ti.product_id = p.id
     WHERE ti.order_id = ?`,
    [orderId]
  );
}

/**
 * Validates whether a user can submit feedback for a specific item in a given transaction.
 * Checks if the product exists, whether the transaction exists and belongs to the user,
 * whether the product was purchased in the given transaction, and whether feedback for
 * this product in this transaction has already been submitted.
 * @param {Object} db - Database connection object.
 * @param {*} itemId - ID of the product for which feedback is being submitted.
 * @param {*} userId - ID of the user submitting the feedback.
 * @param {*} orderId - ID of the transaction containing the product purchase.
 * @throws {Error} Throws an error if any of the checks fail.
 */
async function validateFeedbackSubmission(db, itemId, userId, orderId) {
  const product = await db.get("SELECT id FROM products WHERE id = ?", [itemId]);
  if (!product) {
    throw new Error("Product not found.");
  }
  const transaction = await db.get(
    "SELECT id FROM transactions WHERE id = ? AND user_id = ?",
    [orderId, userId]
  );
  if (!transaction) {
    throw new Error("You do not own this transaction.");
  }
  const item = await db.get(
    "SELECT id FROM transaction_items WHERE order_id = ? AND product_id = ?",
    [orderId, itemId]
  );
  if (!item) {
    throw new Error("Product not purchased in this transaction.");
  }
  const exists = await db.get(
    `SELECT id FROM product_feedback
     WHERE product_id = ? AND user_id = ? AND transaction_id = ?`,
    [itemId, userId, orderId]
  );
  if (exists) {
    throw new Error("Feedback already submitted for this item.");
  }
}

app.use(express.static("public"));

const PORT = process.env.PORT || 8000;
app.listen(PORT);
