/**
 * item.js
 * ------------------------------
 * Author: Brian Yu
 * Date: 2025-12-06
 * CSE 154 AC
 *
 * Handles the item details page for Card Collectibles.
 * It loads and renders an item's full details (name, image, price,
 * description, category, and stock) as well as customer feedback
 * and average ratings. It also includes logic to handle adding to
 * cart with localStorage for authenticated users.
 */

"use strict";

(function () {
  const IMAGE_PATH = "img/";
  const ITEM_API = "/products/";
  const FEEDBACK_API = "/feedback/products/";
  const HOME_PAGE = "index.html";
  const CART_PAGE = "cart.html";
  const PROFILE_PAGE = "profile.html";
  const LOGIN_PAGE = "login.html";

  const MAX_STARS = 5;

  let stock = 0;
  let itemId;

  window.addEventListener("load", init);

  /**
   * Initialises the item details page by getting item ID,
   * loading and rendering the UI, and configuring user functionality.
   */
  function init() {
    const params = new URLSearchParams(window.location.search);
    itemId = params.get("id");
    const auth = isAuth();
    loadHeader(auth);
    if (!itemId) {
      showErrorView();
    } else {
      loadItem(auth);
      if (auth) {
        const addCartBtn = id("add-cart-btn");
        if (existsInCart()) {
          addCartBtn.textContent = "See in Cart";
          addCartBtn.addEventListener("click", () => navToPage(CART_PAGE));
        } else {
          attachAddCartBtn();
        }
      }
    }
  }

  /**
   * Sets up the page header and assigns appropriate button options
   * depending on whether the user is logged in.
   * @param {boolean} auth - Whether the user is authenticated.
   */
  function loadHeader(auth) {
    qs("header h1").addEventListener("click", () => navToPage(HOME_PAGE));
    if (auth) {
      id("cart-btn").classList.remove("hidden");
      id("cart-btn").addEventListener("click", () => navToPage(CART_PAGE));
      id("profile-btn").addEventListener("click", () => navToPage(PROFILE_PAGE));
    } else {
      id("cart-btn").classList.add("hidden");
      id("profile-btn").textContent = "Sign in";
      id("profile-btn").addEventListener("click", () => navToPage(LOGIN_PAGE));
    }
  }

  /**
   * Loads full item details from the backend and updates the DOM.
   * Also initialises stock handling and "Buy Now" functionality.
   * Users that aren't logged in are unable to interact with
   * purchase features/options.
   * @param {boolean} auth - Whether the user is authenticated.
   */
  async function loadItem(auth) {
    clearMsg();
    try {
      const res = await fetch(ITEM_API + itemId);
      await statusCheck(res);
      const data = await res.json();
      buildItemInfo(data);
      buildStockInfo(data, auth);
      if (auth && data.stock > 0) {
        id("buy-now-btn").addEventListener("click", () => buyNow(itemId));
      }
      await loadFeedback(itemId);
    } catch (err) {
      showErrorView();
    }
  }

  /**
   * Updates static item information including title, description, and image.
   * @param {Object} data - Item data.
   */
  function buildItemInfo(data) {
    id("item-name").textContent = data.name;
    qs("title").textContent = `${data.name} | Card Collectibles`;
    id("item-price").textContent = `$${(data.price / 100).toFixed(2)}`;
    id("item-category").textContent = `Category: ${getCategory(data.category)}`;
    id("item-description").textContent = data.description;
    id("item-image").src = IMAGE_PATH + data.image;
    id("item-image").alt = data.name;
  }

  /**
   * Handles in/out of stock UI, and showing/hiding inputs.
   * @param {Object} data - The item data.
   * @param {boolean} auth - Whether user is authenticated.
   */
  function buildStockInfo(data, auth) {
    const stockEl = id("item-stock");
    const quantity = id("quantity");
    const addBtn = id("add-cart-btn");
    const buyBtn = id("buy-now-btn");
    const qtyLabel = qs("label");
    if (data.stock <= 0) {
      stockEl.textContent = "OUT OF STOCK";
      stockEl.classList.add("error-text");
      qtyLabel.classList.add("hidden");
      quantity.classList.add("hidden");
      addBtn.classList.add("hidden");
      buyBtn.classList.add("hidden");
    } else {
      stock = data.stock;
      stockEl.textContent = `In Stock: ${data.stock}`;
      if (!auth) {
        qtyLabel.classList.add("hidden");
        quantity.classList.add("hidden");
        addBtn.classList.add("hidden");
        buyBtn.classList.add("hidden");
      } else {
        quantity.max = stock;
        qtyLabel.classList.remove("hidden");
        quantity.classList.remove("hidden");
        addBtn.classList.remove("hidden");
        buyBtn.classList.remove("hidden");
      }
    }
  }

  /**
   * Loads feedback data for the given product ID and renders
   * both the summary and the list of individual reviews.
   * @param {string} productId - ID of the product to load feedback for.
   */
  async function loadFeedback(productId) {
    try {
      const res = await fetch(FEEDBACK_API + productId);
      await statusCheck(res);
      const data = await res.json();
      const list = id("feedback-list");
      list.innerHTML = "";
      if (data.feedback.length === 0) {
        const text = gen("p");
        text.textContent = "No feedback yet.";
        list.appendChild(text);
      } else {
        const avg = Number(data.average);
        const summary = id("feedback-summary");
        summary.innerHTML = "";
        summary.appendChild(buildAvgRating(avg, data.feedback.length));
        data.feedback.forEach(feedback => list.appendChild(buildFeedbackCard(feedback)));
      }
    } catch (err) {
      summary.textContent = "Error loading feedback.";
    }
  }

  /**
   * Creates the DOM structure for the average rating display.
   * @param {number} avgStars - Average rating; range 0–5.
   * @param {number} count - Number of reviews.
   * @returns {HTMLElement} DOM element containing rating UI.
   */
  function buildAvgRating(avgStars, count) {
    const container = gen("section");
    const title = gen("h3");
    title.textContent = "Average Rating";
    const numStars = Math.round(avgStars);
    const stars = buildStars(numStars);
    const info = gen("p");
    info.textContent = `${avgStars.toFixed(1)} out of 5 (${count} review${count !== 1 ? "s" : ""})`;
    container.append(title);
    container.append(stars);
    container.append(info);
    return container;
  }

  /**
   * Builds a single feedback card element.
   * @param {Object} feedback - The feedback object. This should include
   * username, date, rating, and comment fields.
   * @returns {HTMLElement} DOM feedback card element.
   */
  function buildFeedbackCard(feedback) {
    const user = gen("p");
    user.classList.add("bold");
    user.textContent = feedback.username;

    const date = gen("p");
    date.classList.add("feedback-date");
    date.textContent = new Date(feedback.date).toLocaleDateString();

    const stars = buildStars(feedback.rating);

    const comment = gen("p");
    comment.classList.add("feedback-comment");
    comment.textContent = feedback.comment;

    const header = gen("div");
    header.classList.add("feedback-card-header");
    header.append(user);
    header.append(date);

    const card = gen("div");
    card.classList.add("feedback-card");
    card.append(header);
    card.append(stars);
    card.append(comment);
    return card;
  }

  /**
   * Builds stars rating from number of stars provided.
   * @param {number} numStars - The number of stars for rating.
   * @returns {HTMLElement} Stars rating DOM element.
   */
  function buildStars(numStars) {
    const stars = gen("div");
    for (let i = 0; i < MAX_STARS; i++) {
      const star = gen("span");
      star.textContent = "★";
      star.classList.add("star-display");
      if (i < numStars) {
        star.classList.add("filled");
      }
      stars.appendChild(star);
    }
    return stars;
  }

  /**
   * Shows "404: item not found" error view.
   */
  function showErrorView() {
    id("item-view").classList.add("hidden");
    id("not-found-view").classList.remove("hidden");
  }

  /**
   * Checks whether the current item is already in the user's cart.
   * @returns {Object|undefined} The cart entry if found.
   */
  function existsInCart() {
    const cart = JSON.parse(localStorage.getItem("cart")) || [];
    return cart.find(item => item.id === itemId);
  }

  /**
   * Attempts to add the item to the user's cart.
   * Performs quantity validation and updates cart in localStorage.
   * @param {string} itemId - ID of the item being added.
   */
  function addToCart(itemId) {
    clearMsg();
    const quantity = parseInt(id("quantity").value);
    const cart = JSON.parse(localStorage.getItem("cart")) || [];
    if (quantity <= 0) {
      showErrorMsg("Quantity must be at least 1.");
      attachAddCartBtn();
    } else {
      const exists = cart.find(item => item.id === itemId);
      if (exists) {
        showErrorMsg("Item already in cart.");
        attachAddCartBtn();
      } else {
        if (quantity > stock) {
          showErrorMsg(`Only ${stock} in stock.`);
          attachAddCartBtn();
        } else {
          cart.push({id: itemId, quantity: quantity});
          localStorage.setItem("cart", JSON.stringify(cart));
          const button = id("add-cart-btn");
          button.textContent = "See in Cart";
          button.addEventListener("click", () => navToPage("cart.html"));
          showSuccessMsg("Added to cart!");
          setTimeout(() => {
            clearMsg();
          }, 2000);
        }
      }
    }
  }

  /**
   * Attaches one-time use event listener to "Add to Cart" button.
   */
  function attachAddCartBtn() {
    const addCartBtn = id("add-cart-btn");
    addCartBtn.addEventListener("click", () => addToCart(itemId), {once: true});
  }

  /**
   * Purchases the item directly by storing a temporary buy-now list
   * in localStorage and navigating to checkout.
   * @param {string} itemId - ID of the item to buy immediately.
   */
  function buyNow(itemId) {
    clearMsg();
    const quantity = parseInt(id("quantity").value);
    if (quantity <= 0) {
      showErrorMsg("Quantity must be at least 1.");
    } else if (quantity > stock) {
      showErrorMsg(`Only ${stock} in stock.`);
    } else {
      localStorage.setItem("buy_now", JSON.stringify([{ id: itemId, quantity: quantity }]));
      navToPage("checkout.html");
    }
  }

  /**
   * Displays an error message.
   * @param {string} message - Message text.
   */
  function showErrorMsg(message) {
    const msg = id("message");
    msg.textContent = message;
    msg.classList.remove("success-text");
    msg.classList.add("error-text");
    msg.classList.remove("hidden");
  }

  /**
   * Displays a success message.
   * @param {string} message - Message text.
   */
  function showSuccessMsg(message) {
    const msg = id("message");
    msg.textContent = message;
    msg.classList.add("success-text");
    msg.classList.remove("error-text");
    msg.classList.remove("hidden");
  }

  /**
   * Clears the error or success message.
   */
  function clearMsg() {
    const message = id("message");
    message.textContent = "";
    message.classList.add("hidden");
  }

  /**
   * Converts category keys to user-friendly text.
   * @param {string} cat - Internal category string.
   * @returns {string} Display category name.
   */
  function getCategory(cat) {
    switch (cat) {
      case "pokemon": return "Pokémon";
      case "pokemon-jp": return "Pokémon Japan";
      case "lorcana": return "Disney Lorcana";
      case "mtg": return "Magic: The Gathering";
      case "ygo": return "Yu-Gi-Oh!";
    }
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
