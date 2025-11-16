# Collectibles Site API Documentation
Describes the backend API for the collectibles e-commerce site. Supports fetching products, details,
purchases, user login, account creation, and more.

## Register User
**Request Format:** POST /auth/register

**Request Type:** POST

**Returned Data Format:** JSON

**Description:**

Creates a new user account. Expects `email`, `password`, and `name`.

**Example Request:**

POST http://localhost:8000/auth/register

Body: email=example@example.com, password=abc123, name=Example Name

**Example Response:**

```json
{
  "message": "User registered successfully.",
  "userId": 1
}
```

**Error Handling:**
- Returns 400 with message "Invalid registration data." if data already registered or malformed.
- Returns 500 with message "Server error creating user." if server fails.


## Login
**Request Format:** POST /auth/login

**Request Type:** POST

**Returned Data Format:** Plain text

**Description:**

Authenticates a user.

**Example Request:**

POST http://localhost:8000/auth/login

Body: email=example@example.com, password=abc123

**Example Response:**

```
"User successfully authenticated."
```

**Error Handling:**
- Returns 401 with message "Invalid email or password." if user not authenticated.
- Returns 500 with message "Server error during login." if server fails to authenticate.


## Get Product List
**Request Format:** GET /products

**Request Type:** GET

**Returned Data Format:** JSON

**Description:**

Returns full product catalogue as an array of product objects.

**Example Request:**

GET http://localhost:8000/products

**Example Response:**

```json
[
  {"id": 1, "name": "Item 1", "price": 9.99, "image": "image1.png"},
  {"id": 2, "name": "Item 2", "price": 99.99, "image": "image2.png"},
  {"id": 3, "name": "Item 3", "price": 1.99, "image": "image3.png"},
]
```

**Error Handling:**
- Returns 500 with message "Server error fetching products." if server fails to fetch.


## Get Product Details
**Request Format:** GET /product/:id

**Request Type:** GET

**Returned Data Format:** JSON

**Description:**

Returns product details for a specific product ID.

**Example Request:**

GET http://localhost:8000/products/1

**Example Response:**

```json
{
  "id": 1,
  "name": "Item 1",
  "price": 9.99,
  "stock": 10,
  "description": "Example description.",
  "images": ["image1-1.png", "image1-2.png"]
}
```

**Error Handling:**
- Returns 404 with message "Product not found." if product ID doesn't exist.
- Returns 500 with message "Server error fetching product." if failed to fetch.


## Add to Cart
**Request Format:** POST /cart/add

**Request Type:** POST

**Returned Data Format:** JSON

**Description:**

Adds a product to the cart. Expects `id` and `quantity` in request body. Returns current
cart.

**Example Request:**

POST http://localhost:8000/cart/add

Body: id=10, quantity=3

**Example Response:**

```json
[
  {"id": 1, "name": "Item 1", "quantity": 1, "price": 9.99},
  {"id": 10, "name": "Item 10", "quantity": 3, "price": 29.97}
]
```

**Error Handling:**
- Returns 400 with message "Invalid cart data." if cart data malformed.
- Returns 400 with message "Product out of stock." if product is out of stock.
- Returns 500 with message "Server error updating cart." if server fails to add to cart.



## Get Cart
**Request Format:** GET /cart

**Request Type:** GET

**Returned Data Format:** JSON

**Description:**

Returns current user's shopping cart.

**Example Request:**

GET http://localhost:8000/cart

**Example Response:**

```json
[
  {"id": 1, "name": "Item 1", "quantity": 1, "price": 9.99},
  {"id": 10, "name": "Item 10", "quantity": 3, "price": 29.97}
]
```

**Error Handling:**
- Returns 500 with message "Server error loading cart." if failed to load cart.


## Delete From Cart
**Request Format:** POST /cart/delete

**Request Type:** POST

**Returned Data Format:** JSON

**Description:**

Deletes item from cart. Expects `id` and `quantity` in request body. Responds with updated cart.

**Example Request:**

POST http://localhost:8000/cart/delete

Body: id=1, quantity=1

**Example Response:**

```json
[
  {"id": 10, "name": "Item 10", "quantity": 3, "price": 29.97}
]
```

**Error Handling:**
- Returns 400 with message "Invalid product ID." if product ID does not exist.
- Returns 400 with message "Invalid quantity." if quantity to delete from cart is invalid.
- Returns 500 with message "Server error removing item." if server fails to delete item from cart.