/**
 * login.js
 * ------------------------------
 * Author: Brian Yu
 * Date: 2025-12-06
 * CSE 154 AC
 *
 * Handles the login functionality for Card Collectibles.
 * Validates user credentials against the backend, manages authentication
 * state in localStorage, and redirects users upon successful login.
 * Displays error messages for invalid login attempts or server errors.
 */

"use strict";

(function() {
  const LOGIN_API = "/auth/login";
  const HOME_PAGE = "index.html";

  window.addEventListener("load", init);

  /**
   * Initialises the login page by setting up event listeners
   * for the login form and header. Redirects to home page if
   * user is already authenticated.
   */
  function init() {
    if (isAuth()) {
      navToPage(HOME_PAGE);
    } else {
      id("auth-form").addEventListener("submit", handleLogin);
      qs("header h1").addEventListener("click", () => navToPage(HOME_PAGE));
    }
  }

  /**
   * Handles the login form submission.
   * Sends the email and password to the backend for authentication.
   * On success, saves username to localStorage and redirects to home.
   * On failure, displays error message.
   * @param {Event} event - The submit event from the login form.
   */
  async function handleLogin(event) {
    event.preventDefault();
    clearErrorMsg();
    try {
      const email = id("email").value.trim();
      const password = id("password").value.trim();
      const body = new FormData();
      body.append("email", email);
      body.append("password", password);
      const res = await fetch(LOGIN_API, {method: "POST", body: body});
      await statusCheck(res);
      const data = await res.json();
      if (data.success) {
        localStorage.setItem("auth", data.username);
        localStorage.setItem("pw", data.pass);
        navToPage(HOME_PAGE);
      } else {
        showErrorMsg("Invalid email or password.");
      }
    } catch (err) {
      showErrorMsg(err.message);
    }
  }

  /**
   * Displays an error message.
   * @param {string} message - Message text.
   */
  function showErrorMsg(message) {
    const msg = id("error-msg");
    msg.textContent = message;
    msg.classList.remove("hidden");
  }

  /**
   * Clears the error message.
   */
  function clearErrorMsg() {
    const errorMsg = id("error-msg");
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
