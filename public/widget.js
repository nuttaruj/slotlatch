(function () {
  var script = document.currentScript;
  if (!script) return;
  var tenant = script.getAttribute("data-tenant") || "demo";
  var theme = script.getAttribute("data-theme") || "dark";
  var srcUrl;
  try {
    srcUrl = new URL(script.src);
  } catch {
    srcUrl = new URL(window.location.origin);
  }
  var iframe = document.createElement("iframe");
  iframe.src =
    srcUrl.origin +
    "/widget?tenant=" +
    encodeURIComponent(tenant) +
    "&theme=" +
    encodeURIComponent(theme);
  iframe.title = "SlotLatch Booking Widget";
  iframe.style.width = "100%";
  iframe.style.maxWidth = "480px";
  iframe.style.height = "460px";
  iframe.style.border = "0";
  iframe.style.borderRadius = "16px";
  iframe.style.display = "block";
  iframe.loading = "lazy";
  if (script.parentNode) {
    script.parentNode.insertBefore(iframe, script.nextSibling);
  }
})();
