/**
 * register.js
 * ------------------------------
 * Author: Brian Yu
 * Date: 2025-12-06
 * CSE 154 AC
 *
 * Handles user registration for Card Collectibles.
 * Validates form input, sends registration data to the backend,
 * and redirects the user to the login page on success.
 * Displays error/success messages when appropriate.
 */

"use strict";

(function () {
  const REGISTER_API = "/auth/register";
  const HOME_PAGE = "index.html";

  window.addEventListener("load", init);

  /**
   * Initialises the registration page by setting up event listeners
   * for the sign up form and header. Redirects to the home page if
   * user is already authenticated.
   */
  function init() {
    if (isAuth()) {
      navToPage(HOME_PAGE);
    } else {
      id("auth-form").addEventListener("submit", handleRegister);
      qs("header h1").addEventListener("click", () => navToPage(HOME_PAGE));
    }
  }

  /**
   * Handles registration form submission.
   * Validates fields, sends registration data to backend,
   * and displays success or error messages based on the response.
   * @param {Event} event - The submit event from the registration form.
   */
  async function handleRegister(event) {
    event.preventDefault();
    clearMsg();
    try {
      const username = id("username").value.trim();
      const email = id("email").value.trim();
      const password = id("password").value.trim();
      const body = new FormData();
      body.append("username", username);
      body.append("email", email);
      body.append("password", password);
      const res = await fetch(REGISTER_API, {method: "POST", body: body});
      await statusCheck(res);
      const data = await res.json();

      if (data.success) {
        showSuccess("Registration successful! Redirecting to login...");
        setTimeout(() => navToPage(HOME_PAGE), 1500);
      } else {
        showErrorMsg("Registration failed. Try again later.");
      }
    } catch (err) {
      showErrorMsg("An error occurred while registering.");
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
  function showSuccess(message) {
    const msg = id("message");
    msg.textContent = message;
    msg.classList.add("success-text");
    msg.classList.remove("error-text");
    msg.classList.remove("hidden");
  }

  /**
   * Clears the error message.
   */
  function clearMsg() {
    const errorMsg = id("message");
    errorMsg.textContent = "";
    errorMsg.classList.add("hidden");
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
})();
