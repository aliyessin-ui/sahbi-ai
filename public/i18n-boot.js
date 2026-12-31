"use strict";
/* Language-pack bootstrap: runs during parsing, before i18n.js core.
   Loads ONLY the active language pack (saved choice, else Arabic for
   ar-* browsers; English needs no pack) so first paint is already in
   the right language — no flash, and ~half the old dictionary bytes
   for Arabic/Darija, none for English. */
(function () {
  var lang = "en";
  try {
    var saved = localStorage.getItem("sahbi-ui-lang");
    if (saved === "ar" || saved === "dz" || saved === "en") lang = saved;
    else if ((navigator.language || "").toLowerCase().indexOf("ar") === 0) lang = "ar";
  } catch (e) {}
  if (lang !== "en") {
    document.write('<script src="/i18n-' + lang + '.js?v=i18n2"><\/script>');
  }
})();
