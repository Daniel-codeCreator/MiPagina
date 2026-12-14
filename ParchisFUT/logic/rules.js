document.addEventListener("DOMContentLoaded", () => {
  const rulesModal = document.getElementById("rulesModal");
  const openButtons = [...document.querySelectorAll("[data-open-rules]")];
  const closeButton = document.getElementById("closeRules");
  const acceptButton = document.getElementById("acceptRules");
  if (!rulesModal || !openButtons.length || !closeButton || !acceptButton) return;

  let previousFocus = null;

  function markRulesSeen() {
    try {
      sessionStorage.setItem("parchis_fut_reglas_v1", "seen");
    } catch {
      // El reglamento sigue disponible si el almacenamiento esta bloqueado.
    }
  }

  function showRules(trigger) {
    if (rulesModal.open) return;
    previousFocus = trigger || document.activeElement;
    rulesModal.showModal();
    markRulesSeen();
    window.setTimeout(() => closeButton.focus(), 0);
  }

  function hideRules() {
    if (rulesModal.open) rulesModal.close();
  }

  openButtons.forEach((button) => {
    button.addEventListener("click", () => showRules(button));
  });
  closeButton.addEventListener("click", hideRules);
  acceptButton.addEventListener("click", hideRules);

  rulesModal.addEventListener("click", (event) => {
    if (event.target === rulesModal) hideRules();
  });
  rulesModal.addEventListener("cancel", (event) => {
    event.preventDefault();
    hideRules();
  });
  rulesModal.addEventListener("close", () => {
    if (previousFocus instanceof HTMLElement) previousFocus.focus();
    previousFocus = null;
  });

  let rulesSeen = false;
  try {
    rulesSeen = sessionStorage.getItem("parchis_fut_reglas_v1") === "seen";
  } catch {
    rulesSeen = false;
  }
  if (!rulesSeen) window.setTimeout(() => showRules(openButtons[0]), 250);
});
