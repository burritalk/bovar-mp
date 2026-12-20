import { submitAuth } from "../api/authClient.js";

export function mountAuthModal(container, { onSuccess }) {
  let mode = "login";
  let turnstileToken = "";

  container.innerHTML = `
    <div class="auth-backdrop">
      <div class="auth-card">
        <div class="auth-tabs">
          <button type="button" id="authTabLogin" class="active">Вход</button>
          <button type="button" id="authTabRegister">Регистрация</button>
        </div>
        <form id="authForm" class="auth-form">
          <label>Юзернейм <input name="username" required minlength="3" maxlength="20" /></label>
          <label>Пароль <input name="password" type="password" required minlength="6" /></label>
          <div class="cf-turnstile" data-sitekey="0x4AAAAAAG4k6wsetN324yQy" data-callback="onTurnstileSuccess"></div>
          <div class="auth-error" id="authError"></div>
          <button type="submit" class="primary" id="authSubmitBtn">Войти</button>
        </form>
      </div>
    </div>
  `;

  window.onTurnstileSuccess = (token) => { turnstileToken = token; };

  const form = container.querySelector("#authForm");
  const errEl = container.querySelector("#authError");
  const tabLogin = container.querySelector("#authTabLogin");
  const tabRegister = container.querySelector("#authTabRegister");
  const submitBtn = container.querySelector("#authSubmitBtn");

  function setMode(next) {
    mode = next;
    tabLogin.classList.toggle("active", mode === "login");
    tabRegister.classList.toggle("active", mode === "register");
    submitBtn.textContent = mode === "login" ? "Войти" : "Зарегистрироваться";
    errEl.textContent = "";
  }

  tabLogin.onclick = () => setMode("login");
  tabRegister.onclick = () => setMode("register");

  form.onsubmit = async (e) => {
    e.preventDefault();
    errEl.textContent = "";
    submitBtn.disabled = true;
    const fd = new FormData(form);
    try {
      const user = await submitAuth(mode, {
        username: String(fd.get("username") || ""),
        password: String(fd.get("password") || ""),
        turnstileToken,
      });
      if (window.turnstile) window.turnstile.reset();
      turnstileToken = "";
      onSuccess(user);
    } catch (err) {
      errEl.textContent = err.message;
    } finally {
      submitBtn.disabled = false;
    }
  };

  return {
    open(defaultMode = "login") { setMode(defaultMode); container.style.display = "block"; },
    close() { container.style.display = "none"; },
  };
}
