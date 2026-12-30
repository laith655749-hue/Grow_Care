function () {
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
  function reply(text) {
    var t = norm(text), best = null, score = 0;
    RULES.forEach(function (r) {
      var s = r.k.reduce(function (n, k) {
        k = norm(k);
        var hit = k === "hi" ? /\bhi\b/.test(t) : t.indexOf(k) > -1;
        return n + (hit ? k.length : 0);
      }, 0);
      if (s > score) { score = s; best = r; }
    });
    return best ? best.a : null;
  }

  var css = "#gai-btn{position:fixed;bottom:20px;left:20px;z-index:99999;background:#c2567a;color:#fff;border:0;border-radius:30px;padding:14px 18px;font-size:15px;cursor:pointer}" +
    "#gai-box{position:fixed;bottom:80px;left:12px;z-index:99999;width:min(340px,calc(100vw - 24px));height:min(440px,70vh);background:#fff;color:#222;border-radius:16px;box-shadow:0 8px 30px #0003;display:none;flex-direction:column;direction:rtl;font-family:inherit}" +
    "#gai-msgs{flex:1;overflow:auto;padding:12px}.gai-m{margin:6px 0;padding:9px 12px;border-radius:12px;background:#f4eef0;line-height:1.6;font-size:14px}.gai-u{background:#c2567a;color:#fff}" +
    "#gai-form{display:flex;gap:6px;padding:8px;border-top:1px solid #eee}#gai-in{flex:1;min-width:0;padding:10px;border:1px solid #ddd;border-radius:10px;font-size:16px}#gai-form button{background:#c2567a;color:#fff;border:0;border-radius:10px;padding:0 14px}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  var wrap = document.createElement("div");
  wrap.innerHTML = '<button id="gai-btn" type="button">✨ Glow AI</button><div id="gai-box"><div id="gai-msgs"></div><form id="gai-form"><input id="gai-in" placeholder="اكتب سؤالك..." autocomplete="off"><button>إرسال</button></form></div>';
  document.body.appendChild(wrap);
  var $ = function (id) { return document.getElementById(id); };

  function add(text, user) {
    var d = document.createElement("div");
    d.className = "gai-m" + (user ? " gai-u" : "");
    d.textContent = text;
    $("gai-msgs").appendChild(d);
    $("gai-msgs").scrollTop = 1e9;
    return d;
  }
  $("gai-btn").onclick = function () {
    var b = $("gai-box");
    b.style.display = b.style.display === "flex" ? "none" : "flex";
    if (!$("gai-msgs").children.length) add("أهلاً! أنا Glow AI، كيف فيني ساعدك؟");
  };
  $("gai-form").onsubmit = function (e) {
    e.preventDefault();
    var q = $("gai-in").value.trim();
    if (!q) return;
    add(q, true); $("gai-in").value = "";
    var a = reply(q);
    if (a) return add(a);
    var d = add("ما عندي جواب جاهز لهالسؤال. ");
    var l = document.createElement("a");
    l.href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(q);
    l.target = "_blank"; l.rel = "noopener"; l.textContent = "اسألنا على واتساب";
    d.appendChild(l);
  };
})();