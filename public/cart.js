/**
 * cart.js
 * ------------------------------
 * Author: Brian Yu
 * Date: 2025-12-06
 * CSE 154 AC
 *
 * Handles the shopping cart page logic for Card Collectibles.
 * It loads cart items from localStorage, validates stock against the database,
 * updates or removes items when stock changes, displays subtotal and item
 * controls, and provides navigation to checkout.
 */

"use strict";

(function () {
  const ITEM_API = "/products/";
  const IMAGE_PATH = "img/";
  const ITEM_PAGE = "item.html?id=";
  const HOME_PAGE = "index.html";
  const LOGIN_PAGE = "login.html";
  const PROFILE_PAGE = "profile.html";
  const CHECKOUT_PAGE = "checkout.html";

  let subtotal = 0;

  window.addEventListener("load", init);

  /**
   * Initialises the cart page by verifying login,
   * setting up buttons, and loading cart items.
   */
  async function init() {
    if (!isAuth()) {
      navToPage(LOGIN_PAGE);
    }
    qs("h1").addEventListener("click", () => navToPage(HOME_PAGE));
    qs("header button").addEventListener("click", () => navToPage(PROFILE_PAGE));
    qs("#checkout-box button").addEventListener("click", () => navToPage(CHECKOUT_PAGE));
    loadCart();
  }

  /**
   * Controls loading, validating, and rendering the cart.
   */
  async function loadCart() {
    let cart = getCart();
    if (cart.length === 0) {
      showEmptyCartUI();
    } else {
      const { updatedCart, stockChanged } = await validateCartStock(cart);
      if (updatedCart.length === 0) {
        saveCart(updatedCart);
        showEmptyCartUI();
        showStockWarning();
      } else {
        if (stockChanged) {
          saveCart(updatedCart);
          showStockWarning();
        }
        await renderCart(updatedCart);
        updateSubtotal();
      }
    }
  }


  /**
   * Validates the cart against current stock.
   * Removes items with 0 stock and clamps quantities to max stock if needed.
   * @param {Array} cart - The user's current cart from localStorage.
   * @returns {Promise<{updatedCart: Array, stockChanged: boolean}>}
   *    A Promise of the updated cart and whether or not the stock was changed.
   */
  async function validateCartStock(cart) {
    let updatedCart = [...cart];
    let stockChanged = false;
    for (const {id, quantity} of cart) {
      const itemData = await getItemInfo(id);
      if (itemData) {
        if (itemData.stock === 0) {
          updatedCart = updatedCart.filter(i => i.id !== id);
          stockChanged = true;
        } else if (quantity > itemData.stock) {
          const item = updatedCart.find(i => i.id === id);
          item.quantity = itemData.stock;
          stockChanged = true;
        }
      } else {
        updatedCart = updatedCart.filter(i => i.id !== id);
        stockChanged = true;
      }
    }
    return { updatedCart, stockChanged };
  }

  /**
   * Renders all cart items into the DOM.
   * @param {Array} cart - The current cart; should be validated and updated.
   */
  async function renderCart(cart) {
    const itemsContainer = id("cart-items");
    itemsContainer.innerHTML = "";
    for (const {id, quantity} of cart) {
      const itemData = await getItemInfo(id);
      if (itemData) {
        const card = buildCartItemCard(itemData, quantity);
        itemsContainer.appendChild(card);
      }
    }
  }


  /**
   * Displays the UI for an empty cart state.
   */
  function showEmptyCartUI() {
    const text = gen("h2");
    text.textContent = "You don't have any items in your cart.";

    const homeButton = gen("button");
    homeButton.textContent = "Start shopping!";
    homeButton.classList.add("large-btns");
    homeButton.addEventListener("click", () => navToPage(HOME_PAGE));

    const emptyCartCard = gen("div");
    emptyCartCard.id = "empty-cart";
    emptyCartCard.append(text);
    emptyCartCard.append(homeButton);

    const container = id("cart-container");
    container.innerHTML = "";
    container.append(emptyCartCard);
  }

  /**
   * Shows a temporary warning message when items were modified
   * or removed due to stock issues.
   */
  function showStockWarning() {
    const warningText = gen("p");
    warningText.textContent = "⚠ Some items in your cart have changed due to limited stock.";

    const warning = gen("div");
    warning.classList.add("cart-warning");
    warning.appendChild(warningText);

    const container = id("cart-container");
    container.prepend(warning);
    setTimeout(() => warning.remove(), 4000);
  }

  /**
   * Fetches item information from the backend.
   * @param {number} itemId - ID of the item to fetch.
   * @returns {Promise<Object|null>} The product data or null on error.
   */
  async function getItemInfo(itemId) {
    try {
      const res = await fetch(ITEM_API + itemId);
      await statusCheck(res);
      return await res.json();
    } catch (err) {
      return null;
    }
  }

  /**
   * Builds and returns the full cart item card for the given item.
   * @param {Object} item - The item data.
   * @param {number} quantity - Quantity of the item.
   * @returns {HTMLElement} DOM Element of item card.
   */
  function buildCartItemCard(item, quantity) {
    const card = gen("div");
    card.classList.add("cart-item-card");

    subtotal += (item.price * quantity) / 100;

    const img = gen("img");
    img.classList.add("cart-item-img");
    img.src = IMAGE_PATH + item.image;

    const info = buildCartItemInfo(item, quantity);

    card.appendChild(img);
    card.appendChild(info);

    return card;
  }

  /**
   * Builds the cart item card's info section.
   * @param {Object} item - The item data.
   * @param {number} quantity - Quantity of the item.
   * @returns {HTMLElement} DOM Element for item card's info section.
   */
  function buildCartItemInfo(item, quantity) {
    const nameLink =  gen("a");
    nameLink.classList.add("cart-item-name");
    nameLink.href = ITEM_PAGE + item.id;
    nameLink.textContent = item.name;

    const price = gen("p");
    price.classList.add("cart-item-price");
    price.textContent = "$" + ((item.price * quantity) / 100).toFixed(2);

    const qtyLabel = gen("label");
    qtyLabel.textContent = "Quantity:";

    const qtyInput = gen("input");
    qtyInput.type = "number";
    qtyInput.min = 1;
    qtyInput.max = item.stock;
    qtyInput.value = quantity;
    qtyInput.classList.add("cart-qty");
    attachQuantityHandler(qtyInput, item, price);

    const removeBtn = gen("button");
    removeBtn.classList.add("remove-btn");
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => {removeItem(item.id);});

    const info = gen("div");
    info.classList.add("cart-item-info");
    const contentList = [nameLink, price, qtyLabel, qtyInput, removeBtn];
    contentList.forEach(element => info.appendChild(element));
    return info;
  }

  /**
   * Removes an item from the cart by ID, updates localStorage,
   * re-renders the cart, and recalculates subtotal.
   * @param {number} id - ID of the item to remove.
   */
  async function removeItem(id) {
    let cart = getCart();
    cart = cart.filter(item => Number(item.id) !== Number(id));
    saveCart(cart);
    if (cart.length === 0) {
      showEmptyCartUI();
    } else {
      await renderCart(cart);
      updateSubtotal();
    }
  }

  /**
   * Handles adding cart setting and validation logic for an item card's
   * quantity input box.
   * @param {*} qtyInput - The quantity input box.
   * @param {*} item - The item data.
   * @param {*} priceElem - Price element to update.
   */
  function attachQuantityHandler(qtyInput, item, priceElem) {
    qtyInput.addEventListener("input", () => {
      validateQuantity(qtyInput, item.stock);
      const newQty = Number(qtyInput.value);
      updateItemQuantity(item.id, newQty);
      priceElem.textContent = "$" + ((item.price * newQty) / 100).toFixed(2);
      updateSubtotal();
    });
  }

  /**
   * Validates a quantity input box to ensure user cannot exceed stock or go below 1.
   * @param {HTMLInputElement} input - The qty input element.
   * @param {number} maxStock - Maximum available stock.
   */
  function validateQuantity(input, maxStock) {
    let val = input.value.trim();
    let num = Number(val);

    if (isNaN(num) || !Number.isInteger(num) || num < 1) {
      input.value = 1;
    } else if (num > maxStock) {
      input.value = maxStock;
    } else {
      input.value = num;
    }
  }

  /**
   * Updates the quantity of an item inside the cart in localStorage.
   * @param {number} id - ID of the item to update.
   * @param {number} newQty - New quantity value.
   */
  function updateItemQuantity(id, newQty) {
    const cart = getCart();
    const item = cart.find(i => i.id == id);
    if (item) item.quantity = newQty;
    saveCart(cart);
  }

  /**
   * Recalculates the subtotal by pulling fresh product prices from the database.
   */
  async function updateSubtotal() {
    const cart = getCart();
    let total = 0;
    for (const { id, quantity } of cart) {
      const itemData = await getItemInfo(id);
      if (itemData) {
        total += (itemData.price * quantity) / 100;
      }
    }
    qs("span").textContent = `$${total.toFixed(2)}`;
  }

  /**
   * Retrieves the cart from localStorage.
   * @returns {Array<Object>} The cart array if found, empty array otherwise.
   */
  function getCart() {
    return JSON.parse(localStorage.getItem("cart") || "[]");
  }

  /**
   * Saves an updated cart array back into localStorage.
   * @param {Array<Object>} cart - The updated cart array.
   */
  function saveCart(cart) {
    localStorage.setItem("cart", JSON.stringify(cart));
  }

  /**
   * Checks whether the user is currently authenticated.
   * @returns {string|null} The stored authentication token if present, null otherwise.
   */
  function isAuth() {
    return localStorage.getItem("auth");
  }

  /**
   * Redirects the browser to a different page.
   * @param {string} url - URL to navigate to.
   */
  function navToPage(url) {
    window.location.href = url;
  }

  /**
   * Checks fetch response status, throws Error if not OK.
   * @param {Response} res - The fetch response object.
   * @throws {Error} when response status is not OK.
   * @returns {Response} when the response is OK.
   */
  async function statusCheck(res) {
    if (!res.ok) {
      const msg = await res.text();
      throw new Error(msg);
    }
    return res;
  }

  /**
   * Gets an HTML element by its ID.
   * @param {string} id - The ID of the element to retrieve.
   * @returns {HTMLElement} The DOM element corresponding to the given ID.
   */
  function id(id) {
    return document.getElementById(id);
  }

  /**
   * Gets an HTML element by its tag name.
   * @param {string} name - The name of the tag of the element to retrieve.
   * @returns {HTMLElement} The DOM element corresponding to the given tag name.
   */
  function qs(name) {
    return document.querySelector(name);
  }

  /**
   * Creates and returns a new HTML element with the specified tag name.
   * @param {string} tag - type of element to create.
   * @returns {HTMLElement} newly created element.
   */
  function gen(tag) {
    return document.createElement(tag);
  }
})();
