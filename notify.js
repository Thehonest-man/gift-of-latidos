exports.handler = async (event) => {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": process.env.ALLOWED_ORIGIN || "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS"
  };

  if (event.httpMethod === "OPTIONS") return { statusCode: 204, headers, body: "" };
  if (event.httpMethod !== "POST") return { statusCode: 405, headers, body: JSON.stringify({ error: "Method not allowed" }) };

  let payload;
  try { payload = JSON.parse(event.body || "{}"); }
  catch { return { statusCode: 400, headers, body: JSON.stringify({ error: "Invalid request" }) }; }

  const gifts = {
    "1": "GH₵100",
    "2": "A beautiful perfume",
    "3": "A dress + heels",
    "4": "A restaurant date",
    "5": "A special surprise"
  };
  const number = String(payload.number || "");
  if (!Object.prototype.hasOwnProperty.call(gifts, number) || payload.gift !== gifts[number]) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: "Invalid gift selection" }) };
  }

  const tasks = [];
  const errors = [];

  // Email notification through Resend
  if (process.env.RESEND_API_KEY && process.env.NOTIFY_EMAIL) {
    tasks.push((async () => {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Authorization": `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || "Gift of Latidos <onboarding@resend.dev>",
          to: [process.env.NOTIFY_EMAIL],
          subject: `Gift of Latidos: number ${number} selected`,
          text: `Someone revealed gift number ${number}: ${gifts[number]}.`
        })
      });
      if (!r.ok) throw new Error(`Email provider returned ${r.status}`);
    })().catch(e => errors.push(`email: ${e.message}`)));
  } else {
    errors.push("email is not configured");
  }

  // WhatsApp Cloud API. Requires an approved WhatsApp message template.
  const waVars = ["WHATSAPP_TOKEN", "WHATSAPP_PHONE_NUMBER_ID", "WHATSAPP_TO", "WHATSAPP_TEMPLATE_NAME"];
  if (waVars.every(k => process.env[k])) {
    tasks.push((async () => {
      const version = process.env.META_GRAPH_API_VERSION || "v23.0";
      const r = await fetch(`https://graph.facebook.com/${version}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: process.env.WHATSAPP_TO,
          type: "template",
          template: {
            name: process.env.WHATSAPP_TEMPLATE_NAME,
            language: { code: process.env.WHATSAPP_TEMPLATE_LANGUAGE || "en_US" },
            components: [{
              type: "body",
              parameters: [
                { type: "text", text: number },
                { type: "text", text: gifts[number] }
              ]
            }]
          }
        })
      });
      if (!r.ok) throw new Error(`WhatsApp provider returned ${r.status}`);
    })().catch(e => errors.push(`WhatsApp: ${e.message}`)));
  } else {
    errors.push("WhatsApp is not configured");
  }

  await Promise.all(tasks);
  if (errors.length) {
    console.error("Gift notification setup:", errors.join("; "));
    return { statusCode: 502, headers, body: JSON.stringify({ error: "One or more notifications are not configured or could not be sent." }) };
  }
  return { statusCode: 200, headers, body: JSON.stringify({ ok: true }) };
};