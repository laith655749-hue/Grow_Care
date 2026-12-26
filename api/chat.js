
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { message } = req.body || {};

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "اكتب رسالتك أولاً" });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      return res.status(500).json({
        error: "مفتاح Gemini غير موجود في إعدادات الموقع"
      });
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: "أنت Glow AI، مساعد متجر Glow Care للعناية بالبشرة. أجب باللغة العربية بأسلوب لطيف واحترافي. قدم معلومات عامة عن البشرة ومكونات المنتجات وروتين العناية. لا تشخص الأمراض أو تصف علاجات طبية. لا تخترع منتجات أو أسعاراً."
            }]
          },
          contents: [{
            role: "user",
            parts: [{ text: message }]
          }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 700
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "حدث خطأ في Gemini"
      });
    }

    const answer = (data.candidates?.[0]?.content?.parts || [])
      .map(part => part.text || "")
      .join("\n");

    if (!answer) {
      return res.status(500).json({
        error: "لم يصل رد من Gemini، حاول مرة أخرى"
      });
    }

    return res.status(200).json({ reply: answer });

  } catch (error) {
    return res.status(500).json({
      error: "حدث خطأ في الاتصال بخدمة الذكاء الاصطناعي"
    });
  }
}
