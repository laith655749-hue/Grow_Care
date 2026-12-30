export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const { message, history } = req.body || {};

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: "اكتب رسالتك أولاً"
      });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      return res.status(500).json({
        error: "مفتاح Gemini غير موجود في إعدادات الموقع"
      });
    }

    const url =
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent";

    // آخر 8 رسائل من المحادثة حتى يتذكر شو انحكى
    const past = (Array.isArray(history) ? history : [])
      .slice(-8)
      .filter(m => m && typeof m.text === "string" && m.text)
      .map(m => ({
        role: m.role === "model" ? "model" : "user",
        parts: [{ text: m.text.slice(0, 1500) }]
      }));

    const requestBody = {
      systemInstruction: {
        parts: [{
          text: [
            "أنت Glow AI، مساعد متجر Glow Care للعناية بالبشرة.",
            "أجب بنفس لهجة الزبون، بلطف وباختصار.",
            "إذا سأل عن بشرته ولم تعرف ما يكفي، اسأله سؤالاً أو سؤالين قبل النصيحة: نوع البشرة، المشكلة ومنذ متى، ما يستعمله الآن، وأي حساسية.",
            "بعدها أعط روتيناً مناسباً لحالته واشرح السبب باختصار.",
            "إذا لم تكن متأكداً فقل ذلك. لا تشخص الأمراض ولا تصف أدوية.",
            "انصح بطبيب جلدية عند وجود ألم أو تورم أو انتشار سريع أو حبوب شديدة أو مشكلة مستمرة، وعند الحمل قبل استعمال المواد الفعالة.",
            "لا تخترع منتجات أو أسعاراً."
          ].join(" ")
        }]
      },
      contents: [...past, { role: "user", parts: [{ text: message.slice(0, 1500) }] }],
      generationConfig: {
        maxOutputTokens: 2048,
        thinkingConfig: { thinkingLevel: "low" }
      }
    };

    let data = null;
    let lastStatus = 503;

    // محاولتان عند حدوث عطل مؤقت
    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      const timeout = setTimeout(
        () => controller.abort(),
        15000
      );

      try {
        const response = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
          },
          body: JSON.stringify(requestBody),
          signal: controller.signal
        });

        const result = await response.json();

        if (response.ok) {
          data = result;
          break;
        }

        lastStatus = response.status;

        if (
          attempt === 0 &&
          [429, 500, 502, 503, 504].includes(response.status)
        ) {
          await new Promise(resolve => setTimeout(resolve, 800));
          continue;
        }

        return res.status(response.status).json({
          error: result.error?.message ||
            "حدث خطأ في خدمة الذكاء الاصطناعي"
        });

      } catch (error) {
        lastStatus = error.name === "AbortError" ? 504 : 503;

        if (attempt === 0) {
          await new Promise(resolve => setTimeout(resolve, 800));
          continue;
        }

      } finally {
        clearTimeout(timeout);
      }
    }

    if (!data) {
      return res.status(lastStatus).json({
        error: "خدمة Glow AI مشغولة حالياً، حاول مرة أخرى بعد قليل."
      });
    }

    const answer = (
      data.candidates?.[0]?.content?.parts || []
    )
      .map(part => part.text || "")
      .join("\n");

    if (!answer) {
      return res.status(502).json({
        error: "لم يصل رد من Gemini، حاول مرة أخرى"
      });
    }

    return res.status(200).json({
      reply: answer
    });

  } catch (error) {
    return res.status(500).json({
      error: "حدث خطأ غير متوقع، حاول مرة أخرى"
    });
  }
}