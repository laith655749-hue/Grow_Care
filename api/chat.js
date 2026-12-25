export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { message } = req.body || {};

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "اكتب رسالتك أولاً" });
    }

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        instructions: "أنت Glow AI، مساعد متجر Glow Care للعناية بالبشرة. أجب باللغة العربية بأسلوب لطيف. قدم معلومات عامة ولا تشخص الأمراض أو تصف علاجات طبية. لا تخترع منتجات أو أسعاراً.",
        input: message,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "حدث خطأ في خدمة الذكاء الاصطناعي",
      });
    }

    const answer = (data.output || [])
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n");

    return res.status(200).json({ reply: answer });

  } catch (error) {
    return res.status(500).json({ error: "حدث خطأ في الاتصال" });
  }
}