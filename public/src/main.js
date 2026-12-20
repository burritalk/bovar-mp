import { fetchCurrentUser, logoutUser } from "./api/authClient.js";
import { fetchCloudState, saveCloudRoster, saveCloudSlot } from "./api/slotsClient.js";
import { readCachedUser, writeCachedUser } from "./state/sessionStore.js";
import { mountAuthModal } from "./ui/authModal.js";

const THEME_KEY = "bovar_theme_v1";

const tabGameBtn = document.querySelector("#tabGameBtn");
const tabBuilderBtn = document.querySelector("#tabBuilderBtn");
const userBadge = document.querySelector("#userBadge");
const logoutBtn = document.querySelector("#logoutBtn");
const appRoot = document.querySelector("#appRoot");
const authModalRoot = document.querySelector("#authModalRoot");
const authBar = document.querySelector(".auth-bar");

let activeTab = "game";
let currentUser = readCachedUser();
let cloudState = { slots: [], roster: null };
let statusMessage = "";

const themeBtn = document.createElement("button");
themeBtn.type = "button";
themeBtn.id = "themeToggleBtn";
themeBtn.className = "ghost-btn";
authBar?.prepend(themeBtn);

function applyTheme(theme) {
  const next = theme === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {}
  themeBtn.textContent = next === "dark" ? "Светлая" : "Тёмная";
}

applyTheme((() => {
  try {
    return localStorage.getItem(THEME_KEY) || "dark";
  } catch {
    return "dark";
  }
})());

themeBtn.onclick = () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
};

const authModal = mountAuthModal(authModalRoot, {
  onSuccess(user) {
    currentUser = user;
    writeCachedUser(user);
    authModal.close();
    statusMessage = `Вход выполнен: ${user?.username || "игрок"}`;
    renderAuthBar();
    void syncCloud();
  },
});

function renderAuthBar() {
  if (currentUser) {
    userBadge.textContent = currentUser.username || "Игрок";
    userBadge.classList.remove("is-guest");
    logoutBtn.style.display = "inline-flex";
  } else {
    userBadge.textContent = "Гость";
    userBadge.classList.add("is-guest");
    logoutBtn.style.display = "none";
  }
}

function setActiveTab(tab) {
  activeTab = tab;
  tabGameBtn?.classList.toggle("active", tab === "game");
  tabBuilderBtn?.classList.toggle("active", tab === "builder");
  renderApp();
}

function renderApp() {
  if (!appRoot) return;

  if (activeTab === "game") {
    const entries = Array.isArray(cloudState.roster?.entries)
      ? cloudState.roster.entries
      : Array.isArray(cloudState.slots)
        ? cloudState.slots
        : [];

    appRoot.innerHTML = `
      <section class="panel">
        <div class="panel-head">
          <div>
            <h1>Рейтинг и состав</h1>
            <p class="muted">Состояние из облака и быстрая проверка сессии.</p>
          </div>
          <button type="button" id="refreshCloudBtn" class="secondary">Обновить</button>
        </div>
        ${statusMessage ? `<div class="notice">${escapeHtml(statusMessage)}</div>` : ""}
        ${
          entries.length
            ? `<div class="grid-list">${entries
                .map(
                  (item, idx) => `
                <article class="card">
                  <div class="card-title">#${idx + 1} ${escapeHtml(item.name || item.title || `Слот ${idx + 1}`)}</div>
                  <div class="muted">${escapeHtml(JSON.stringify(item.data ?? item))}</div>
                </article>`
                )
                .join("")}</div>`
            : `<div class="empty-state">Пока данных нет. Войди в аккаунт или перейди во вкладку «Сборка».</div>`
        }
      </section>
    `;

    appRoot.querySelector("#refreshCloudBtn")?.addEventListener("click", () => {
      void syncCloud();
    });
    return;
  }

  appRoot.innerHTML = `
    <section class="panel">
      <div class="panel-head">
        <div>
          <h1>Сборка</h1>
          <p class="muted">Сохранение слота и состава через API.</p>
        </div>
      </div>
      ${statusMessage ? `<div class="notice">${escapeHtml(statusMessage)}</div>` : ""}
      <form id="slotForm" class="stack-form">
        <label>
          Номер слота
          <input name="slotIndex" type="number" min="1" value="1" required />
        </label>
        <label>
          Название сборки
          <input name="name" type="text" placeholder="Основной сетап" required />
        </label>
        <div class="actions-row">
          <button type="submit" class="primary">Сохранить слот</button>
          <button type="button" id="saveRosterBtn" class="secondary">Сохранить состав</button>
        </div>
      </form>
    </section>
  `;

  const slotForm = appRoot.querySelector("#slotForm");
  slotForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(slotForm);
    try {
      const slot = await saveCloudSlot({
        slotIndex: Number(fd.get("slotIndex") || 1),
        name: String(fd.get("name") || "").trim(),
      });
      statusMessage = "Слот сохранён.";
      if (slot) {
        cloudState.slots = [
          ...(Array.isArray(cloudState.slots) ? cloudState.slots : []),
          slot,
        ];
      }
      renderApp();
    } catch (err) {
      statusMessage = `Ошибка: ${err.message}`;
      renderApp();
    }
  });

  appRoot.querySelector("#saveRosterBtn")?.addEventListener("click", async () => {
    try {
      const roster = await saveCloudRoster({ entries: cloudState.slots || [] });
      cloudState.roster = roster;
      statusMessage = "Состав сохранён.";
      renderApp();
    } catch (err) {
      statusMessage = `Ошибка: ${err.message}`;
      renderApp();
    }
  });
}

async function syncCloud() {
  if (!currentUser) {
    renderApp();
    return;
  }
  try {
    const data = await fetchCloudState();
    cloudState = {
      slots: Array.isArray(data?.slots) ? data.slots : [],
      roster: data?.roster ?? null,
    };
    statusMessage = "";
  } catch {
    statusMessage = "Не удалось загрузить данные облака (проверь API/сессию).";
  }
  renderApp();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

tabGameBtn?.addEventListener("click", () => setActiveTab("game"));
tabBuilderBtn?.addEventListener("click", () => setActiveTab("builder"));

userBadge?.addEventListener("click", () => {
  if (!currentUser) authModal.open("login");
});

logoutBtn?.addEventListener("click", async () => {
  await logoutUser();
  currentUser = null;
  writeCachedUser(null);
  cloudState = { slots: [], roster: null };
  statusMessage = "";
  renderAuthBar();
  renderApp();
});

renderAuthBar();
renderApp();

(async () => {
  const freshUser = await fetchCurrentUser();
  currentUser = freshUser;
  writeCachedUser(freshUser);
  renderAuthBar();
  await syncCloud();
})();
