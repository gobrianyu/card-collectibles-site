CREATE TABLE "products" (
	"id"	INTEGER,
	"name"	TEXT NOT NULL,
	"price"	INTEGER NOT NULL,
	"description"	TEXT,
	"stock"	INTEGER DEFAULT 0,
	"date"	TEXT NOT NULL,
	"image"	TEXT DEFAULT 'default.png',
	"category"	TEXT,
	PRIMARY KEY("id" AUTOINCREMENT)
)

CREATE TABLE "transaction_items" (
	"id"	INTEGER,
	"order_id"	INTEGER NOT NULL,
	"product_id"	INTEGER NOT NULL,
	"quantity"	INTEGER NOT NULL,
	"price"	INTEGER NOT NULL,
	PRIMARY KEY("id" AUTOINCREMENT),
	FOREIGN KEY("order_id") REFERENCES "transactions"("id") ON DELETE CASCADE,
	FOREIGN KEY("product_id") REFERENCES "products"("id")
)

CREATE TABLE "transactions" (
	"id"	INTEGER,
	"user_id"	INTEGER NOT NULL,
	"name"	TEXT NOT NULL,
	"address"	TEXT NOT NULL,
	"card_number"	TEXT NOT NULL,
	"exp_date"	TEXT NOT NULL,
	"cvv"	TEXT NOT NULL,
	"total"	INTEGER NOT NULL,
	"date"	TEXT NOT NULL,
	PRIMARY KEY("id" AUTOINCREMENT),
	FOREIGN KEY("user_id") REFERENCES "users"("id")
)

CREATE TABLE "users" (
	"id"	INTEGER,
	"email"	TEXT NOT NULL UNIQUE,
	"password"	TEXT NOT NULL,
	"username"	TEXT NOT NULL UNIQUE,
	PRIMARY KEY("id" AUTOINCREMENT)
)

CREATE TABLE "product_feedback" (
	"id"	INTEGER,
	"product_id"	INTEGER NOT NULL,
	"user_id"	INTEGER NOT NULL,
	"transaction_id"	INTEGER NOT NULL,
	"rating"	INTEGER NOT NULL CHECK("rating" >= 1 AND "rating" <= 5),
	"comment"	TEXT,
	"date"	TEXT NOT NULL,
	PRIMARY KEY("id" AUTOINCREMENT),
	FOREIGN KEY("product_id") REFERENCES "products"("id"),
	FOREIGN KEY("transaction_id") REFERENCES "transactions"("id"),
	FOREIGN KEY("user_id") REFERENCES "users"("id")
)