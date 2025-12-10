/**
 * checkout.js
 * ------------------------------
 * Author: Brian Yu
 * Date: 2025-12-06
 * CSE 154 AC
 *
 * Handles the checkout process for Card Collectibles.
 * Loads items from the cart or "buy now" option, calculates totals,
 * validates shipping and payment info, and submits the purchase.
 * Displays a confirmation message after a successful transaction.
 */

"use strict";

(function() {
  const ITEM_API = "/products/";
  const PROFILE_API = "/profile/info";
  const PURCHASE_API = "/purchase";
  const IMAGE_PATH = "img/";
  const HOME_PAGE = "index.html";
  const PROFILE_PAGE = "profile.html";
  const CART_PAGE = "cart.html";

  const REQUIRED_FIELDS = ["name", "address", "city", "zip", "card-number", "exp", "cvv"];
  const CARD_NUMBER_LENGTH = 16;
  const MMYY_LENGTH = 5;
  const CVV_LENGTH = 3;
  const US_ZIP_LENGTH = 5;
  const TAX = 0.1;
  const ID_LENGTH = 8;
  const MONTHS_PER_YEAR = 12;

  // Boolean value to check whether user is checking out from cart or from direct buy-now.
  let fromCart = true;
  let cart;

  window.addEventListener("load", init);

  /**
   * Initialises the checkout page by loading items and attaching event handlers.
   */
  function init() {
    loadCheckoutItems();
    qs("h1").addEventListener("click", () => navToPage(HOME_PAGE));
    qs("header button").addEventListener("click", () => navToPage(PROFILE_PAGE));
    id("confirm-btn").addEventListener("click", handlePayment);
  }

  /**
   * Loads items into the checkout page, calculates totals, and renders each item.
   */
  async function loadCheckoutItems() {
    cart = getCart();
    if (cart.length === 0) {
      navToPage(HOME_PAGE);
    }
    let total = 0;
    const container = id("order-items");
    container.innerHTML = "";
    for (const {id, quantity} of cart) {
      const itemData = await getItemInfo(id);
      if (itemData) {
        const itemTotal = itemData.price * quantity / 100;
        total += itemTotal;
        const card = buildItemCard(itemData, itemTotal, quantity);
        container.appendChild(card);
      }
    }
    id("items-total").textContent = `$${total.toFixed(2)}`;
    const tax = total * TAX;
    total += tax;
    id("tax").textContent = `$${tax.toFixed(2)}`;
    qs("h4 span").textContent = `$${total.toFixed(2)}`;
  }

  /**
   * Builds and returns the full cart item card for the given item.
   * @param {Object} itemData - Data of the item.
   * @param {*} itemTotal - Total price of the item.
   * @param {*} quantity - Quantity of the item.
   * @returns {HTMLElement} DOM Element of item card.
   */
  function buildItemCard(itemData, itemTotal, quantity) {
    const itemImage = gen("img");
    itemImage.src = IMAGE_PATH + itemData.image;

    const itemName = gen("strong");
    itemName.textContent = itemData.name;

    const itemQty = gen("p");
    itemQty.textContent = `Quantity: ${quantity}`;

    const itemTotalEl = gen("p");
    itemTotalEl.textContent = "$" + itemTotal.toFixed(2);

    const cardInfo = gen("div");
    cardInfo.appendChild(itemName);
    cardInfo.appendChild(itemQty);
    cardInfo.appendChild(itemTotalEl);

    const card = gen("div");
    card.classList.add("checkout-item-card");
    card.append(itemImage);
    card.append(cardInfo);

    return card;
  }

  /**
   * Main event handler for payment confirmation. Returns user to cart page on failed payment.
   * @param {Event} event - The click event from the confirm button.
   */
  function handlePayment(event) {
    event.preventDefault();
    if (!formFilled()) {
      showError("Error: Missing fields.");
    } else {
      id("confirm-btn").disabled = true;
      toggleOverlay(true);
      setTimeout(async () => {
        const orderId = await submitPayment();
        toggleOverlay(false);
        if (orderId) {
          if (fromCart) {
            localStorage.removeItem("cart");
          }
          showConfirmation(orderId);
        } else {
          showError("Transaction failed. Returning to cart...");
          setTimeout(() => navToPage(CART_PAGE), 2000);
        }
      }, 2000);
    }
  }

  /**
   * Sends payment data to the backend and returns the order confirmation ID.
   * @returns {Promise<number|null>} On success, returns order confirmation ID, null otherwise.
   */
  async function submitPayment() {
    try {
      if (!validFormFormat()) {
        return null;
      }
      const body = new FormData();
      body.append("cart", JSON.stringify(cart));
      body.append("user_id", await fetchUserId());
      body.append("pass", localStorage.getItem("pw"));
      body.append("name", id("name").value);
      const address = `${id("address").value}, ${id("city").value}, ${id("zip").value}`;
      body.append("address", address);
      body.append("card_number", id("card-number").value);
      body.append("exp_date", id("exp").value);
      body.append("cvv", id("cvv").value);
      body.append("total", parseFloat(qs("h4 span").textContent.replace("$", "")) * 100);
      body.append("date", new Date().toISOString());

      const res = await fetch(PURCHASE_API, {method: "POST", body: body});
      await statusCheck(res);
      const data = await res.json();
      return data.orderId;
    } catch (err) {
      return null;
    }
  }

  /**
   * Toggles the loading overlay.
   * @param {boolean} show - true to show, false to hide.
   */
  function toggleOverlay(show) {
    const overlay = id("loading-overlay");
    overlay.classList.toggle("hidden", !show);
    overlay.classList.toggle("flex", show);
  }

  /**
   * Displays the order confirmation screen with the given order ID.
   * @param {number} orderId - Order ID to display.
   */
  function showConfirmation(orderId) {
    const confirmMsg = gen("h2");
    confirmMsg.textContent = "YOUR ORDER IS CONFIRMED!";

    const orderIdText = gen("strong");
    orderIdText.textContent = "Order ID: ";

    const orderIdFull = gen("p");
    orderIdFull.textContent = orderId.toString().padStart(ID_LENGTH, "0");
    orderIdFull.prepend(orderIdText);

    const returnBtn = gen("button");
    returnBtn.textContent = "Return Home";
    returnBtn.addEventListener("click", () => navToPage(HOME_PAGE));

    const container = id("checkout-container");
    container.classList.add("confirmation-box");
    container.innerHTML = "";
    container.appendChild(confirmMsg);
    container.appendChild(orderIdFull);
    container.appendChild(returnBtn);
  }

  /**
   * Fetches the user ID of the currently authenticated user.
   * @returns {Promise<number|null>} The user ID, or null if authentication failed.
   */
  async function fetchUserId() {
    try {
      const username = localStorage.getItem("auth");
      const body = new FormData();
      body.append("username", username);
      const res = await fetch(PROFILE_API, {method: "POST", body: body});
      await statusCheck(res);
      const data = await res.json();
      return data.id;
    } catch (err) {
      return null;
    }
  }

  /**
   * Checks if the payment details are valid.
   * @returns {boolean} True if payment info passes validation.
   */
  function validFormFormat() {
    return (
      validNumber(id("zip").value, US_ZIP_LENGTH) &&
      validNumber(id("card-number").value, CARD_NUMBER_LENGTH) &&
      validNumber(id("cvv").value, CVV_LENGTH) &&
      validMMYY(id("exp").value)
    );
  }

  /**
   * Validates that a value is a number of a given length.
   * @param {string|number} value - Value to check.
   * @param {number} digits - Required number of digits.
   * @returns {boolean} True if valid. False otherwise.
   */
  function validNumber(value, digits) {
    const str = String(value);
    if (str.length !== digits) {
      return false;
    }
    for (let i = 0; i < str.length; i++) {
      const char = str[i];
      if (char < '0' || char > '9') {
        return false;
      }
    }
    return true;
  }

  /**
   * Validates that a MM/YY expiration string is valid and not expired.
   * @param {string} value - Expiration date string in MM/YY format.
   * @returns {boolean} True if valid and not expired. False otherwise.
   */
  function validMMYY(value) {
    if (value.length !== MMYY_LENGTH || value[2] !== "/") {
      return false;
    }
    const mm = value.slice(0, 2);
    const yy = value.slice(3, MMYY_LENGTH);

    if (isNaN(mm) || isNaN(yy)) {
      return false;
    }
    const month = Number(mm);
    const year = Number(yy);

    if (month < 1 || month > MONTHS_PER_YEAR) {
      return false;
    }
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear() % 100;

    if (year < currentYear) {
      return false;
    }
    if (year === currentYear && month < currentMonth) {
      return false;
    }
    return true;
  }

  /**
   * Validates that all required fields are non-empty.
   * @returns {boolean} True if all required fields have values.
   */
  function formFilled() {
    return REQUIRED_FIELDS.every(entry => id(entry).value.trim() !== "");
  }

  /**
   * Fetches information about a product by its ID.
   * @param {number} id - Product ID.
   * @returns {Promise<Object|null>} Product data or null if fetch fails.
   */
  async function getItemInfo(id) {
    try {
      const res = await fetch(ITEM_API + id);
      await statusCheck(res);
      const data = await res.json();
      return data;
    } catch (err) {
      return null;
    }
  }

  /**
   * Retrieves items to purchase, either from "buy now" or the cart.
   * @returns {Array<Object>} Array of items if found, empty array otherwise.
   */
  function getCart() {
    const buyNow = JSON.parse(localStorage.getItem("buy_now"));
    if (buyNow) {
      fromCart = false;
      localStorage.removeItem("buy_now");
      return buyNow;
    }
    return JSON.parse(localStorage.getItem("cart") || "[]");
  }

  /**
   * Displays an error message to the user about the transaction.
   * @param {string} msg - Message to display.
   */
  function showError(msg) {
    id("error-msg").textContent = msg;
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
