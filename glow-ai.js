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

  var history = [];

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

    var rule = find(q);
    if (rule && STORE.some(function (k) { return rule.k.indexOf(k) > -1; })) {
      add(rule.a, "glowAIBot");
      return;
    }

    button.disabled = true;
    var msg = add("عم فكّر... ✨", "glowAIBot");
    var stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 58000);
    var items = [];
    if (typeof allProducts !== "undefined") {
      items = allProducts.filter(function (p) { return Number(p.stock) > 0; }).map(function (p) {
        return { name: p.name, category: p.category, price: p.sale_price || p.price,
          description: String(p.description || "").slice(0, 250),
          ingredients: String(p.ingredients || "").slice(0, 250) };
      });
    }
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
    } catch (e) {
      msg.textContent = "تأخر الرد، جرّب تبعت سؤالك مرة تانية. أو ";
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
})();