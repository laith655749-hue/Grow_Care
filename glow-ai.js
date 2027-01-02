// Glow AI: ردود جاهزة + Gemini (لا تحذف هالسطر)
(function () {
  var WA = "963981655749";
  // عدّل الردود والكلمات المفتاحية من هون
  var RULES = [
    { k: ["مرحبا","هلا","اهلا","سلام","هاي","hi","hello"], a: "أهلاً فيك بـ Glow Care! اسألني عن الطلب، التوصيل، الأسعار أو العناية بالبشرة." },
    { k: ["توصيل","شحن","يوصل","محافظه"], a: "كلفة التوصيل ومدته بتختلف حسب المنطقة، وبنأكدها معك على واتساب قبل الطلب." },
    { k: ["كيف اطلب","طلب","اشتري","شراء","سله"], a: "ضيف المنتجات عالسلة، عبّي معلوماتك، وبعدين أكّد وابعت الطلب عبر واتساب." },
    { k: ["تتبع","وين طلبي","رمز"], a: "استعمل رمز التتبع تبع طلبك بقسم تتبع الطلبات، أو راسلنا على واتساب." },
    { k: ["سعر","اسعار","قديش","دولار"], a: "الأسعار بالدولار، وبتلاقيها جنب كل منتج." },
    { k: ["دهنيه","حبوب","حب الشباب"], a: "للبشرة الدهنية: غسول لطيف، مرطب خفيف بدون زيوت، وواقي شمس بالنهار. إذا الحبوب شديدة راجع طبيب جلدية." },
    { k: ["جافه","جفاف","ناشفه"], a: "للبشرة الجافة: غسول كريمي لطيف، مرطب غني (مثلاً فيه سيراميد)، وواقي شمس بالنهار." },
    { k: ["حساسه","تحسس","احمرار"], a: "للبشرة الحساسة: منتجات بدون عطور، وجرّب أي منتج على مساحة صغيرة أول. إذا التحسس مستمر راجع طبيب." }
  ];

  function norm(s) {
    return s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "")
      .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
  }
  function find(text) {
    var t = norm(text), best = null, score = 0;
    RULES.forEach(function (r) {
      var s = r.k.reduce(function (n, k) {
        k = norm(k);
        var hit = k === "hi" ? /\bhi\b/.test(t) : t.indexOf(k) > -1;
        return n + (hit ? k.length : 0);
      }, 0);
      if (s > score) { score = s; best = r; }
    });
    return best;
  }
  // هي الأسئلة بنجاوبها فوراً لأنها خاصة بالمتجر
  var STORE = ["توصيل", "كيف اطلب", "تتبع", "سعر"];

  // ---------- أرشيف المحادثات (محفوظ بجهاز الزبون) ----------
  var KEY = "glowcare_ai_chats";
  var chats = [], current = null, history = [];
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(chats)); } catch (e) {} }
  function titleOf(text) {
    return text.indexOf("عملت تحليل البشرة") === 0 ? "تحليل البشرة" : text.slice(0, 40);
  }
  try { chats = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) {}
  try {
    var old = JSON.parse(localStorage.getItem("glowcare_ai_chat"));
    if (old && old.length) {
      chats.unshift({ id: "old", title: titleOf(old[0].text), time: Date.now(), msgs: old });
      persist();
    }
    localStorage.removeItem("glowcare_ai_chat");
  } catch (e) {}
  function use(chat) {
    current = chat;
    history = chat ? chat.msgs.slice(-8) : [];
  }
  use(chats[0] || null);
  function keep(role, text) {
    if (!current) current = { id: String(Date.now()), title: titleOf(text), msgs: [] };
    current.msgs.push({ role: role, text: text });
    current.msgs = current.msgs.slice(-100);
    current.time = Date.now();
    chats = [current].concat(chats.filter(function (c) { return c !== current; })).slice(0, 20);
    persist();
  }

  // ---------- أزرار "أضف للسلة" للمنتجات المذكورة بالجواب ----------
  function plain(x) {
    return String(x || "").normalize("NFD").toLowerCase().replace(/[^a-z0-9\u0621-\u064a]/g, "");
  }
  function addButtons(text, after) {
    try {
      var t = plain(text);
      var found = allProducts.filter(function (p) {
        var n = plain(p.name);
        return n.length > 5 && Number(p.stock) > 0 && t.indexOf(n) > -1;
      }).slice(0, 8);
      if (!found.length) return;
      var wrap = document.createElement("div");
      wrap.className = "gaiChips gaiCart";
      found.forEach(function (p) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = "🛒 أضف " + p.name;
        b.onclick = function () { addToCart(String(p.id)); };
        wrap.appendChild(b);
      });
      after.parentNode.insertBefore(wrap, after.nextSibling);
      after.parentNode.scrollTop = after.parentNode.scrollHeight;
    } catch (e) {}
  }

  var fromAnalyzer = false;
  window.sendGlowAIMessage = async function () {
    var input = document.getElementById("glowAIInput");
    var box = document.getElementById("glowAIMessages");
    var button = document.getElementById("glowAISend");
    var q = input.value.trim();
    if (!q || button.disabled) return;

    function add(text, who) {
      var d = document.createElement("div");
      d.className = "glowAIMessage " + who;
      d.textContent = text;
      box.appendChild(d);
      box.scrollTop = box.scrollHeight;
      return d;
    }
    add(q, "glowAIUser");
    input.value = "";

    var rule = fromAnalyzer ? null : find(q);
    fromAnalyzer = false;
    if (rule && STORE.some(function (k) { return rule.k.indexOf(k) > -1; })) {
      add(rule.a, "glowAIBot");
      keep("user", q); keep("model", rule.a);
      return;
    }

    button.disabled = true;
    var msg = add("عم فكّر...", "glowAIBot");
    var stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 58000);
    var items = [];
    try {
    if (typeof allProducts !== "undefined") {
      items = allProducts.filter(function (p) { return Number(p.stock) > 0; }).map(function (p) {
        return { name: p.name, category: p.category, price: p.sale_price || p.price,
          description: String(p.description || "").slice(0, p.category === "باقات" ? 700 : 250),
          ingredients: String(p.ingredients || "").slice(0, 250) };
      });
    }
    } catch (e) {}
    try {
      var res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: q, history: history, products: items }),
        signal: stop.signal
      });
      if (!res.ok) {
        var data = await res.json().catch(function () { return {}; });
        throw new Error(res.status + " " + (data.error || ""));
      }
      var reader = res.body.getReader();
      var decoder = new TextDecoder();
      var answer = "";
      msg.style.whiteSpace = "pre-wrap";
      while (true) {
        var part = await reader.read();
        if (part.done) break;
        answer += decoder.decode(part.value, { stream: true });
        msg.textContent = answer;
        box.scrollTop = box.scrollHeight;
      }
      if (!answer) throw new Error("رد فاضي");
      history.push({ role: "user", text: q }, { role: "model", text: answer });
      history = history.slice(-8);
      keep("user", q); keep("model", answer);
      addButtons(answer, msg);
    } catch (e) {
      msg.textContent = String(e.message).indexOf("429") === 0
        ? "الخبيرة مشغولة هلق 🌸 جرّب بعد شوي، أو "
        : "تأخر الرد، جرّب تبعت سؤالك مرة تانية. أو ";
      var l = document.createElement("a");
      l.href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(q);
      l.target = "_blank"; l.rel = "noopener"; l.textContent = "اسألنا على واتساب";
      msg.appendChild(l);
      // لمعرفة سبب العطل افتح الموقع مع ?debug بآخر الرابط
      if (location.search.indexOf("debug") > -1) add("السبب: " + e.message, "glowAIBot");
    }
    clearTimeout(timer);
    button.disabled = false;
  };

  // ---------- الشكل الفخم ----------
  var st = document.createElement("style");
  st.textContent = [
    "#glowAIButton{right:16px!important;left:auto!important;background:linear-gradient(135deg,#3f352c,#6b5844)!important;color:#f6e7c8!important;border:1px solid #d9b978!important;border-radius:40px!important;letter-spacing:.4px;animation:gaiGlow 2.8s ease-in-out infinite}",
    "@keyframes gaiGlow{0%,100%{box-shadow:0 6px 18px rgba(63,53,44,.35),0 0 0 0 rgba(217,185,120,.55)}50%{box-shadow:0 8px 24px rgba(63,53,44,.45),0 0 0 9px rgba(217,185,120,0)}}",
    "#glowAIWindow{right:12px!important;left:auto!important;border:1px solid #d9b978!important;border-radius:24px!important;overflow:hidden!important;box-shadow:0 22px 60px rgba(40,30,20,.35)!important;animation:gaiOpen .45s cubic-bezier(.2,.9,.3,1.2)}",
    "@keyframes gaiOpen{from{opacity:0;transform:translateY(30px) scale(.92)}to{opacity:1;transform:none}}",
    "#glowAIHeader{background:linear-gradient(120deg,#2f271f,#5b4b3b 55%,#8a6f4e)!important;color:#f8ead0!important;border-bottom:2px solid #d9b978}",
    "#glowAIHeader strong{font-size:19px;letter-spacing:1px}",
    "#glowAIHeader strong::after{content:'خبيرة بشرتك الخاصة';display:block;font-size:11px;font-weight:400;opacity:.8;letter-spacing:0}",
    "#glowAIMessages{background:linear-gradient(180deg,#fbf6ee,#f4ebdf)!important}",
    ".glowAIMessage{animation:gaiMsg .3s ease;border-radius:18px!important}",
    "@keyframes gaiMsg{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}",
    ".glowAIBot{background:#fff!important;border:1px solid #eadcc3}",
    ".glowAIUser{background:linear-gradient(135deg,#8a6f4e,#b39268)!important;color:#fff!important}",
    "#glowAIInput{border-radius:30px!important;border-color:#d9b978!important;font-size:16px!important}",
    "#glowAISend{border-radius:30px!important;background:linear-gradient(135deg,#3f352c,#6b5844)!important;color:#f6e7c8!important}",
    ".gaiChips{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}",
    ".gaiChips button{background:#fffaf1;border:1px solid #d9b978;color:#5b4b3b;border-radius:30px;padding:8px 14px;font:inherit;font-size:13px;cursor:pointer}",
    "@media (prefers-reduced-motion:reduce){#glowAIButton,#glowAIWindow,.glowAIMessage{animation:none!important}}"
  ].join("");
  document.head.appendChild(st);

  // أزرار أسئلة سريعة تحت رسالة الترحيب
  var chips = document.createElement("div");
  chips.className = "gaiChips";
  ["بشرتي دهنية", "بشرتي جافة", "بشرتي حساسة", "اعملي روتين يومي"].forEach(function (label) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.onclick = function () {
      if (document.getElementById("glowAISend").disabled) return;
      document.getElementById("glowAIInput").value = label;
      window.sendGlowAIMessage();
    };
    chips.appendChild(b);
  });
  document.getElementById("glowAIMessages").appendChild(chips);

  // عرض المحادثة الحالية
  var box = document.getElementById("glowAIMessages");
  var welcome = box.querySelector(".glowAIMessage");
  var win = document.getElementById("glowAIWindow");
  var header = document.getElementById("glowAIHeader");
  function show(item) {
    var d = document.createElement("div");
    d.className = "glowAIMessage " + (item.role === "user" ? "glowAIUser" : "glowAIBot");
    d.style.whiteSpace = "pre-wrap";
    d.textContent = item.text;
    box.appendChild(d);
  }
  function render() {
    Array.prototype.slice.call(box.children).forEach(function (node) {
      if (node !== welcome && node !== chips) box.removeChild(node);
    });
    if (current) current.msgs.forEach(show);
    box.scrollTop = current ? box.scrollHeight : 0;
  }
  render();

  // ---------- قائمة التلت خطوط ----------
  function make(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    if (tag === "button") e.type = "button";
    return e;
  }
  var shade = make("div", "gaiShade");
  var menu = make("div", "gaiMenu");
  shade.appendChild(menu);
  win.appendChild(shade);
  function closeMenu() { shade.style.display = "none"; }
  function busy() {
    if (!document.getElementById("glowAISend").disabled) return false;
    alert("استنى شوي ليخلص الرد");
    return true;
  }
  function goTo(id) {
    closeMenu();
    toggleGlowAI();
    var target = document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: "smooth" });
  }
  function drawMenu() {
    menu.textContent = "";
    var top = make("div", "gaiMenuTop");
    top.appendChild(make("b", "", "القائمة"));
    var x = make("button", "gaiIcon", "✕");
    x.setAttribute("aria-label", "إغلاق القائمة");
    x.onclick = closeMenu;
    top.appendChild(x);
    menu.appendChild(top);

    var fresh = make("button", "gaiNew", "➕ محادثة جديدة");
    fresh.onclick = function () { if (busy()) return; use(null); render(); closeMenu(); };
    menu.appendChild(fresh);

    menu.appendChild(make("div", "gaiLabel", "المحادثات السابقة"));
    var rows = make("div", "gaiRows");
    if (!chats.length) rows.appendChild(make("div", "gaiEmpty", "ما في محادثات لسا"));
    chats.forEach(function (c) {
      var row = make("div", "gaiRow" + (c === current ? " gaiNow" : ""));
      var open = make("button", "gaiOpenChat");
      open.appendChild(make("span", "", c.title));
      var d = new Date(c.time);
      open.appendChild(make("small", "", d.getDate() + "/" + (d.getMonth() + 1) + "/" + d.getFullYear()));
      open.onclick = function () { if (busy()) return; use(c); render(); closeMenu(); };
      var bin = make("button", "gaiIcon", "🗑️");
      bin.setAttribute("aria-label", "حذف المحادثة");
      bin.onclick = function () {
        if (busy() || !confirm("بدك تحذف هالمحادثة؟")) return;
        chats = chats.filter(function (z) { return z !== c; });
        persist();
        if (c === current) { use(null); render(); }
        drawMenu();
      };
      row.appendChild(open);
      row.appendChild(bin);
      rows.appendChild(row);
    });
    menu.appendChild(rows);

    var links = make("div", "gaiLinks");
    var skin = make("button", "", "🔍 محلل البشرة");
    skin.onclick = function () { goTo("skinAnalyzer"); };
    links.appendChild(skin);
    var bundles = document.getElementById("bundles");
    if (bundles && bundles.style.display !== "none") {
      var pack = make("button", "", "🎁 باقات الروتين");
      pack.onclick = function () { goTo("bundles"); };
      links.appendChild(pack);
    }
    var wa = make("a", "", "💬 تواصل معنا على واتساب");
    wa.href = "https://wa.me/" + WA; wa.target = "_blank"; wa.rel = "noopener";
    links.appendChild(wa);
    if (chats.length) {
      var all = make("button", "gaiDanger", "حذف كل المحادثات");
      all.onclick = function () {
        if (busy() || !confirm("بدك تحذف كل المحادثات؟")) return;
        chats = []; persist(); use(null); render(); drawMenu();
      };
      links.appendChild(all);
    }
    menu.appendChild(links);
  }
  shade.onclick = function (e) { if (e.target === shade) closeMenu(); };

  var burger = make("button", "gaiBurger", "☰");
  burger.setAttribute("aria-label", "القائمة");
  burger.onclick = function () { drawMenu(); shade.style.display = "block"; };
  header.insertBefore(burger, header.firstChild);

  // ---------- حجم النافذة (بتتظبط كمان وقت يطلع الكيبورد) ----------
  function fit() {
    var vv = window.visualViewport;
    if (!vv || window.innerWidth >= 600 || win.style.display !== "block") return;
    win.style.setProperty("top", (vv.offsetTop + 8) + "px", "important");
    win.style.setProperty("height", (vv.height - 16) + "px", "important");
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", fit);
    window.visualViewport.addEventListener("scroll", fit);
  }
  var toggle = window.toggleGlowAI;
  window.toggleGlowAI = function () {
    toggle();
    closeMenu();
    fit();
    box.scrollTop = box.scrollHeight;
  };

  var big = document.createElement("style");
  big.textContent = [
    "#glowAIWindow{position:fixed!important;z-index:100000!important;top:auto!important;bottom:10px!important;width:min(460px,calc(100vw - 16px))!important;max-width:none!important;height:min(700px,calc(100vh - 20px));max-height:none!important;flex-direction:column}",
    "#glowAIWindow[style*='block']{display:flex!important}",
    "@media(max-width:599px){#glowAIWindow{left:8px!important;right:8px!important;width:auto!important;bottom:auto!important;top:8px!important;height:calc(100vh - 16px);height:calc(100dvh - 16px)}}",
    "#glowAIHeader{display:flex!important;align-items:center;gap:12px;flex:none}",
    "#glowAIHeader strong{flex:1;text-align:right}",
    "#glowAIMessages{flex:1!important;height:auto!important;max-height:none!important;min-height:0!important;overflow-y:auto!important;overscroll-behavior:contain;padding:16px!important}",
    ".glowAIMessage{font-size:15.5px!important;line-height:2!important;padding:12px 16px!important;max-width:92%!important}",
    "#glowAIInputArea{position:static!important;flex:none}",
    ".gaiChips button{font-size:14px!important}",
    ".gaiBurger{background:none;border:1px solid #d9b978;color:#f8ead0;border-radius:12px;width:40px;height:40px;font-size:20px;cursor:pointer}",
    ".gaiShade{display:none;position:absolute;inset:0;z-index:5;background:rgba(30,22,15,.5)}",
    ".gaiMenu{position:absolute;top:0;bottom:0;right:0;width:82%;max-width:330px;display:flex;flex-direction:column;gap:10px;padding:14px;background:#fffaf3;color:#3f352c;text-align:right;direction:rtl;border-left:1px solid #d9b978;animation:gaiSlide .25s ease}",
    "@keyframes gaiSlide{from{transform:translateX(100%)}to{transform:none}}",
    ".gaiMenu button,.gaiMenu a{font:inherit;font-size:14px;cursor:pointer;text-decoration:none}",
    ".gaiMenuTop{display:flex;justify-content:space-between;align-items:center;font-size:17px}",
    ".gaiIcon{background:none;border:0;color:#3f352c;padding:8px;font-size:16px!important}",
    ".gaiNew{border:1px solid #d9b978;border-radius:30px;padding:12px;font-weight:bold!important;background:linear-gradient(135deg,#3f352c,#6b5844);color:#f6e7c8}",
    ".gaiLabel{font-size:12px;color:#a18465;margin-top:4px}",
    ".gaiRows{flex:1;min-height:60px;overflow-y:auto;overscroll-behavior:contain}",
    ".gaiRow{display:flex;align-items:center;gap:4px;border:1px solid #eadcc3;border-radius:14px;background:#fff;margin-bottom:8px;padding:0 4px}",
    ".gaiRow.gaiNow{border-color:#a18465;background:#f5ebda}",
    ".gaiOpenChat{flex:1;min-width:0;background:none;border:0;color:#3f352c;text-align:right;padding:9px 8px}",
    ".gaiOpenChat span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".gaiOpenChat small{font-size:11px;color:#a18465}",
    ".gaiEmpty{font-size:13px;color:#a18465;text-align:center;padding:16px}",
    ".gaiLinks{display:flex;flex-direction:column;gap:7px;border-top:1px solid #eadcc3;padding-top:10px}",
    ".gaiLinks button,.gaiLinks a{display:block;text-align:right;padding:10px 12px;border:1px solid #eadcc3;border-radius:12px;background:#fff;color:#3f352c}",
    ".gaiLinks .gaiDanger{color:#a34b43;text-align:center}"
  ].join("\n");
  document.head.appendChild(big);

  // ---------- ربط محلل البشرة بالخبيرة ----------
  function picked(name) {
    return Array.prototype.map.call(
      document.querySelectorAll('input[name="' + name + '"]:checked'),
      function (i) { return i.parentNode.textContent.trim(); }
    ).join("، ");
  }
  var result = document.getElementById("skinResult");
  if (result) {
    var ask = document.createElement("button");
    ask.type = "button";
    ask.className = "gaiAsk";
    ask.textContent = "خلّي خبيرة Glow AI تعملك روتينك الخاص";
    ask.onclick = function () {
      if (document.getElementById("glowAISend").disabled) return;
      var lines = [["نوع بشرتي", "skinType"], ["المشكلات", "skinConcern"], ["بعد الغسل", "afterWash"],
        ["تفاعلها مع المنتجات الجديدة", "sensitivity"], ["المقشرات أو الريتينول", "activeUsage"],
        ["الشمس", "sunExposure"], ["هدفي", "skinGoal"]]
        .map(function (x) { var v = picked(x[1]); return v ? x[0] + ": " + v : ""; })
        .filter(Boolean);
      var win = document.getElementById("glowAIWindow");
      if (win.style.display !== "block") toggleGlowAI();
      document.getElementById("glowAIInput").value =
        "عملت تحليل البشرة وهي أجوبتي: " + lines.join(" • ") +
        ". اعمليلي روتين صباحي ومسائي مناسب من منتجات المتجر مع طريقة الاستخدام.";
      fromAnalyzer = true;
      window.sendGlowAIMessage();
      var mine = document.querySelectorAll("#glowAIMessages .glowAIUser");
      var last = mine[mine.length - 1];
      last.style.whiteSpace = "pre-wrap";
      var list = document.getElementById("glowAIMessages");
      list.scrollTop += last.getBoundingClientRect().top - list.getBoundingClientRect().top - 8;
    };
    result.insertBefore(ask, document.getElementById("skinRoutineContainer"));
    var css = document.createElement("style");
    css.textContent = ".gaiAsk{display:block;width:100%;margin:0 0 16px;padding:15px;font:inherit;font-weight:bold;font-size:14px;border-radius:30px;border:1px solid #d9b978;background:linear-gradient(135deg,#3f352c,#6b5844);color:#f6e7c8;cursor:pointer}";
    document.head.appendChild(css);
  }


  // ---------- قسم الباقات (أي منتج تصنيفه "باقات") ----------
  (function () {
    var products = document.getElementById("products");
    var grid = document.getElementById("productsGrid");
    var cats = document.getElementById("categories");
    if (!products || !grid) return;
    function isBundle(c) { return String(c || "").trim() === "باقات"; }
    function el(tag, cls, text) {
      var e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text) e.textContent = text;
      return e;
    }
    var section = el("section", "container section gaiBundles");
    section.id = "bundles";
    section.style.display = "none";
    var list = el("div", "gaiBundleList");
    section.appendChild(el("div", "gaiEyebrow", "GLOW CARE ROUTINES"));
    section.appendChild(el("h2", "", "باقات الروتين"));
    section.appendChild(el("p", "gaiSub", "روتين كامل بخطوات مرتبة، اختاري باقة بشرتك."));
    section.appendChild(list);
    products.parentNode.insertBefore(section, products);

    var links = [];
    var menu = document.querySelector('a[href="#products"]');
    if (menu) {
      var link = el("a", "gaiBundleLink", "الباقات");
      link.href = "#bundles";
      menu.parentNode.insertBefore(link, menu);
      links.push(link);
    }
    var hero = document.querySelector('a.primary-btn[href="#products"]');
    if (hero) {
      var big = el("a", "gaiBundleBtn", "باقات الروتين");
      big.href = "#bundles";
      hero.parentNode.insertBefore(big, hero.nextSibling);
      links.push(big);
    }

    var overlay = el("div", "gaiOverlay");
    var sheet = el("div", "gaiSheet");
    overlay.appendChild(sheet);
    document.body.appendChild(overlay);
    function close() { overlay.style.display = "none"; document.body.style.overflow = ""; }
    overlay.onclick = function (e) { if (e.target === overlay) close(); };

    function picture(p, cls) {
      var box = el("div", cls, "GC");
      if (p.image_url) {
        var img = el("img");
        img.src = p.image_url; img.alt = p.name; img.loading = "lazy";
        box.textContent = "";
        box.appendChild(img);
      }
      return box;
    }
    // تفاصيل الباقة
    function open(p) {
      sheet.textContent = "";
      var x = el("button", "gaiClose", "✕");
      x.type = "button"; x.setAttribute("aria-label", "إغلاق"); x.onclick = close;
      sheet.appendChild(x);
      sheet.appendChild(picture(p, "gaiBig"));
      sheet.appendChild(el("h3", "", p.name));
      var body = el("div", "gaiText");
      String(p.description || "").split("\n").forEach(function (line) {
        line = line.trim();
        if (!line) return;
        var cls = /^(☀|🌙)/.test(line) ? "gaiHead" : /^\d+[.\-)]/.test(line) ? "gaiStep" : "";
        var row = el("div", cls, line);
        row.dir = "rtl";
        body.appendChild(row);
      });
      sheet.appendChild(body);
      var foot = el("div", "gaiFoot");
      var price = Number(p.sale_price) > 0 && Number(p.sale_price) < Number(p.price) ? p.sale_price : p.price;
      foot.appendChild(el("strong", "gaiBundlePrice", price + " $"));
      var b = el("button", "", Number(p.stock) > 0 ? "أضف الباقة للسلة" : "نفدت الكمية");
      b.type = "button";
      b.disabled = !(Number(p.stock) > 0);
      b.onclick = function () { close(); addToCart(String(p.id)); };
      foot.appendChild(b);
      sheet.appendChild(foot);
      overlay.style.display = "flex";
      document.body.style.overflow = "hidden";
      sheet.scrollTop = 0;
    }
    // البطاقة الصغيرة: صورة واسم فقط
    function card(p) {
      var c = el("button", "gaiBundle");
      c.type = "button";
      c.appendChild(picture(p, "gaiThumb"));
      c.appendChild(el("span", "gaiName", p.name));
      c.onclick = function () { open(p); };
      return c;
    }
    function render() {
      var items = [];
      try { items = allProducts.filter(function (p) { return isBundle(p.category); }); } catch (e) {}
      list.textContent = "";
      items.forEach(function (p) { list.appendChild(card(p)); });
      section.style.display = items.length ? "" : "none";
      links.forEach(function (a) { a.style.display = items.length ? "" : "none"; });
      // نخفي الباقات من قائمة المنتجات العادية
      Array.prototype.forEach.call(grid.querySelectorAll(".product-card"), function (c) {
        var cat = c.querySelector(".product-category");
        if (cat && isBundle(cat.textContent)) c.style.display = "none";
      });
      if (cats) Array.prototype.forEach.call(cats.querySelectorAll("button"), function (b) {
        if (isBundle(b.textContent)) b.style.display = "none";
      });
    }
    new MutationObserver(render).observe(grid, { childList: true });
    if (cats) new MutationObserver(render).observe(cats, { childList: true });
    render();

    var css = document.createElement("style");
    css.textContent = [
      ".gaiBundles{text-align:center;scroll-margin-top:110px}",
      ".gaiEyebrow{color:#a8865f;font-size:11px;letter-spacing:3px}",
      ".gaiBundles h2{color:#f6e7c8;background:linear-gradient(120deg,#2f271f,#6b5844);display:inline-block;padding:10px 28px;border-radius:40px;border:1px solid #d9b978;font-size:22px;margin:12px 0}",
      ".gaiSub{font-size:13px;opacity:.75;margin:0 0 18px}",
      ".gaiBundleList{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;max-width:620px;margin:auto}",
      ".gaiBundle{display:flex;flex-direction:column;padding:8px;border-radius:20px;border:1px solid #d9b978;background:linear-gradient(160deg,#3f352c,#6b5844);color:#f8ead0;font:inherit;cursor:pointer;box-shadow:0 10px 24px rgba(63,53,44,.22)}",
      ".gaiThumb{aspect-ratio:1;width:100%;border-radius:14px;overflow:hidden;background:#f3e6de;display:flex;align-items:center;justify-content:center;font-size:30px}",
      ".gaiThumb img,.gaiBig img{width:100%;height:100%;object-fit:cover}",
      ".gaiName{display:block;font-size:13px;font-weight:bold;line-height:1.7;padding:9px 4px 3px;text-align:center}",
      ".gaiOverlay{display:none;position:fixed;inset:0;z-index:100000;background:rgba(30,22,15,.65);align-items:center;justify-content:center;padding:16px}",
      ".gaiSheet{position:relative;width:100%;max-width:440px;max-height:85vh;max-height:85dvh;overflow-y:auto;background:#fffaf3;color:#3f352c;border:1px solid #d9b978;border-radius:24px;padding:18px;text-align:right}",
      ".gaiClose{position:absolute;top:12px;left:12px;width:36px;height:36px;border-radius:50%;border:1px solid #d9b978;background:#fffaf3;color:#3f352c;font-size:16px;cursor:pointer}",
      ".gaiBig{width:170px;height:170px;margin:0 auto;border-radius:18px;overflow:hidden;background:#f3e6de;display:flex;align-items:center;justify-content:center;font-size:40px}",
      ".gaiSheet h3{text-align:center;font-size:18px;margin:14px 0 10px}",
      ".gaiText div{font-size:14px;line-height:1.9;margin:4px 0}",
      ".gaiText .gaiHead{font-weight:bold;font-size:15px;margin:16px 0 8px;padding:6px 14px;border-radius:12px;background:#f1e3cc}",
      ".gaiText .gaiStep{padding:8px 12px;border:1px solid #eadcc3;border-radius:12px;background:#fff;text-align:right}",
      ".gaiFoot{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:18px}",
      ".gaiFoot strong{font-size:22px}",
      ".gaiFoot button{border:0;border-radius:30px;padding:13px 20px;font:inherit;font-size:14px;font-weight:bold;background:linear-gradient(135deg,#3f352c,#6b5844);color:#f6e7c8;cursor:pointer}",
      ".gaiFoot button:disabled{opacity:.5}",
      ".gaiBundleBtn{display:inline-block;margin:8px;padding:12px 22px;border-radius:30px;border:1px solid #d9b978;background:linear-gradient(135deg,#3f352c,#6b5844);color:#f6e7c8;font-size:13px;font-weight:bold;text-decoration:none}"
    ].join("");
    document.head.appendChild(css);
  })();

  // ---------- اللمسة الفخمة (لإلغائها احذف هالقسم) ----------
  (function () {
    var font = document.createElement("link");
    font.rel = "stylesheet";
    font.href = "https://fonts.googleapis.com/css2?family=Almarai:wght@400;700;800&display=swap";
    document.head.appendChild(font);

    var L = "body:not(.dark-mode) ";
    var css = document.createElement("style");
    css.textContent = [
      "body,button,input,textarea,select{font-family:'Almarai',Arial,sans-serif}",
      ".nav-links a[href='#offers'],.nav-links a[href='#faq']{display:none!important}",
      ".nav-links{justify-content:center!important;flex-wrap:nowrap!important;gap:6px!important;padding-bottom:6px!important}",
      ".nav-links a{white-space:nowrap;padding:8px 11px;border-radius:30px;border:1px solid #e3d3b6;background:#fffaf1;color:#57483b;font-size:12px;font-weight:700}",
      "body.dark-mode .nav-links a{background:#302b27;color:#f2e9df;border-color:#51463d}",
      ".nav-links a.gaiOn{background:linear-gradient(135deg,#3f3329,#6e5943);color:#fbeecf!important;border-color:#d9b978}",
      "@media(max-width:400px){.nav-links{gap:4px!important}.nav-links a{padding:7px 7px;font-size:11px}}",
      "h1,h2,h3,.gaiName,#glowAIHeader strong{font-family:'Almarai',Arial,sans-serif}",
      ".logo{font-family:Georgia,'Times New Roman',serif;font-weight:600;letter-spacing:4px}",
      L + "{background:radial-gradient(1200px 500px at 50% 0,#fffdf9,#f8f3ec 70%)}",
      ".top-note{background:linear-gradient(100deg,#2f271f,#6b5844 35%,#b39462 50%,#6b5844 65%,#2f271f);background-size:250% 100%;animation:gaiShine 9s linear infinite;color:#fbf0d8;letter-spacing:1px}",
      "@keyframes gaiShine{from{background-position:100% 0}to{background-position:-150% 0}}",
      "header{border-bottom:1px solid #d9b97866!important;box-shadow:0 8px 30px #57483b0f}",
      L + ".hero{background:radial-gradient(700px 400px at 80% 10%,#fff8ec,transparent),linear-gradient(135deg,#f6ede4,#ecdccd 55%,#f8f3ea)}",
      ".hero h1{font-size:clamp(40px,8vw,64px);line-height:1.4}",
      L + ".hero h1 span{background:linear-gradient(100deg,#8a6b42,#d4b47c 45%,#8a6b42);-webkit-background-clip:text;background-clip:text;color:transparent}",
      ".eyebrow{letter-spacing:4px}",
      ".section-head h2{font-size:32px}",
      ".section-head h2:after{content:'✦';display:block;font-size:13px;color:#c2a06b;width:170px;margin:6px auto 0;background:linear-gradient(90deg,transparent,#c9a970,transparent) center/100% 1px no-repeat;text-shadow:0 0 8px #faf7f2,0 0 8px #faf7f2}",
      "body.dark-mode .section-head h2:after{text-shadow:none}",
      ".primary-btn,.add-btn:not(:disabled),.checkout-btn:not(:disabled),.category-btn.active{background:linear-gradient(135deg,#3f3329,#6e5943 60%,#8a7050)!important;color:#fbeecf!important;border:1px solid #d9b978!important;border-radius:40px!important;box-shadow:0 8px 20px #57483b2e}",
      ".primary-btn:active,.add-btn:active,.checkout-btn:active{transform:scale(.97)}",
      L + ".product-card," + L + ".feature," + L + ".faq-item," + L + ".delivery-card," + L + ".review-note," + L + ".about-card{background:linear-gradient(180deg,#fff,#fffbf5);border:1px solid #e9dcc4;border-radius:22px;box-shadow:0 12px 30px #57483b12}",
      L + ".product-image{background:radial-gradient(circle at 50% 35%,#fff,#f5ede2)}",
      ".product-image{border-bottom:1px solid #d9b97855}",
      ".product-info h3{font-size:15px}",
      ".price{font-size:19px;font-family:Georgia,serif}",
      ".tool-btn,.category-btn,.nav-btn{border-radius:30px;border-color:#e3d3b6}",
      ".sale-badge{background:linear-gradient(135deg,#8c3f3a,#b9655c);border-radius:30px;border:1px solid #e9c79a}",
      L + ".search-wrap input{border-color:#e3d3b6;box-shadow:0 10px 28px #57483b14}",
      "footer{background:linear-gradient(160deg,#2f271f,#57483b)!important;border-top:2px solid #d9b978}",
      "body.dark-mode footer{color:#f2e9df}",
      ".gaiHide{opacity:0;transform:translateY(26px)}",
      ".gaiShow{transition:opacity .7s ease,transform .7s cubic-bezier(.2,.8,.2,1)!important}"
    ].join("\n");
    document.head.appendChild(css);

    // يضوي بس القسم اللي انكبس
    function light(hash) {
      Array.prototype.forEach.call(document.querySelectorAll(".nav-links a"), function (a) {
        a.classList.toggle("gaiOn", a.getAttribute("href") === hash);
      });
    }
    light(document.querySelector('.nav-links a[href="' + (location.hash || "#home") + '"]') ? location.hash || "#home" : "#home");
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (a && document.querySelector('.nav-links a[href="' + a.getAttribute("href") + '"]')) light(a.getAttribute("href"));
    });

    // ظهور ناعم مع النزول بالصفحة
    var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm || !("IntersectionObserver" in window)) return;
    var watch = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var e = en.target;
        watch.unobserve(e);
        setTimeout(function () {
          e.classList.add("gaiShow");
          e.classList.remove("gaiHide");
          setTimeout(function () { e.classList.remove("gaiShow"); }, 800);
        }, Math.min(n++, 5) * 90);
      });
    }, { threshold: 0.08 });
    function scan() {
      var all = document.querySelectorAll(".section-head,.feature,.product-card,.gaiBundle,.offer-banner,.about-card,.about-art,.delivery-card,.faq-item,.review-note,.skin-intro");
      Array.prototype.forEach.call(all, function (e) {
        if (e.gaiSeen) return;
        e.gaiSeen = true;
        e.classList.add("gaiHide");
        watch.observe(e);
      });
    }
    scan();
    ["productsGrid", "bundles"].forEach(function (id) {
      var area = document.getElementById(id);
      if (area) new MutationObserver(scan).observe(area, { childList: true, subtree: true });
    });
  })();

  // ---------- إخفاء رمز النجوم من كل الموقع ----------
  (function () {
    var star = /\u2728\s*/g;
    function clean(node) {
      if (node.nodeType === 3) {
        if (node.nodeValue.indexOf("\u2728") > -1) node.nodeValue = node.nodeValue.replace(star, "").replace(/\s+$/, "");
        return;
      }
      if (node.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA)$/.test(node.tagName)) return;
      for (var c = node.firstChild; c; c = c.nextSibling) clean(c);
    }
    clean(document.body);
    new MutationObserver(function (list) {
      list.forEach(function (m) {
        if (m.type === "characterData") clean(m.target);
        else Array.prototype.forEach.call(m.addedNodes, clean);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  })();
  // ---------- شاشة الترحيب (كل ما تنفتح الصفحة) ----------
  (function () {
    var css = document.createElement("style");
    css.textContent = [
      ".gaiSplash{position:fixed;inset:0;z-index:200000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:radial-gradient(circle at 50% 42%,#4a3d31,#241e19);color:#f6e7c8;transition:opacity .5s;font-family:Almarai,sans-serif}",
      ".gaiSplash b{font-size:38px;letter-spacing:2px;direction:ltr;animation:gaiRise .9s ease both}",
      ".gaiSplash i{display:block;height:1px;width:170px;background:linear-gradient(90deg,transparent,#d9b978,transparent);animation:gaiLine 1.1s .25s ease both}",
      ".gaiSplash small{font-size:13px;color:#d9b978;animation:gaiRise .9s .35s ease both}",
      "@keyframes gaiRise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}",
      "@keyframes gaiLine{from{transform:scaleX(0)}to{transform:scaleX(1)}}",
      "@media (prefers-reduced-motion:reduce){.gaiSplash *{animation:none!important}}"
    ].join("");
    document.head.appendChild(css);
    var s = document.createElement("div");
    s.className = "gaiSplash";
    s.innerHTML = "<b>Glow Care</b><i></i><small>جمالك بيبلش من العناية</small>";
    function close() {
      s.style.opacity = "0";
      s.style.pointerEvents = "none";
      setTimeout(function () { s.remove(); }, 550);
    }
    s.onclick = close;
    document.body.appendChild(s);
    setTimeout(close, 1600);
  })();

  // ---------- "حسب الطلب" وصفحة المنتج ----------
  (function () {
    // اكتب هون مدة التوصيل بين علامتي التنصيص، مثال: "3 لـ 5 أيام"
    var DELIVERY = "";
    var TAG = "(حسب الطلب)";
    function isPre(p) { return !!p && String(p.description || "").indexOf(TAG) > -1; }
    var NOTE = "هالمنتج بينطلب خصيصاً إلك. " +
      (DELIVERY ? "مدة التوصيل: " + DELIVERY + "." : "ومنأكدلك موعد التوصيل على واتساب.");

    var css = document.createElement("style");
    css.textContent = [
      "body:has(#productModal.open) #glowAIButton,body:has(#cartOverlay.open) #glowAIButton{display:none!important}",
      ".gaiPre{display:flex;align-items:center;gap:10px;direction:rtl;text-align:right;margin:12px 0;padding:12px 14px;border:1px solid #d9b978;border-radius:16px;background:#fbf5e9;color:#5a4a38;font-size:13px;line-height:1.8}",
      ".gaiPre b{flex:none;padding:3px 12px;border-radius:30px;background:#4a3d31;color:#f6e7c8;font-size:12px}",
      "body.dark-mode .gaiPre{background:#302b27;color:#f2e9df}",
      "#productDetails .product-detail-image{min-height:360px;background:radial-gradient(circle,#fff,#f4ecdf);border:1px solid #eadbbd}",
      "#productDetails .product-detail-image img{height:360px;padding:8px}",
      "@media(max-width:599px){#productDetails .product-detail-image{min-height:300px}#productDetails .product-detail-image img{height:300px}}",
      "body.dark-mode #productDetails .product-detail-image{background:#302b27}",
      ".gaiHow{display:block;width:100%;margin:12px 0 0;padding:14px;font:inherit;font-weight:bold;font-size:14px;border-radius:30px;border:1px solid #d9b978;background:linear-gradient(135deg,#3f352c,#6b5844);color:#f6e7c8;cursor:pointer}",
      ".gaiMore{grid-column:1/-1;border-top:1px solid #eadbbd;padding-top:6px}",
      ".gaiMore h3{font-size:16px;margin:10px 0}",
      ".gaiMoreRow{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}",
      ".gaiMoreRow button{font:inherit;color:inherit;background:none;border:1px solid #eadbbd;border-radius:14px;padding:8px;cursor:pointer;display:flex;flex-direction:column;gap:6px;align-items:center;min-width:0}",
      ".gaiMoreRow img{width:100%;height:78px;object-fit:contain}",
      ".gaiMoreRow span{font-size:11px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;direction:ltr}"
    ].join("");
    document.head.appendChild(css);

    function make(tag, cls, text) {
      var d = document.createElement(tag);
      if (cls) d.className = cls;
      if (text) d.textContent = text;
      return d;
    }
    function notice() {
      var d = make("div", "gaiPre");
      d.appendChild(make("b", "", "حسب الطلب"));
      d.appendChild(make("span", "", NOTE));
      return d;
    }

    // بالسلة: الشريط بيطلع بس إذا فيها منتج حسب الطلب
    var total = document.querySelector(".cart-drawer .cart-total");
    var items = document.getElementById("cartItems");
    if (total && items) {
      var inCart = notice();
      total.parentNode.insertBefore(inCart, total);
      var check = function () {
        var names = cart.filter(function (c) {
          return isPre(allProducts.find(function (x) { return String(x.id) === String(c.id); }));
        }).map(function (c) { return c.name; });
        inCart.style.display = names.length ? "flex" : "none";
        inCart.lastChild.textContent = "حسب الطلب بسلتك: " + names.join("، ") + ". " +
          (DELIVERY ? "مدة التوصيل: " + DELIVERY + "." : "منأكدلك موعد التوصيل على واتساب.");
      };
      new MutationObserver(check).observe(items, { childList: true });
      var open = window.openCart;
      window.openCart = function () { open.apply(this, arguments); check(); };
      document.querySelectorAll('[onclick="openCart()"]').forEach(function (b) { b.addEventListener("click", check); });
      check();
    }

    // منتجات أساسية ولطيفة بتناسب أي روتين
    function kind(p) {
      var n = String(p.name || "").toLowerCase();
      if (p.category === "باقات") return "";
      if (/spf|sunscreen|واقي/.test(n)) return "sun";
      if (/eye|عين|retin|somon|salicylic|glycolic|aha|azelaic|mask|booster|kojic|active|moussant|sebiaclear/.test(n)) return "";
      if (/cleanser|cleansing|ampoule foam|غسول/.test(n)) return "wash";
      if (/moisturi|cream|lotion|mineral 89|minéral 89|hyalu|ceramide|cicaplast|topialyse|مرطب/.test(n)) return "cream";
      return "";
    }
    function askAbout(p) {
      if (document.getElementById("glowAISend").disabled) return;
      closeProductDetails();
      var win = document.getElementById("glowAIWindow");
      if (win.style.display !== "block") toggleGlowAI();
      document.getElementById("glowAIInput").value =
        "كيف بستعمل " + p.name + "؟ وإيمتى، ولأي بشرة بيناسب؟";
      fromAnalyzer = true;
      window.sendGlowAIMessage();
    }
    var details = document.getElementById("productDetails");
    if (!details) return;
    new MutationObserver(function () {
      var info = details.querySelector(".product-detail-info");
      var buy = details.querySelector(".detail-actions .checkout-btn");
      if (!info || !buy || info.querySelector(".gaiHow")) return;
      var id = (String(buy.getAttribute("onclick")).match(/addToCart\('(.*)'\)/) || [])[1];
      var p = allProducts.find(function (x) { return String(x.id) === id; });
      if (!p) return;
      var how = make("button", "gaiHow", "كيف بستعمله؟ اسأل Glow AI");
      how.type = "button";
      how.onclick = function () { askAbout(p); };
      var actions = info.querySelector(".detail-actions");
      info.insertBefore(how, actions);
      if (isPre(p)) {
        info.insertBefore(notice(), how);
        var text = info.querySelector("p");
        if (text) text.textContent = text.textContent.replace(TAG, "").trim();
      }

      var seen = {}, picks = [];
      seen[kind(p)] = true;
      allProducts.forEach(function (x) {
        var k = kind(x);
        if (!k || seen[k] || String(x.id) === id || !(Number(x.stock) > 0)) return;
        seen[k] = true;
        picks.push(x);
      });
      if (!picks.length) return;
      var more = make("div", "gaiMore");
      more.appendChild(make("h3", "", "بتكمّل الروتين"));
      var row = make("div", "gaiMoreRow");
      picks.slice(0, 3).forEach(function (x) {
        var b = make("button");
        b.type = "button";
        if (x.image_url) {
          var img = make("img");
          img.src = x.image_url;
          img.alt = "";
          img.onerror = function () { this.remove(); };
          b.appendChild(img);
        }
        b.appendChild(make("span", "", x.name));
        b.onclick = function () {
          openProductDetails(x.id);
          document.querySelector("#productModal .extra-content").scrollTop = 0;
        };
        row.appendChild(b);
      });
      more.appendChild(row);
      details.querySelector(".product-detail-layout").appendChild(more);
    }).observe(details, { childList: true });
  })();
  // ---------- رابط الرفيقة + رف منتجاتي + مناسبتي ----------
  (function () {
    var SITE = "https://glowcare-store.vercel.app/";
    function get(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } }
    function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    function make(tag, cls, text) {
      var d = document.createElement(tag);
      if (cls) d.className = cls;
      if (text) d.textContent = text;
      return d;
    }
    function button(text, fn, cls) {
      var b = make("button", cls || "gaiGold", text);
      b.type = "button";
      b.onclick = fn;
      return b;
    }

    var css = document.createElement("style");
    css.textContent = [
      ".gaiHub{display:flex;justify-content:center;gap:8px;direction:rtl;max-width:520px;margin:0 auto;padding:14px 10px 10px}",
      ".gaiHub button{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:7px;font:inherit;font-size:11.5px;font-weight:bold;color:#4a3d31;background:none;border:0;padding:0;cursor:pointer}",
      ".gaiHub i{display:flex;align-items:center;justify-content:center;width:54px;height:54px;border-radius:50%;color:#8a6d3b;background:linear-gradient(145deg,#fffdf8,#f3e6cc);border:1px solid #d9b978;box-shadow:0 0 0 3px #fffdf8,0 0 0 4px #eadbbd,0 6px 14px #8a6d3b26;transition:transform .2s}",
      ".gaiHub svg{width:30px;height:30px}",
      ".gaiHub button:active i{transform:scale(.92)}",
      "body.dark-mode .gaiHub button{color:#f2e9df}",
      "body.dark-mode .gaiHub i{background:#302b27;color:#d9b978;box-shadow:none}",
      ".gaiBack{position:fixed;inset:0;z-index:99000;background:#0009;display:flex;align-items:flex-end;justify-content:center}",
      ".gaiPanel{direction:rtl;text-align:right;width:min(520px,100%);max-height:88vh;overflow:auto;background:#fffdf9;color:#40372f;border-radius:24px 24px 0 0;padding:20px 18px 34px;font-size:14px;line-height:1.9}",
      ".gaiPanel h2{font-size:20px;margin:0 0 10px;color:#4a3d31}",
      ".gaiPanel h3{font-size:15px;margin:18px 0 8px;color:#8a6d3b}",
      ".gaiPanel input,.gaiPanel select{display:block;box-sizing:border-box;width:100%;margin:0 0 10px;padding:13px;font:inherit;font-size:16px;border:1px solid #d9b978;border-radius:14px;background:#fff;color:#40372f}",
      ".gaiGold,.gaiLine{display:block;width:100%;margin:8px 0;padding:13px;font:inherit;font-weight:bold;font-size:14px;border-radius:30px;border:1px solid #d9b978;cursor:pointer}",
      ".gaiGold{background:linear-gradient(135deg,#3f352c,#6b5844);color:#f6e7c8}",
      ".gaiLine{background:transparent;color:#4a3d31}",
      ".gaiX{float:left;border:0;background:#eee7df;border-radius:50%;width:36px;height:36px;font-size:20px;color:#4a3d31}",
      ".gaiItem{border:1px solid #eadbbd;border-radius:16px;padding:12px;margin:8px 0;background:#fff}",
      ".gaiItem b{display:block;direction:ltr;text-align:right}",
      ".gaiItem small{display:block;color:#7b6c5c}",
      ".gaiItem .gaiLine,.gaiItem .gaiGold{padding:8px;font-size:12px}",
      ".gaiDeal{display:block;font-size:11px;font-weight:bold;color:#a33d32}",
      "del.gaiOld{color:#c0392b;text-decoration-color:#c0392b;margin-left:8px;opacity:.85}",
      "body.dark-mode .gaiPanel,body.dark-mode .gaiItem{background:#24211f;color:#f2e9df}",
      "body.dark-mode .gaiPanel h2,body.dark-mode .gaiLine{color:#f2e9df}"
    ].join("");
    document.head.appendChild(css);

    function panel(title) {
      var old = document.querySelector(".gaiBack");
      if (old) old.remove();
      var back = make("div", "gaiBack"), box = make("div", "gaiPanel");
      function close() { back.remove(); }
      box.appendChild(button("×", close, "gaiX"));
      box.appendChild(make("h2", "", title));
      back.appendChild(box);
      back.onclick = function (e) { if (e.target === back) close(); };
      document.body.appendChild(back);
      return { box: box, close: close, add: function (n) { box.appendChild(n); return n; } };
    }
    function askAI(text) {
      if (document.getElementById("glowAISend").disabled) return;
      var win = document.getElementById("glowAIWindow");
      if (win.style.display !== "block") toggleGlowAI();
      document.getElementById("glowAIInput").value = text;
      fromAnalyzer = true;
      window.sendGlowAIMessage();
    }

    // ===== رابط رفيقتي: الخصم =====
    var percent = 0;
    try {
      var ref = (new URLSearchParams(location.search).get("ref") || "").toLowerCase();
      if (/^[a-f0-9]{8}$/.test(ref)) set("gaiRef", ref);
    } catch (e) {}

    var rpc = db.rpc.bind(db);
    db.rpc = function (name, args) {
      if (name !== "create_order_with_stock") return rpc(name, args);
      var all = Object.assign({ p_ref_code: get("gaiRef", null) }, args);
      return rpc("create_order_with_referral", all).then(function (res) {
        if (!res.error) setTimeout(refreshOffer, 500);
        return res;
      });
    };

    async function offer(code, owner) {
      if (!code) return 0;
      try {
        var r = await rpc("referral_offer", { p_code: code, p_is_owner: owner });
        return r.error ? 0 : Number(r.data) || 0;
      } catch (e) { return 0; }
    }
    async function refreshOffer() {
      var mine = get("gaiMyRef", null), friend = get("gaiRef", null);
      var p = await offer(mine, true);
      // خصم الرفيقة بس للزبونة الجديدة
      if (!p && friend && friend !== mine && !loadTrackingTokens().length) p = await offer(friend, false);
      if (p !== percent) {
        percent = p;
        applyFilters();
        if (typeof renderRecommendations === "function") renderRecommendations();
        updateCartUI();
      }
      banner();
      paint();
    }

    var bar = make("div", "gaiPre");
    var grid = document.getElementById("productsGrid");
    if (grid) grid.parentNode.insertBefore(bar, grid);
    function banner() {
      bar.style.display = percent ? "flex" : "none";
      bar.textContent = "";
      bar.appendChild(make("b", "", "خصم " + percent + "%"));
      bar.appendChild(make("span", "", "إلك خصم على أول منتجين بسلتك، لطلب واحد."));
    }

    function less(n) { return n - Math.round(n * percent) / 100; }
    function paint() {
      if (!percent) return;
      document.querySelectorAll(".price:not([data-gai]),.detail-price:not([data-gai]),.gaiBundlePrice:not([data-gai])").forEach(function (el) {
        var now = parseFloat(el.textContent);
        if (!(now > 0)) return;
        el.setAttribute("data-gai", "1");
        el.textContent = "";
        el.appendChild(make("del", "gaiOld", formatPrice(now) + " $"));
        el.appendChild(document.createTextNode(" " + formatPrice(less(now)) + " $"));
        el.appendChild(make("small", "gaiDeal", "خصم " + percent + "% (لأول منتجين)"));
      });
    }
    function cartPrices() {
      var total = 0, off = 0, left = 2;
      var rows = document.querySelectorAll("#cartItems .cart-item");
      cart.forEach(function (item, i) {
        var price = Number(item.price), qty = Number(item.quantity), n = percent ? Math.min(qty, left) : 0;
        left -= n;
        total += price * qty;
        off += Math.round(price * n * percent) / 100;
        var el = rows[i] && rows[i].querySelector(".item-price");
        if (el && n && !el.querySelector("del")) {
          el.textContent = "";
          el.appendChild(make("del", "gaiOld", formatPrice(price) + " $"));
          el.appendChild(document.createTextNode(" " + formatPrice(less(price)) + " $"));
          el.appendChild(make("small", "gaiDeal", "خصم " + percent + "%" + (qty > n ? " على حبة وحدة" : "")));
        }
      });
      return { total: total, off: off };
    }
    function cartTotal() {
      var c = cartPrices(), el = document.getElementById("cartTotal");
      if (!c.off) return;
      el.textContent = "";
      el.appendChild(make("del", "gaiOld", formatPrice(c.total) + " $"));
      el.appendChild(document.createTextNode(" " + formatPrice(c.total - c.off) + " $"));
    }
    new MutationObserver(cartTotal).observe(document.getElementById("cartItems"), { childList: true });
    var summary = document.getElementById("checkoutSummary");
    var summaryWatch = new MutationObserver(function () {
      var c = cartPrices();
      if (!c.off || summary.querySelector(".gaiDeal")) return;
      summary.appendChild(make("div", "gaiDeal", "بعد خصم " + percent + "%: " + formatPrice(c.total - c.off) + " $"));
    });
    if (summary) summaryWatch.observe(summary, { childList: true });
    var waiting = false;
    new MutationObserver(function () {
      if (waiting || !percent) return;
      waiting = true;
      setTimeout(function () { waiting = false; paint(); }, 60);
    }).observe(document.body, { childList: true, subtree: true });

    // ===== رابط رفيقتي: إنشاء ومشاركة =====
    function showLink() {
      var p = panel("فرصة الحسم");
      var info = p.add(make("div", "", "شاركي رابطكِ مع 5 صديقات:\n• أول من تشتري: خصم 10%.\n• الثانية: خصم 5%.\n• وأنتِ: خصم 10% بعد وصول طلب الأولى.\nالخصم على أول منتجين، ولطلب واحد."));
      info.style.whiteSpace = "pre-line";
      function ready(code) {
        var link = SITE + "?ref=" + code;
        var field = p.add(make("input"));
        field.value = link;
        field.readOnly = true;
        field.style.direction = "ltr";
        var share = p.add(button("شاركي الرابط", function () {
          if (navigator.share) navigator.share({ title: "Glow Care", url: link }).catch(function () {});
          else { field.select(); document.execCommand("copy"); share.textContent = "تم النسخ"; }
        }));
      }
      if (get("gaiMyRef", null)) return ready(get("gaiMyRef", null));
      var name = p.add(make("input")), phone = p.add(make("input")), msg = make("div", "gaiDeal");
      name.placeholder = "اسمك";
      phone.placeholder = "رقم موبايلك (نفسو اللي بتطلبي فيه)";
      phone.type = "tel";
      var go = p.add(button("اعملي رابطي", async function () {
        go.disabled = true;
        msg.textContent = "";
        var r = await rpc("create_referral", { p_name: name.value, p_phone: phone.value });
        go.disabled = false;
        if (r.error || !r.data) { msg.textContent = "ما زبط. تأكدي من الاسم والرقم وجربي بعد شوي."; return; }
        set("gaiMyRef", r.data);
        name.remove(); phone.remove(); go.remove(); msg.remove();
        ready(r.data);
        refreshOffer();
      }));
      p.add(msg);
    }

    // ===== رف منتجاتي =====
    var DAYS = ["الأحد", "الإثنين", "التلاتا", "الأربعا", "الخميس", "الجمعة", "السبت"];
    async function shelfProducts() {
      var ids = {}, failed = false;
      await Promise.all(loadTrackingTokens().slice(0, 15).map(async function (t) {
        var r = await rpc("get_order_by_tracking_token", { p_tracking_token: t.token });
        if (r.error) { failed = true; return; }
        if (r.data && r.data.status === "delivered") (r.data.items || []).forEach(function (i) { ids[String(i.product_id)] = i.name; });
      }));
      var usage = {}, keys = Object.keys(ids);
      if (keys.length) {
        var u = await db.from("products").select("id,usage").in("id", keys);
        if (u.error) failed = true;
        else (u.data || []).forEach(function (x) { usage[String(x.id)] = x.usage; });
      }
      return { failed: failed, list: keys.map(function (id) {
        return { id: id, name: ids[id], usage: usage[id] };
      }) };
    }
    function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
    function itemCard(x, slot) {
      var u = x.usage, card = make("div", "gaiItem");
      card.appendChild(make("b", "", x.name));
      if (!slot) {
        card.appendChild(make("small", "", "تعليمات هالمنتج لسا ما انضافت."));
        return card;
      }
      card.appendChild(make("small", "", "من الساعة " + slot.from + " لـ " + slot.to));
      if (u.how) card.appendChild(make("small", "", u.how));
      var paused = get("gaiPaused", {});
      if (paused[x.id]) {
        card.appendChild(make("small", "gaiDeal", "موقّف. إذا الحرقة أو الاحمرار ما راحوا، راجعي طبيب جلدية."));
        card.appendChild(button("رجّعيه", function () { delete paused[x.id]; set("gaiPaused", paused); showShelf(); }, "gaiLine"));
        return card;
      }
      var key = today() + "|" + slot.key + "|" + x.id, done = get("gaiDone", {});
      var did = button(done[key] ? "✅ عملتيها اليوم" : "عملتيها؟", function () {
        done[key] = done[key] ? 0 : 1;
        set("gaiDone", done);
        did.textContent = done[key] ? "✅ عملتيها اليوم" : "عملتيها؟";
      }, "gaiLine");
      card.appendChild(did);
      if (Number(u.remove) > 0) {
        var timers = get("gaiTimers", {}), clock = button("", function () {
          timers[x.id] = Date.now() + u.remove * 60000;
          set("gaiTimers", timers);
          tick();
        });
        var tick = function () {
          var left = (timers[x.id] || 0) - Date.now();
          if (!timers[x.id]) { clock.textContent = "حطّيتو؟ ابدئي العدّاد (" + u.remove + " دقيقة)"; return; }
          if (left <= 0) { clock.textContent = "صار وقت تشيليه! اكبسي لعدّاد جديد"; return; }
          clock.textContent = "باقي " + Math.floor(left / 60000) + ":" + ("0" + Math.floor(left / 1000) % 60).slice(-2);
          setTimeout(function () { if (clock.isConnected) tick(); }, 1000);
        };
        tick();
        card.appendChild(clock);
      }
      card.appendChild(button("حسّيت بحرقة", function () { paused[x.id] = 1; set("gaiPaused", paused); showShelf(); }, "gaiLine"));
      return card;
    }
    async function showShelf() {
      var p = panel("رف منتجاتي"), wait = p.add(make("div", "", "عم جيب منتجاتك..."));
      var res = await shelfProducts();
      wait.remove();
      if (!res.list.length) {
        p.add(make("div", "", res.failed ? "ما قدرنا نجيب طلباتك هلق، جربي بعد شوي." : "رفّك فاضي. بس يوصلك طلبك بتنضاف منتجاتك لحالها."));
        return;
      }
      var day = new Date().getDay(), used = {};
      [["am", "☀ الصبح"], ["pm", "🌙 المسا"]].forEach(function (s) {
        var items = res.list.filter(function (x) {
          var u = x.usage;
          return u && u[s[0]] && (!u.days || !u.days.length || u.days.indexOf(day) > -1);
        });
        if (!items.length) return;
        p.add(make("h3", "", s[1] + " (" + DAYS[day] + ")"));
        items.forEach(function (x) {
          used[x.id] = 1;
          p.add(itemCard(x, { key: s[0], from: x.usage[s[0]][0], to: x.usage[s[0]][1] }));
        });
      });
      var rest = res.list.filter(function (x) { return !used[x.id]; });
      if (rest.length) {
        p.add(make("h3", "", "باقي منتجاتك"));
        rest.forEach(function (x) {
          var u = x.usage;
          if (!u) return p.add(itemCard(x, null));
          var card = p.add(make("div", "gaiItem"));
          card.appendChild(make("b", "", x.name));
          card.appendChild(make("small", "", "مو دورو اليوم. أيامو: " + (u.days || []).map(function (d) { return DAYS[d]; }).join("، ")));
        });
      }
      p.add(make("h3", "", "متابعة Glow AI"));
      if (get("gaiConsent", null) === "yes") {
        p.add(button("اسألي Glow AI عن رفّك", function () {
          p.close();
          askAI("هي المنتجات اللي عندي: " + res.list.map(function (x) { return x.name; }).join("، ") + ". كيف رتّبن صبح ومسا، وشو ما لازم أخلطو مع بعض؟");
        }));
        p.add(button("وقّفي المتابعة", function () { set("gaiConsent", "no"); showShelf(); }, "gaiLine"));
      } else {
        p.add(make("div", "", "بتسمحي للذكاء الاصطناعي يتابع معك منتجاتك ويساعدك بطريقة استعمالها؟ (بتنبعت أسماء منتجاتك للمساعد)"));
        p.add(button("موافق", function () { set("gaiConsent", "yes"); showShelf(); }));
        p.add(button("لا أوافق", function () { set("gaiConsent", "no"); p.close(); }, "gaiLine"));
      }
    }

    // ===== جهّزيني لمناسبة =====
    function showEvent() {
      var p = panel("التجهيز للمناسبات");
      p.add(make("div", "", "حددي المناسبة وتاريخها، وGlow AI بيعملك خطة عناية لوقتها."));
      var kind = p.add(make("select"));
      ["عرسي", "خطبة", "عرس حدا من قرايبي", "حفلة تخرج", "مناسبة تانية"].forEach(function (k) { kind.appendChild(make("option", "", k)); });
      var skin = p.add(make("select"));
      ["دهنية", "جافة", "مختلطة", "حساسة", "عادية", "ما بعرف"].forEach(function (k) { var o = make("option", "", "بشرتي " + k); o.value = k; skin.appendChild(o); });
      var date = p.add(make("input"));
      date.type = "date";
      var msg = make("div", "gaiDeal");
      p.add(button("اعملي خطتي", function () {
        var days = Math.ceil((new Date(date.value + "T00:00:00") - new Date()) / 86400000);
        if (!date.value || days < 1) { msg.textContent = "اختاري تاريخ جاية."; return; }
        p.close();
        askAI("عندي " + kind.value + " بعد " + days + " يوم، وبشرتي " + skin.value + ". اعمليلي خطة عناية لوقتها من منتجات المتجر، مقسّمة يوم بيوم أو أسبوع بأسبوع حسب الوقت الباقي. " +
          (days <= 14
            ? "الوقت قصير: خليني على روتيني المعتاد، واقترحي أقل عدد منتجات لطيفة (ترطيب وواقي) بلا مقشرات ولا ريتينول. أي منتج جديد، حتى الماسك، لازم أجربه على منطقة صغيرة قبل، وإذا ما في وقت بلاه."
            : "بلا أي شي قوي أو جديد بآخر أسبوعين."));
      }));
      p.add(msg);
    }

    var ICONS = {
      shelf: '<path d="M4 33h32" /><path d="M9 33V19q0-3 3-3h2q3 0 3 3v14M11 16v-4h4v4"/><path d="M22 33V12h7v21M22 17h7"/><path d="M32 33v-8h4v8" />',
      deal: '<path d="M7 19L21 6h12v12L19 31q-2 2-4 0l-8-8q-2-2 0-4z"/><circle cx="28" cy="11" r="2"/><path d="M14 24l10-10M15 17h.1M23 22h.1"/>',
      event: '<rect x="6" y="9" width="28" height="26" rx="5"/><path d="M6 17h28M13 5v8M27 5v8"/><path d="M20 31c-9-5-5-12 0-7 5-5 9 2 0 7z"/>'
    };
    var hub = make("nav", "gaiHub");
    [["shelf", "رف منتجاتي", showShelf], ["deal", "فرصة الحسم", showLink], ["event", "التجهيز للمناسبات", showEvent]].forEach(function (x) {
      var b = button("", x[2], " ");
      var icon = make("i");
      icon.innerHTML = '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[x[0]] + "</svg>";
      b.appendChild(icon);
      b.appendChild(make("span", "", x[1]));
      hub.appendChild(b);
    });
    var header = document.querySelector("header");
    if (header) header.parentNode.insertBefore(hub, header.nextSibling);

    refreshOffer();
    window.addEventListener("pageshow", refreshOffer);
  })();
})();