(function () {
    try {
        var pref = localStorage.getItem("iftar-vakti:theme") || "dark";
        var resolved = pref;
        if (pref === "system") {
            var isLight = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
            resolved = isLight ? "light" : "dark";
        }
        document.documentElement.dataset.theme = resolved === "light" ? "light" : "dark";
    } catch (_) {
        document.documentElement.dataset.theme = "dark";
    }
})();
