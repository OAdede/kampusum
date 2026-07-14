import "server-only";

const BREVO_EMAIL_ENDPOINT = "https://api.brevo.com/v3/smtp/email";

export function isAcademicEmailDeliveryConfigured(): boolean {
  return Boolean(
    process.env.ACADEMIC_EMAIL_ENABLED === "true" &&
      process.env.BREVO_API_KEY?.trim() &&
      process.env.EMAIL_FROM?.trim(),
  );
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

async function readProviderError(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as { code?: unknown; message?: unknown };
    const code = typeof payload.code === "string" ? payload.code : "unknown_error";
    const message = typeof payload.message === "string" ? payload.message : "No message returned";
    return `${code}: ${message}`;
  } catch {
    return `HTTP ${response.status}`;
  }
}

export async function sendAcademicEmailVerification(options: {
  to: string;
  verificationUrl: string;
  idempotencyKey: string;
}) {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const senderEmail = process.env.EMAIL_FROM?.trim();
  const senderName = process.env.EMAIL_FROM_NAME?.trim() || "Kampüsüm";

  if (!apiKey) throw new Error("BREVO_API_KEY is not configured.");
  if (!senderEmail) throw new Error("EMAIL_FROM is not configured.");

  const safeUrl = escapeHtml(options.verificationUrl);
  const response = await fetch(BREVO_EMAIL_ENDPOINT, {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      to: [{ email: options.to }],
      subject: "Kampüsüm akademik e-posta doğrulaması",
      textContent: `Akademik e-posta adresini doğrulamak için bu bağlantıyı aç: ${options.verificationUrl}\n\nBağlantı 30 dakika geçerlidir. Bu isteği sen yapmadıysan e-postayı yok sayabilirsin.`,
      htmlContent: `
        <div style="background:#f5f7fb;padding:32px 16px;font-family:Arial,sans-serif;color:#13213c">
          <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #dfe5ef;border-radius:20px;padding:32px">
            <p style="margin:0 0 8px;color:#2457d6;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase">Kampüsüm</p>
            <h1 style="margin:0 0 16px;font-size:24px">Akademik e-postanı doğrula</h1>
            <p style="margin:0 0 24px;line-height:1.6;color:#5e6b83">Bu bağlantı, erişebildiğin <strong>.edu.tr</strong> uzantılı adresi doğrular. Üniversite ve rol seçimin kullanıcı beyanı olarak kalır.</p>
            <a href="${safeUrl}" style="display:inline-block;border-radius:12px;background:#2457d6;color:#ffffff;padding:13px 20px;text-decoration:none;font-weight:700">E-postamı doğrula</a>
            <p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#7b879c">Bağlantı 30 dakika geçerlidir. Bu isteği sen yapmadıysan e-postayı yok sayabilirsin.</p>
          </div>
        </div>
      `,
      headers: { "X-Kampusum-Request": options.idempotencyKey },
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Brevo rejected the verification email: ${await readProviderError(response)}`);
  }
}
