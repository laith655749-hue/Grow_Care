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
      foot.appendChild(el("strong", "", price + " $"));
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
})();