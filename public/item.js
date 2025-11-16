// Sample mock data; replace with real data from db in future
const items = [
    {
        id: "1",
        name: "Vintage Pokemon Card",
        price: "$25.00",
        category: "Pokemon Cards",
        description: "A rare vintage Pokemon card in excellent condition. Perfect for collectors and fans.",
        image: "placeholder"
    },
    {
        id: "2",
        name: "Nike Air Jordan 1",
        price: "$150.00",
        category: "Sneakers",
        description: "Classic Air Jordan sneakers. A must-have for any sneaker collector.",
        image: "placeholder"
    },
    {
        id: "3",
        name: "Marvel Comic #1",
        price: "$75.00",
        category: "Comics",
        description: "The original Marvel Comic issue that started it all. Great collector's item.",
        image: "placeholder"
    }
];

// TODO: Currently showing default item; when future item objects are implemented and extractable
// from DB, implement dynamic loading.

// Get URL parameters
const params = new URLSearchParams(window.location.search);
const itemId = params.get("id");

// Find the item by ID
const item = items.find(i => i.id === itemId);

// Select HTML elements
const itemName = document.getElementById("item-name");
const itemPrice = document.getElementById("item-price");
const itemCategory = document.getElementById("item-category");
const itemDescription = document.getElementById("item-description");
const itemImage = document.getElementById("item-image");

// Load item or default; example load, not finished
if (item) {
    itemName.textContent = item.name;
    itemPrice.textContent = item.price;
    itemCategory.textContent = `Category: ${item.category}`;
    itemDescription.textContent = item.description;
    itemImage.src = item.image;
    document.title = `${item.name} - Collectibles Shop`;
} else {
    console.log("No item ID provided. Showing default item.");
}
