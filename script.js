function getSessionLogin() {
  try {
    return localStorage.getItem("session") || sessionStorage.getItem("session");
  } catch (e) {
    return null;
  }
}

const headerLoginBtn = document.getElementById("loginBtn");
const sessionLogin = getSessionLogin();

if (headerLoginBtn && sessionLogin) {
  headerLoginBtn.href = "account.html";
  headerLoginBtn.querySelector(".login__text").textContent = sessionLogin;
}

const SUPPORT_URL = "https://t.me/Calibrasupport_bot";

document.querySelectorAll("[data-support]").forEach(function (link) {
  if (SUPPORT_URL) {
    link.href = SUPPORT_URL;
  } else {
    link.addEventListener("click", function (event) {
      event.preventDefault();
    });
  }
});

const heroCard = document.querySelector(".hero__card");

if (heroCard) {
  function updateHeroScroll() {
    const progress = Math.min(window.scrollY / heroCard.offsetHeight, 1);
    heroCard.style.setProperty("--hs", progress.toFixed(3));
  }
  window.addEventListener("scroll", updateHeroScroll, { passive: true });
  updateHeroScroll();

  {
    let targetX = 0, targetY = 0, spotX = 0, spotY = 0, frame = null;

    function moveSpot() {
      spotX += (targetX - spotX) * 0.15;
      spotY += (targetY - spotY) * 0.15;
      heroCard.style.setProperty("--hx", spotX + "px");
      heroCard.style.setProperty("--hy", spotY + "px");

      if (Math.abs(targetX - spotX) > 0.5 || Math.abs(targetY - spotY) > 0.5) {
        frame = requestAnimationFrame(moveSpot);
      } else {
        frame = null;
      }
    }

    heroCard.addEventListener("pointerenter", function (event) {
      const box = heroCard.getBoundingClientRect();
      spotX = targetX = event.clientX - box.left;
      spotY = targetY = event.clientY - box.top;
      moveSpot();
    });

    heroCard.addEventListener("pointermove", function (event) {
      const box = heroCard.getBoundingClientRect();
      targetX = event.clientX - box.left;
      targetY = event.clientY - box.top;
      if (!frame) frame = requestAnimationFrame(moveSpot);
    });
  }
}

const burger = document.getElementById("burger");
const nav = document.getElementById("nav");

burger.addEventListener("click", function () {
  const isOpen = nav.classList.toggle("is-open");
  burger.setAttribute("aria-expanded", isOpen);
});

function closeMenu() {
  nav.classList.remove("is-open");
  burger.setAttribute("aria-expanded", "false");
}

document.addEventListener("click", function (event) {
  if (!event.target.closest("#nav, #burger")) closeMenu();
});
document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") closeMenu();
});

const root = document.documentElement;
const themeLight = document.getElementById("themeLight");
const themeDark = document.getElementById("themeDark");
const systemTheme = window.matchMedia("(prefers-color-scheme: light)");

function applyTheme(theme) {
  root.classList.toggle("light", theme === "light");
  themeLight.classList.toggle("is-active", theme === "light");
  themeDark.classList.toggle("is-active", theme === "dark");
}

function chooseTheme(theme) {
  applyTheme(theme);
  try { localStorage.setItem("theme", theme); } catch (e) {}
}

themeLight.addEventListener("click", function () { chooseTheme("light"); });
themeDark.addEventListener("click", function () { chooseTheme("dark"); });

applyTheme(root.classList.contains("light") ? "light" : "dark");

systemTheme.addEventListener("change", function (e) {
  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch (err) {}
  if (!saved) {
    applyTheme(e.matches ? "light" : "dark");
  }
});

const revealObserver = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (entry.isIntersecting) {
      entry.target.classList.add("is-visible");
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });

document.querySelectorAll(".reveal").forEach(function (el) {
  revealObserver.observe(el);
});
