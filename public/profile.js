/**
 * profile.js
 * ------------------------------
 * Author: Brian Yu
 * Date: 2025-12-08
 * CSE 154 AC
 *
 * Handles the user profile page for Card Collectibles.
 * Fetches and displays user information (username, email, ID) and
 * the user's order history. Enables navigation to cart, item pages,
 * and feedback submission. Handles logout and auth redirects.
 */

"use strict";

(function() {
  const PROFILE_API = "/profile/info";
  const ORDERS_API = "/profile/orders";
  const FB_CHECK_API = "/feedback/check";
  const IMAGE_PATH = "img/";
  const ITEM_PAGE = "item.html?id=";
  const LOGIN_PAGE = "login.html";
  const HOME_PAGE = "index.html";
  const CART_PAGE = "cart.html";
  const FEEDBACK_PAGE = "feedback.html?product=";
  const FEEDBACK_PAGE_ORDERID = "&order=";

  const TAX = 0.1;
  const ID_LENGTH = 8;

  let userId;

  window.addEventListener("load", init);

  /**
   * Initialises the profile page: checks authentication,
   * sets up navigation and logout handlers, and fetches user info.
   */
  async function init() {
    if (!isAuth()) {
      navToPage(LOGIN_PAGE);
    }
    qs("header h1").addEventListener("click", () => navToPage(HOME_PAGE));
    qs("header button").addEventListener("click", () => navToPage(CART_PAGE));
    id("logout-btn").addEventListener("click", handleLogout);
    await fetchUserInfo();
    await fetchOrderHistory();
  }

  /**
   * Fetches the current user's information from the backend
   * and updates the profile section in the DOM.
   */
  async function fetchUserInfo() {
    try {
      const username = localStorage.getItem("auth");
      const body = new FormData();
      body.append("username", username);
      const res = await fetch(PROFILE_API, {method: "POST", body: body});
      await statusCheck(res);
      const data = await res.json();
      userId = data.id;
      id("username").textContent = username;
      id("user-id").textContent = data.id.toString().padStart(ID_LENGTH, "0");
      id("email").textContent = data.email;
    } catch (err) {
      id("username").textContent = "Error";
      id("email").textContent = "Error";
    }
  }

  /**
   * Fetches the order history of the user and renders it on the page.
   * In case of empty order list or error, shows appropriate text on page.
   */
  async function fetchOrderHistory() {
    const orderList = id("order-list");
    orderList.innerHTML = "";
    try {
      const orders = await getOrders();
      if (orders.length === 0) {
        const noOrdersText = gen("p");
        noOrdersText.textContent = "No Order History.";
        orderList.appendChild(noOrdersText);
      } else {
        for (const order of orders) {
          const orderCard = await buildOrderCard(order);
          orderList.appendChild(orderCard);
        }
      }
    } catch (err) {
      const errText = gen("p");
      errText.textContent = "Error loading orders. Try again later.";
      orderList.appendChild(errText);
    }
  }

  /**
   * Sends a request to get orders for the user.
   * @returns {Promise<Array>} List of user's order history.
   */
  async function getOrders() {
    const body = new FormData();
    body.append("userId", userId);
    body.append("pass", localStorage.getItem("pw"));
    const res = await fetch(ORDERS_API, {method: "POST", body: body});
    await statusCheck(res);
    return res.json();
  }

  /**
   * Builds an order card for the DOM.
   * @param {Object} order - Order data.
   * @returns {Promise<HTMLElement>} The order card element.
   */
  async function buildOrderCard(order) {
    const card = gen("div");
    card.classList.add("order-card");

    const header = buildOrderHeader(order);
    const items = await buildOrderItems(order.items, order.id);

    card.appendChild(header);
    card.appendChild(items);
    return card;
  }

  /**
   * Builds the header section of an order card.
   * @param {Object} order - Order data.
   * @returns {HTMLElement} Header element.
   */
  function buildOrderHeader(order) {
    const idPara = gen("p");
    const idBold = gen("strong");
    idBold.textContent = "Order ID: ";
    idPara.textContent = order.id.toString().padStart(ID_LENGTH, "0");
    idPara.prepend(idBold);

    const datePara = gen("p");
    const dateBold = gen("strong");
    dateBold.textContent = "Date: ";
    datePara.textContent = new Date(order.date).toLocaleString();
    datePara.prepend(dateBold);

    const totalPara = gen("p");
    const totalBold = gen("strong");
    totalBold.textContent = "Order Total: ";
    totalPara.textContent = `$${(order.total / 100).toFixed(2)}`;
    totalPara.prepend(totalBold);

    const header = gen("div");
    header.classList.add("order-header");
    header.appendChild(idPara);
    header.appendChild(datePara);
    header.appendChild(totalPara);
    return header;
  }

  /**
   * Builds the container holding all items for a single order.
   * @param {Array} items - List of order items.
   * @param {number} orderId - Order ID.
   * @returns {Promise<HTMLElement>} Container with item cards.
   */
  async function buildOrderItems(items, orderId) {
    const container = gen("div");
    container.classList.add("list-view");

    for (const item of items) {
      const itemCard = await buildOrderItemCard(item, orderId);
      container.appendChild(itemCard);
    }
    return container;
  }

  /**
   * Builds a single order item card, including image, info, price, and feedback.
   * @param {Object} item - Item data.
   * @param {number} orderId - Order ID.
   * @returns {Promise<HTMLElement>} Item card element.
   */
  async function buildOrderItemCard(item, orderId) {
    const img = gen("img");
    img.src = IMAGE_PATH + item.image;
    img.classList.add("order-item-img");

    const nameLink = gen("a");
    nameLink.href = ITEM_PAGE + item.itemId;
    nameLink.textContent = item.name;
    nameLink.classList.add("order-item-name");

    const meta = await buildItemMeta(item, orderId);

    const info = gen("div");
    info.classList.add("order-item-info");
    info.appendChild(nameLink);
    info.appendChild(meta);

    const card = gen("div");
    card.classList.add("order-item-card");
    card.appendChild(img);
    card.appendChild(info);
    return card;
  }

  /**
   * Builds the meta section for an order item (quantity, price, feedback button/label).
   * Checks whether user has already left feedback on an item. If they have not, display
   * a button to navigate to feedback page, plain text stating if otherwise.
   * @param {Object} item - Item data.
   * @param {number} orderId - Order ID.
   * @returns {Promise<HTMLElement>} Meta container element.
   */
  async function buildItemMeta(item, orderId) {
    const qtyLabel = gen("strong");
    qtyLabel.textContent = "Quantity: ";
    const qtyText = gen("p");
    qtyText.textContent = item.quantity;
    qtyText.prepend(qtyLabel);
    const priceText = gen("p");
    const itemSubtotal = (item.price * item.quantity) * (1 + TAX) / 100;
    priceText.textContent = `$${itemSubtotal.toFixed(2)}`;

    const hasFeedback = await checkFeedbackExists(item.itemId, orderId);
    let feedbackEl;
    if (hasFeedback) {
      feedbackEl = gen("p");
      feedbackEl.textContent = "Feedback left";
    } else {
      feedbackEl = gen("button");
      feedbackEl.textContent = "Leave Feedback";
      const navLink = FEEDBACK_PAGE + item.itemId + FEEDBACK_PAGE_ORDERID + orderId;
      feedbackEl.addEventListener("click", () => navToPage(navLink));
    }

    const meta = gen("div");
    const metaText = gen("div");
    metaText.appendChild(qtyText);
    metaText.appendChild(priceText);
    meta.appendChild(metaText);
    meta.appendChild(feedbackEl);
    meta.classList.add("order-meta");
    return meta;
  }

  /**
   * Checks if feedback has already been left for a specific item in an order.
   * @param {number} itemId - Item/Product ID.
   * @param {number} orderId - Order ID.
   * @returns {Promise<boolean>} True if feedback exists, false otherwise.
   */
  async function checkFeedbackExists(itemId, orderId) {
    try {
      const body = new FormData();
      body.append("product_id", itemId);
      body.append("transaction_id", orderId);
      body.append("user_id", userId);
      const res = await fetch(FB_CHECK_API, {method: "POST", body: body});
      await statusCheck(res);
      const data = await res.json();
      return data.exists;
    } catch (err) {
      return false;
    }
  }

  /**
   * Logs the user out by clearing auth and cart data, then redirects to login page.
   */
  function handleLogout() {
    localStorage.removeItem("auth");
    localStorage.removeItem("cart");
    navToPage(LOGIN_PAGE);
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
