(() => {
  const modal = document.getElementById("budgetInfoModal");
  const openBtn = document.getElementById("openBudgetInfo");
  const closeBtn = document.getElementById("closeBudgetInfo");
  const closeBtn2 = document.getElementById("closeBudgetInfo2");

  if (!modal || !openBtn) return;

  const openModal = () => {
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };

  const closeModal = () => {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };

  openBtn.addEventListener("click", openModal);

  closeBtn?.addEventListener("click", closeModal);
  closeBtn2?.addEventListener("click", closeModal);

  // Закриття по кліку на фон
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  // Закриття по ESC
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("is-open")) {
      closeModal();
    }
  });
})();

(() => {
  const authNav = document.getElementById("authNav");
  const authModal = document.getElementById("authModal");
  const openLogin = document.getElementById("openLogin");
  const openRegister = document.getElementById("openRegister");
  const closeAuthModal = document.getElementById("closeAuthModal");
  const loginTab = document.getElementById("loginTab");
  const registerTab = document.getElementById("registerTab");
  const authTitle = document.getElementById("authTitle");
  const authMessage = document.getElementById("authMessage");
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");

  if (!authNav || !authModal || !loginForm || !registerForm) return;

  const setMessage = (text, type = "") => {
    authMessage.textContent = text;
    authMessage.className = `auth-message ${type}`.trim();
  };

  const setMode = (mode) => {
    const isLogin = mode === "login";
    loginTab.classList.toggle("is-active", isLogin);
    registerTab.classList.toggle("is-active", !isLogin);
    loginForm.classList.toggle("is-active", isLogin);
    registerForm.classList.toggle("is-active", !isLogin);
    authTitle.textContent = isLogin ? "Вхід" : "Реєстрація";
    setMessage("");
  };

  const openAuth = (mode) => {
    setMode(mode);
    authModal.classList.add("is-open");
    authModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };

  const closeAuth = () => {
    authModal.classList.remove("is-open");
    authModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };

  const requestJson = async (url, options) => {
    const response = await fetch(url, {
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Помилка запиту");
    }

    return data;
  };

  const saveSession = (data) => {
    localStorage.setItem("accessToken", data.accessToken);
    localStorage.setItem("refreshToken", data.refreshToken);
    localStorage.setItem("user", JSON.stringify(data.user));
    renderAuthNav();
  };

  const renderAuthNav = () => {
    const user = JSON.parse(localStorage.getItem("user") || "null");

    if (!user) {
      authNav.innerHTML = `
        <button class="auth-link" id="openLogin" type="button">Вхід</button>
        <button class="auth-link auth-link-primary" id="openRegister" type="button">Реєстрація</button>
      `;
      authNav.querySelector("#openLogin").addEventListener("click", () => openAuth("login"));
      authNav.querySelector("#openRegister").addEventListener("click", () => openAuth("register"));
      return;
    }

    authNav.innerHTML = `
      <span class="auth-user">
        ${user.name}
        <button class="auth-link" id="logoutBtn" type="button">Вийти</button>
      </span>
    `;

    authNav.querySelector("#logoutBtn").addEventListener("click", async () => {
      const token = localStorage.getItem("accessToken");

      if (token) {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => {});
      }

      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("user");
      renderAuthNav();
    });
  };

  openLogin?.addEventListener("click", () => openAuth("login"));
  openRegister?.addEventListener("click", () => openAuth("register"));
  closeAuthModal?.addEventListener("click", closeAuth);
  loginTab?.addEventListener("click", () => setMode("login"));
  registerTab?.addEventListener("click", () => setMode("register"));

  authModal.addEventListener("click", (event) => {
    if (event.target === authModal) closeAuth();
  });

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    setMessage("Виконується вхід...");

    const formData = new FormData(loginForm);

    try {
      const data = await requestJson("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password")
        })
      });

      saveSession(data);
      setMessage("Вхід виконано успішно", "is-success");
      closeAuth();
    } catch (error) {
      setMessage(error.message, "is-error");
    }
  });

  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    setMessage("Створюємо акаунт...");

    const formData = new FormData(registerForm);

    try {
      await requestJson("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: formData.get("name"),
          email: formData.get("email"),
          password: formData.get("password"),
          confirmPassword: formData.get("confirmPassword")
        })
      });

      setMode("login");
      loginForm.elements.email.value = formData.get("email");
      setMessage("Реєстрація успішна. Тепер увійдіть.", "is-success");
      registerForm.reset();
    } catch (error) {
      setMessage(error.message, "is-error");
    }
  });

  renderAuthNav();
})();
