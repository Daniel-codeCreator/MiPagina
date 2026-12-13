(() => {
  const head = document.querySelector(".site-head");

  if (head) {
    const updateHeader = () => {
      head.classList.toggle("is-stuck", window.scrollY > 18);
    };

    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
  }

  const filters = [...document.querySelectorAll("[data-filter]")];
  const cards = [...document.querySelectorAll(".game")];

  filters.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;

      filters.forEach((item) => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });

      cards.forEach((card) => {
        const tags = card.dataset.tags?.split(" ") ?? [];
        card.hidden = filter !== "all" && !tags.includes(filter);
      });
    });
  });

  const gameLinks = [...document.querySelectorAll("[data-game]")].map(
    (link) => link.href,
  );
  const randomButton = document.getElementById("randomBtn");

  randomButton?.addEventListener("click", () => {
    if (!gameLinks.length) return;
    const pick = gameLinks[Math.floor(Math.random() * gameLinks.length)];
    window.location.assign(pick);
  });

  const year = document.getElementById("year");
  if (year) {
    year.textContent = String(new Date().getFullYear());
  }

  const reducesMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const reveals = [...document.querySelectorAll(".reveal")];

  if (!reducesMotion && "IntersectionObserver" in window) {
    reveals.forEach((element) => element.classList.add("is-pending"));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 },
    );

    reveals.forEach((element) => observer.observe(element));
  }
})();
