/**
 * index.js
 * ------------------------------
 * Author: Brian Yu
 * Date: 2025-12-06
 * CSE 154 AC
 *
 * Handles the home page interactive functionality for Card Collectibles.
 * It provides product searching, sorting, and category filtering as well
 * as dynamic product display with grid/list toggle and average ratings
 * for each product.
 *
 * All images used in this project are courtesy of https://www.tcgplayer.com/.
 * Background image is mine :)
 */

"use strict";

(function() {
  const PRODUCTS_API = "/products/search?";
  const FEEDBACK_API = "/feedback/products/";
  const IMAGE_PATH = "img/";
  const ITEM_PAGE = "item.html?id=";
  const LOGIN_PAGE = "login.html";
  const PROFILE_PAGE = "profile.html";
  const CART_PAGE = "cart.html";

  const MAX_STARS = 5;

  let products;

  window.addEventListener("load", init);

  /**
   * Initialises the home page by setting up user navigation buttons
   * based on auth state, a layout toggle button, and fetching products.
   * Also sets up filtering and sorting controls.
   */
  function init() {
    const profileButton = id("profile-btn");
    if (isAuth()) {
      profileButton.textContent = "Profile";
      profileButton.addEventListener("click", () => navToPage(PROFILE_PAGE));
      id("cart-btn").addEventListener("click", () => navToPage(CART_PAGE));
    } else {
      profileButton.textContent = "Sign in";
      profileButton.addEventListener("click", () => navToPage(LOGIN_PAGE));
      id("cart-btn").classList.add("hidden");
    }
    id("layout-toggle").addEventListener("click", toggleLayout);
    fetchProducts();
    initFilters();
  }

  /**
   * Toggles between grid view and list view for the product display area.
   */
  function toggleLayout() {
    const list = id("item-list");
    const button = id("layout-toggle");

    if (list.classList.contains("grid-view")) {
      list.classList.remove("grid-view");
      list.classList.add("list-view");
      button.textContent = "Switch to Grid View";
    } else {
      list.classList.remove("list-view");
      list.classList.add("grid-view");
      button.textContent = "Switch to List View";
    }
  }

  /**
   * Attaches event listeners for search including sort selection change,
   * category filter change, and search input on Enter or button click.
   */
  function initFilters() {
    qs("input").addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        fetchProducts();
      }
    });
    id("search-btn").addEventListener("click", fetchProducts);
    id("sort-select").addEventListener("change", fetchProducts);
    id("filter-category").addEventListener("change", fetchProducts);
  }

  /**
   * Fetches products from the server using the constructed query.
   * Updates the count and renders product cards. On error, shows
   * message in UI.
   */
  async function fetchProducts() {
    try {
      const res = await fetch(buildQuery());
      await statusCheck(res);
      products = await res.json();
      updateCount(products.length);
      await displayProducts();
    } catch (err) {
      showError(err);
    }
  }

  /**
   * Renders all loaded products into the DOM.
   */
  async function displayProducts() {
    const itemList = id("item-list");
    itemList.innerHTML = "";
    itemList.classList.add("grid-view");
    if (!products || products.length === 0) {
      const noMatch = gen("p");
      noMatch.textContent = "No exact matches found.";
      itemList.appendChild(noMatch);
      return;
    }
    for (const product of products) {
      const card = await createProductCard(product);
      itemList.appendChild(card);
    }
  }

  /**
   * Creates a product card element with image, name, price, and rating.
   * @param {Object} product - Product object. Should include id, name, image, and price fields.
   * @returns {Promise<HTMLElement>} The product card element.
   */
  async function createProductCard(product) {
    const imageCard = gen("div");
    imageCard.classList.add("item-image-card");

    const image = gen("img");
    image.src = IMAGE_PATH + product.image;
    image.alt = product.name;
    imageCard.appendChild(image);

    const name = gen("div");
    name.classList.add("item-name");
    name.textContent = product.name;

    const price = gen("div");
    price.classList.add("item-price");
    price.textContent = `$${(product.price / 100).toFixed(2)}`;

    const card = gen("div");
    card.classList.add("item-card");
    card.appendChild(imageCard);
    card.appendChild(name);
    card.appendChild(price);

    const avgRating = await fetchAvgRating(product);
    if (avgRating) {
      const ratingEl = buildRating(avgRating);
      card.appendChild(ratingEl);
    }
    card.addEventListener("click", () => navToPage(ITEM_PAGE + product.id));
    return card;
  }

  /**
   * Fetches the average rating for a given product from the feedback API.
   * @param {Object} product - The product object. Should include an id field at minimum.
   * @returns {Promise<number|null>} Promise of average rating if feedback exists, null otherwise.
   */
  async function fetchAvgRating(product) {
    try {
      const res = await fetch(`${FEEDBACK_API}${product.id}`);
      await statusCheck(res);
      const data = await res.json();
      const feedbacks = data.feedback;
      if (feedbacks.length > 0) {
        let totalRating = 0;
        for (const feedback of feedbacks) {
          totalRating += feedback.rating;
        }
        const avgRating = totalRating / feedbacks.length;
        return avgRating;
      }
      return null;
    } catch (err) {
      return null;
    }
  }

  /**
   * Creates the star rating element for a given average rating.
   * @param {number} avgRating - Average rating of the product.
   * @returns {HTMLElement} The star rating DOM element.
   */
  function buildRating(avgRating) {
    const ratingDiv = gen("div");
    ratingDiv.id = "rating";
    const numStars = Math.round(avgRating);
    for (let i = 0; i < MAX_STARS; i++) {
      const star = gen("span");
      star.textContent = "★";
      star.classList.add("star");
      if (i < numStars) {
        star.classList.add("selected");
      }
      ratingDiv.appendChild(star);
    }
    const ratingNum = gen("span");
    ratingNum.textContent = ` (${avgRating.toFixed(1)})`;
    ratingNum.classList.add("rating");
    ratingDiv.appendChild(ratingNum);
    return ratingDiv;
  }

  /**
   * Displays an error message in the product list section when
   * products cannot be loaded.
   */
  function showError() {
    const section = id("item-list");
    section.innerHTML = "";
    const msg = gen("p");
    msg.textContent = "Uh oh! Unable to load products :(";
    section.classList.add("error");
    section.appendChild(msg);
  }

  /**
   * Updates the on-page count to show how many results were returned.
   * @param {number} amount - Number of results returned.
   */
  function updateCount(amount) {
    if (amount === 1) {
      id("results-count").textContent = "1 result";
    } else {
      id("results-count").textContent = `${amount} results`;
    }
  }

  /**
   * Builds the query string for product search based on UI inputs.
   * @returns {string} - The constructed URL for the search request.
   */
  function buildQuery() {
    const searchQuery = qs("input").value.trim();
    const sortBy = id("sort-select").value;
    const category = id("filter-category").value;
    let url = PRODUCTS_API;
    if (searchQuery) {
      url += `search=${searchQuery}&`;
    }
    if (sortBy) {
      url += `sort_by=${sortBy}&`;
    }
    if (category && category !== "all") {
      url += `category=${category}&`;
    }
    return url.slice(0, -1); // Remove trailing `&`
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
