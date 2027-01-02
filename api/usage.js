// اقتراح تعليمات استعمال منتج (للمدير فقط)
const SUPABASE_URL = "https://mhhflkwxjsfenqymjwzg.supabase.co";
const SUPABASE_KEY = "sb_publishable_zvjHTijIX-c1it03e0O3LA_FH4wxt9M";

export const config = { maxDuration: 60 };

async function isAdmin(auth) {
  if (!/^Bearer .{20,}/.test(auth || "")) return false;
  const headers = { apikey: SUPABASE_KEY, Authorization: auth };
  const me = await fetch(SUPABASE_URL + "/auth/v1/user", { headers });
  if (!me.ok) return false;
  const id = (await me.json()).id;
  if (!id) return false;
  const r = await fetch(SUPABASE_URL + "/rest/v1/admin_users?select=user_id&user_id=eq." + encodeURIComponent(id), { headers });
  if (!r.ok) return false;
  const rows = await r.json();
  return Array.isArray(rows) && rows.length > 0;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    if (!(await isAdmin(req.headers.authorization))) return res.status(401).json({ error: "للمدير فقط" });
    const { name, ingredients } = req.body || {};
    const key = process.env.GEMINI_API_KEY?.trim();
    if (!name || !key) return res.status(400).json({ error: "اسم المنتج أو مفتاح Gemini ناقص" });

    const prompt =
      "ابحث عن طريقة الاستعمال الرسمية من الشركة المصنّعة لمنتج العناية: " + String(name).slice(0, 150) +
      ". المكونات إن وجدت: " + String(ingredients || "").slice(0, 400) +
      '\nأجب بكائن JSON فقط: {"am":true,"pm":true,"days":[0,1,2,3,4,5,6],"remove":0,"how":"سطر أو سطران بالعربية"}' +
      "\ndays أرقام الأيام (0 الأحد). remove دقائق بقاء المنتج قبل إزالته أو 0 إذا لا يزال. " +
      "للمقشرات والريتينول: مساءً فقط وأيام متباعدة، وصباحاً مع واقي. إذا لم تجد المنتج بالتحديد فاذكر ذلك في how.";

    for (const search of [true, false]) {
      for (const model of ["gemini-3.5-flash-lite", "gemini-3.8-flash"]) {
        const body = { contents: [{ role: "user", parts: [{ text: prompt }] }] };
        if (search) body.tools = [{ google_search: {} }];
        const r = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent",
          { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(body) }
        );
        if (!r.ok) continue;
        const data = await r.json();
        const text = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("");
        const match = text.match(/\{[\s\S]*\}/);
        if (!match) continue;
        let u;
        try { u = JSON.parse(match[0]); } catch { continue; }
        return res.status(200).json({
          searched: search,
          usage: {
            am: !!u.am, pm: !!u.pm,
            days: (Array.isArray(u.days) ? u.days : [0, 1, 2, 3, 4, 5, 6]).filter(d => d >= 0 && d <= 6),
            remove: Math.max(0, Number(u.remove) || 0),
            how: String(u.how || "").slice(0, 300)
          }
        });
      }
    }
    return res.status(502).json({ error: "الذكاء ما رد، جرّب بعد شوي" });
  } catch (e) {
    return res.status(500).json({ error: "صار خطأ، جرّب بعد شوي" });
  }
}