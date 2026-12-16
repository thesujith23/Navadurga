/* Navadurga Electricals — website chat assistant (talks to /api/chat) */
(function () {
  "use strict";
  if (document.getElementById("nd-chat")) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var TEL = "tel:+917338591198";
  var WA = "https://wa.me/917349034720";
  var PHONE = "+91 73385 91198";
  var FALLBACK = "Sorry, I cannot reply right now. Please call " + PHONE + " or WhatsApp +91 73490 34720.";
  var WELCOME = "Hi! I am the Navadurga assistant. Ask me about our services, the areas we work in, careers, or how to get a quote.";
  var CHIPS = ["Get a quote", "What services do you do?", "Where do you work?"];
  var MAX_CHARS = 800;

  var root = document.createElement("div");
  root.className = "ndchat";
  root.id = "nd-chat";
  root.innerHTML =
    '<button class="ndchat__fab" type="button" aria-label="Open chat assistant" aria-expanded="false" aria-controls="nd-chat-panel">' +
      '<svg class="ndchat__fab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3 21l1.9-5.7A8.5 8.5 0 1 1 21 11.5Z"/><path d="M12.5 7.5 9.6 12h2.8l-.9 4 3.5-5h-2.8l.3-3.5Z" fill="currentColor" stroke="none"/></svg>' +
    "</button>" +
    '<div class="ndchat__panel" id="nd-chat-panel" role="dialog" aria-label="Chat with Navadurga Electricals" hidden>' +
      '<div class="ndchat__head">' +
        '<span class="ndchat__mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/></svg></span>' +
        '<div class="ndchat__who"><b>Navadurga Assistant</b><span><i aria-hidden="true"></i>Website helper · quick replies</span></div>' +
        '<button class="ndchat__close" type="button" aria-label="Close chat"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
      "</div>" +
      '<div class="ndchat__log" role="log" aria-live="polite" aria-relevant="additions text"></div>' +
      '<div class="ndchat__chips" role="group" aria-label="Quick questions"></div>' +
      '<form class="ndchat__form" novalidate>' +
        '<input class="ndchat__input" type="text" maxlength="' + MAX_CHARS + '" placeholder="Ask about services, areas, quotes…" autocomplete="off" autocapitalize="sentences" aria-label="Your question">' +
        '<button class="ndchat__send" type="submit" aria-label="Send question"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></button>' +
      "</form>" +
      '<p class="ndchat__note">For a firm price, call <a href="' + TEL + '">' + PHONE + "</a>.</p>" +
    "</div>";
  document.body.appendChild(root);

  var fab = root.querySelector(".ndchat__fab");
  var panel = root.querySelector(".ndchat__panel");
  var log = root.querySelector(".ndchat__log");
  var chips = root.querySelector(".ndchat__chips");
  var form = root.querySelector(".ndchat__form");
  var input = root.querySelector(".ndchat__input");
  var sendBtn = root.querySelector(".ndchat__send");
  var closeBtn = root.querySelector(".ndchat__close");
  var history = [];
  var open = false;
  var busy = false;
  var closeTimer = 0;

  function scrollDown() {
    log.scrollTop = log.scrollHeight;
  }

  function bubble(who, text) {
    var el = document.createElement("div");
    el.className = "ndchat__msg ndchat__msg--" + who;
    var p = document.createElement("p");
    p.textContent = text;
    el.appendChild(p);
    log.appendChild(el);
    scrollDown();
    return el;
  }

  function fallback() {
    var el = document.createElement("div");
    el.className = "ndchat__msg ndchat__msg--bot ndchat__msg--help";
    var p = document.createElement("p");
    p.textContent = FALLBACK;
    var row = document.createElement("p");
    row.className = "ndchat__links";
    var a1 = document.createElement("a");
    a1.href = TEL; a1.textContent = "Call " + PHONE;
    var a2 = document.createElement("a");
    a2.href = WA; a2.target = "_blank"; a2.rel = "noopener"; a2.textContent = "WhatsApp";
    row.appendChild(a1); row.appendChild(a2);
    el.appendChild(p); el.appendChild(row);
    log.appendChild(el);
    scrollDown();
  }

  function typing(on) {
    var old = log.querySelector(".ndchat__typing");
    if (old) old.remove();
    if (!on) return;
    var el = document.createElement("div");
    el.className = "ndchat__msg ndchat__msg--bot ndchat__typing";
    el.setAttribute("aria-label", "Assistant is typing");
    el.innerHTML = "<i></i><i></i><i></i>";
    log.appendChild(el);
    scrollDown();
  }

  function setBusy(v) {
    busy = v;
    sendBtn.disabled = v;
    input.disabled = v;
    root.classList.toggle("is-busy", v);
  }

  function openChat() {
    if (open) return;
    open = true;
    clearTimeout(closeTimer);
    panel.hidden = false;
    root.classList.add("is-open");
    fab.setAttribute("aria-expanded", "true");
    requestAnimationFrame(function () { root.classList.add("is-shown"); });
    scrollDown();
    if (window.matchMedia("(min-width: 761px)").matches || reduce) input.focus();
  }

  function closeChat() {
    if (!open) return;
    open = false;
    root.classList.remove("is-shown");
    root.classList.remove("is-open");
    fab.setAttribute("aria-expanded", "false");
    closeTimer = setTimeout(function () { if (!open) panel.hidden = true; }, reduce ? 0 : 280);
    fab.focus();
  }

  function ask(text) {
    text = String(text || "").replace(/\s+/g, " ").trim();
    if (!text || busy) return;
    if (text.length > MAX_CHARS) text = text.slice(0, MAX_CHARS);
    chips.hidden = true;
    bubble("user", text);
    history.push({ role: "user", content: text });
    if (history.length > 30) history = history.slice(-30);
    input.value = "";
    setBusy(true);
    typing(true);
    fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: history })
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) { return { ok: res.ok, data: data }; });
      })
      .then(function (r) {
        typing(false);
        if (r.ok && r.data && r.data.reply) {
          bubble("bot", r.data.reply);
          history.push({ role: "assistant", content: r.data.reply });
          if (history.length > 30) history = history.slice(-30);
        } else if (r.data && r.data.error) {
          bubble("bot", r.data.error);
        } else {
          fallback();
        }
      })
      .catch(function () {
        typing(false);
        fallback();
      })
      .then(function () {
        setBusy(false);
        if (open) input.focus();
      });
  }

  CHIPS.forEach(function (q) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = q;
    b.addEventListener("click", function () { ask(q); });
    chips.appendChild(b);
  });

  fab.addEventListener("click", function () { open ? closeChat() : openChat(); });
  closeBtn.addEventListener("click", closeChat);
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    ask(input.value);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && open) closeChat();
  });

  bubble("bot", WELCOME);
})();
