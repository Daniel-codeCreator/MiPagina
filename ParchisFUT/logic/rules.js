// ==========================================
// MODAL DE REGLAS - PARCHISFUT
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    const rulesModal = document.getElementById("rulesModal");
    const openRules = document.getElementById("openRules");
    const closeRules = document.getElementById("closeRules");
    const acceptRules = document.getElementById("acceptRules");

    function showRules() {

        if (!rulesModal.open) {
            rulesModal.showModal();
        }

    }

    function hideRules() {

        if (rulesModal.open) {
            rulesModal.close();
        }

    }

    openRules.addEventListener("click", showRules);

    closeRules.addEventListener("click", hideRules);

    acceptRules.addEventListener("click", hideRules);

    // Cerrar al presionar fuera del modal

    rulesModal.addEventListener("click", (event) => {

        if (event.target === rulesModal) {
            hideRules();
        }

    });

});