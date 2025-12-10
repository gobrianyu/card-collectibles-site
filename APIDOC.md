# Collectibles Site API Documentation
Describes the backend API for the Card Collectibles e-commerce site. Supports user authentication, product browsing and search, purchases, order history retrieval, and product feedback.

## Register User
**Request Format:** POST /auth/register

**Request Type:** POST

**Returned Data Format:** JSON

**Description:**
Creates a new user account. Expects `username`, `email`, and `password` in the request body.

**Example Request:**

POST /auth/register

Body: username=Example Name, email=example@example.com, password=abc123

**Example Response:**

```json
{
  "success": true
}
```

**Error Handling:**
- Returns 400: "Invalid registration data" if any field is missing or invalid.
- Returns 500: "Server error creating user" if there is a database or server error during user creation.


## Login User
**Request Format:** POST /auth/login

**Request Type:** POST

**Returned Data Format:** JSON

**Description:**
Authenticates a user with email and password.

**Example Request:**
POST /auth/login

Body: email=example@example.com, password=abc123

**Example Response:**

```json
{
  "success": true,
  "username": "Example Name"
}
```

**Error Handling:**
- Returns 400: "Invalid email or password" if email or password is missing.
- Returns 401: "Login information is incorrect" if credentials are incorrect.
- Returns 500: "Server error during login." on server errors.


## Get User Profile Info
**Request Format:** POST /profile/info

**Request Type:** POST

**Returned Data Format:** JSON

**Description:**
Fetches basic profile information for a user by `username`.

**Example Request:**
POST /profile/info

Body: `username=Example Name`

**Example Response:**
```json
{
  "id": 1,
  "email": "example@example.com"
}
```

**Error Handling:**
- Returns 400: "Invalid username" if username is missing.
- Returns 404: "User not found" if user does not exist.
- Returns 500: "Server error fetching user info" on server or database errors.


## Get All Products
**Request Format:** GET /products

**Request Type:** GET

**Returned Data Format:** JSON

**Description:**
Retrieves a list of all available products.

**Example Request:**
GET /products

**Example Response:**
```json
[
  {"id": 1, "name": "Rare Dragon Card", "price": 49.99, "category": "Fantasy", "stock": 10},
  {"id": 2, "name": "Legendary Warrior", "price": 59.99, "category": "Battle", "stock": 5}
]
```

**Error Handling:**
- Returns 500: "Server error fetching products" on server or database failure.


## Search Products
**Request Format:** GET /products/search?search=term&category=category&sort_by=option

**Request Type:** GET

**Returned Data Format:** JSON

**Description:**
Searches and filters products by optional parameters:
- `search`: keyword to match product name, category, or description.
- `category`: product category filter.
- `sort_by`: one of `newest`, `price-asc`, `price-desc`, `name-asc`, `name-desc`, or `rating`.

**Example Request:**
GET /products/search?search=dragon&category=fantasy&sort_by=rating

**Example Response:**
```json
[
  {"id": 1, "name": "Rare Dragon Card", "avg_rating": 4.8},
]
```

**Error Handling:**
- Returns 500: "Server error fetching products" if query execution fails.


## Product Details
**Request Format:** GET /products/:id

**Request Type:** GET

**Returned Data Format:** JSON

**Description:**
Fetches full details for a single product by its ID.

**Example Request:**
GET /products/2

**Example Response:**
```json
{
  "id": 2,
  "name": "Legendary Warrior",
  "price": 59.99,
  "stock": 5,
  "description": "Classic collectible battle card."
}
```

**Error Handling:**
- Returns 404: "Item not found" if the product is not found.
- Returns 500: "Server error fetching product" if there is a database error.


## Process Purchase
**Request Format:** POST /purchase

**Request Type:** POST

**Returned Data Format:** JSON

**Description:**
Submits a purchase transaction for processing.
Requires the following fields:
`cart`, `user_id`, `pass`, `name`, `address`, `card_number`, `exp_date`, `cvv`, `total`, `date`.

**Example Request:**
POST /purchase

Body:
```json
{
  "user_id": 2,
  "pass": "YWJjMTIz",
  "name": "Example Name",
  "address": "123 Card St.",
  "card_number": "1234123412341234",
  "exp_date": "01/26",
  "cvv": "123",
  "cart": "[{\"id\":1,\"quantity\":2}]",
  "total": 99.98,
  "date": "2025-12-06T10:00:00Z"
}
```

**Example Response:**
```json
{"orderId": 15}
```

**Error Handling:**
- Returns 401 if required fields are missing or if user is not validated.
- Returns 500: "Server error processing purchase" if transaction fails or rollback occurs.


## User Order History
**Request Format:** POST /profile/orders

**Request Type:** POST

**Returned Data Format:** JSON

**Description:**
Retrieves all completed orders for a specific user, including purchased items.

**Example Request:**
POST /profile/orders

Body:
```json
{
  "userId": 1,
  "pass": "YWJjMTIz"
}
```

**Example Response:**
```json
[
  {
    "id": 15,
    "date": "2025-12-06T10:00:00Z",
    "total": 99.98,
    "items": [
      {"itemId": 1, "name": "Rare Dragon Card", "quantity": 2, "price": 49.99}
    ]
  }
]
```

**Error Handling:**
- Returns 401: "User not authenticated" if user is not authenticated.
- Returns 500: "Server error fetching purchase history" if order retrieval fails.


## Submit Product Feedback
**Request Format:** POST /feedback/submit/:id

**Request Type:** POST

**Returned Data Format:** Text

**Description:**
Allows a user to submit feedback for a purchased product, providing a rating (1–5) and a comment.

**Example Request:**
POST /feedback/submit/1

Body:
```json
{
  "user_id": 2,
  "transaction_id": 15,
  "rating": 5,
  "comment": "Example comment"
}
```

**Example Response:**
"Feedback submitted successfully."


**Error Handling:**
- Returns 400 if data is missing or invalid.
- Returns 500 if the database operation fails or product is not valid.

---

## Get Product Feedback
**Request Format:** GET /feedback/products/:id

**Request Type:** GET

**Returned Data Format:** JSON

**Description:**
Fetches all user feedback for a given product, including usernames and average rating.

**Example Request:**
GET /feedback/products/1

**Example Response:**
```json
{
  "average": 5.0,
  "feedback": [
    {"rating": 5, "comment": "Example comment", "date": "2025-12-09", "username": "Example Name"}
  ]
}
```

**Error Handling:**
- Returns 500: "Server error loading feedback" if feedback loading fails.


## Check Feedback Existence
**Request Format:** POST /feedback/check

**Request Type:** POST

**Returned Data Format:** JSON

**Description:**
Checks whether feedback for a product in a specific transaction has already been submitted by a user.

**Example Request:**
POST /feedback/check

Body: `product_id=1`, `transaction_id=15`, `user_id=2`

**Example Response:**
```json
{"exists": true}
```

**Error Handling:**
- Returns 400: "Missing parameters" if parameters are missing.
- Returns 500: "Server error checking feedback" if query execution fails.


## Verify Product Purchase
**Request Format:** POST /transactions/verify

**Request Type:** POST

**Returned Data Format:** JSON

**Description:**
Verifies that a user purchased a specific product as part of a specific transaction.

**Example Request:**
POST /transactions/verify

Body: `product_id=1`, `transaction_id=15`, `user_id=2`

**Example Response:**
```json
{"verified": true}
```

**Error Handling:**
- Returns 400: "Missing required fields" if required fields are missing.
- Returns 500: "Server error verifying purchase" if verification encounters a server error.
