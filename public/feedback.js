/**
 * feedback.js
 * ------------------------------
 * Author: Brian Yu
 * Date: 2025-12-07
 * CSE 154 AC
 *
 * Handles product feedback submission for Card Collectibles.
 * Provides user authentication, validation of order ownership,
 * a star rating UI, and submission of product feedback.
 */

"use strict";

(function () {
  const PROFILE_API = "/profile/info";
  const PRODUCT_API = "/products/";
  const FB_SUBMIT_API = "/feedback/submit/";
  const FB_CHECK_API = "/feedback/check";
  const TRANSACTION_VERIFY_API = "/transactions/verify";
  const HOME_PAGE = "index.html";
  const LOGIN_PAGE = "login.html";
  const PROFILE_PAGE = "profile.html";

  let selectedRating = 0;
  let itemId = null;
  let orderId = null;
  let userId = null;

  window.addEventListener("load", init);

  /**
   * Initialises the feedback page by checking auth, reading URL params,
   * fetching user ID, and verifying access (ownership + feedback not yet
   * submitted) before rendering UI and attaching event handlers.
   */
  async function init() {
    if (!isAuth()) {
      showBlockMsg("You must be signed in to leave feedback.", false);
    } else {
      const params = new URLSearchParams(window.location.search);
      itemId = params.get("product");
      orderId = params.get("order");
      if (!itemId || !orderId) {
        showBlockMsg("Invalid feedback link.", true);
      } else {
        userId = await fetchUserId();
        if (!userId) {
          showBlockMsg("Unable to authenticate user.", true);
        } else {
          const valid = await verifyFeedbackAccess(itemId, orderId, userId);
          if (!valid.allowed) {
            showBlockMsg(valid.reason, true);
          } else {
            await loadItemName();
            initStarRating();
            qs("h1").addEventListener("click", () => navToPage(HOME_PAGE));
            id("submit-btn").addEventListener("click", submitFeedback);
          }
        }
      }
    }
  }

  /**
   * Verifies whether the user is allowed to leave feedback.
   * Checks that feedback has not already been submitted for this
   * transaction and that the user actually purchased the item.
   * @param {string} productId - The product ID.
   * @param {string} orderId - The transaction/order ID.
   * @param {string} userId - The ID of the user submitting feedback.
   * @returns {Promise<{allowed: boolean, reason?: string}>}
   */
  async function verifyFeedbackAccess(productId, orderId, userId) {
    try {
      const body = new FormData();
      body.append("product_id", productId);
      body.append("transaction_id", orderId);
      body.append("user_id", userId);
      const checkRes = await fetch(FB_CHECK_API, {method: "POST", body: body});
      await statusCheck(checkRes);
      const checkData = await checkRes.json();
      if (checkData.exists) {
        return {allowed: false, reason: "You have already left feedback for this purchase."};
      }
      const verifyRes = await fetch(TRANSACTION_VERIFY_API, {method: "POST", body: body});
      await statusCheck(verifyRes);
      const verifyData = await verifyRes.json();
      if (verifyData.verified) {
        return {allowed: true};
      }
      return {allowed: false, reason: "You cannot leave feedback on this purchase."};
    } catch (err) {
      return {allowed: false, reason: "Unable to verify your order. Try again later."};
    }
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
   * Loads the product name into the feedback container.
   */
  async function loadItemName() {
    try {
      const res = await fetch(PRODUCT_API + itemId);
      await statusCheck(res);
      const data = await res.json();
      id("item-name").textContent = `Leaving Feedback for: ${data.name}`;
    } catch (err) {
      id("item-name").textContent = "Could not load item name.";
    }
  }

  /**
   * Initialises star rating click handlers.
   */
  function initStarRating() {
    qsa(".star").forEach(star => {
      star.addEventListener("click", () => {
        selectedRating = Number(star.dataset.value);
        updateStars();
      });
    });
  }

  /**
   * Updates star UI appearance based on current selection.
   */
  function updateStars() {
    qsa(".star").forEach(star => {
      const val = Number(star.dataset.value);
      star.classList.toggle("selected", val <= selectedRating);
    });
  }

  /**
   * Submits the user's rating and comment to the server.
   * Validates input before sending.
   */
  async function submitFeedback() {
    id("error-msg").textContent = "";
    if (selectedRating === 0) {
      id("error-msg").textContent = "Please select a star rating.";
    } else {
      id("submit-btn").disabled = true;
      let comment = qs("#feedback-form textarea").value.trim();
      if (!comment) {
        comment = "User did not leave a comment.";
      }
      try {
        const body = new FormData();
        body.append("rating", selectedRating);
        body.append("comment", comment);
        body.append("user_id", userId);
        body.append("transaction_id", orderId);
        const res = await fetch(FB_SUBMIT_API + itemId, {method: "POST", body: body});
        await statusCheck(res);
        showBlockMsg("Your feedback has been submitted!", true);
      } catch (err) {
        id("error-msg").textContent = "Error submitting feedback";
        id("submit-btn").disabled = false;
      }
    }
  }

  /**
   * Displays a blocking message and shows either a "return home" or "sign in" button.
   * @param {string} msg - The message to display.
   * @param {boolean} showHomeBtn - Whether to show home button or sign-in button.
   */
  function showBlockMsg(msg, showHomeBtn) {
    id("feedback-form").classList.add("hidden");

    const box = id("block-card");
    box.classList.remove("hidden");

    id("block-msg").textContent = msg;

    const button = id("return-btn");
    if (showHomeBtn) {
      button.addEventListener("click", () => navToPage(HOME_PAGE));
    } else {
      button.textContent = "Sign in";
      button.addEventListener("click", () => navToPage(LOGIN_PAGE));
    }
  }

  /**
   * Helper for checking fetch response status.
   * Throws an error for non-OK responses.
   * @param {Response} res - Fetch response object.
   * @returns {Promise<Response>} The response if OK.
   * @throws {Error} If response status is not OK.
   */
  async function statusCheck(res) {
    if (!res.ok) {
      throw new Error(await res.text());
    }
    return res;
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
   * Gets all HTML elements with the given tag name.
   * @param {string} name - The name of the tag of the elements to retrieve.
   * @returns {NodeList} List of DOM elements corresponding to the given tag name.
   */
  function qsa(name) {
    return document.querySelectorAll(name);
  }
})();
