// Опционально. Нужен API-ключ Resend (resend.com, есть бесплатный план)
// В .env добавьте: RESEND_API_KEY=... и NOTIFY_EMAIL=owner@yourshop.com
// Затем раскомментируйте вызов sendOwnerNotification в apps.withdrawal.submit.jsx

export async function sendOwnerNotification({ shop, orderNumber, email, lastName }) {
  if (!process.env.RESEND_API_KEY || !process.env.NOTIFY_EMAIL) return;

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "Withdrawal App <onboarding@resend.dev>",
      to: process.env.NOTIFY_EMAIL,
      subject: `Новая заявка на возврат — заказ ${orderNumber}`,
      text: `Магазин: ${shop}\nЗаказ: ${orderNumber}\nEmail клиента: ${email}\nФамилия: ${lastName}`,
    }),
  });
}
