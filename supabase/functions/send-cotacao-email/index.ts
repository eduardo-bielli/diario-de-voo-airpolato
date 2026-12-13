/* ============================================================
   send-cotacao-email — avisa os pilotos de uma nova cotação
   e o solicitante quando um piloto responde.

   Provedor e remetente vêm dos secrets (mesmos da send-flight-email):
     RESEND_API_KEY → Resend (preferido)
     senão KEPLARS_API_KEY → Keplars
     EMAIL_FROM / EMAIL_FROM_NAME → remetente
   ============================================================ */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(obj: unknown, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

function esc(v: unknown) {
  return String(v ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[m] as string));
}

function money(v: unknown) {
  const n = Number(v) || 0;
  const fixed = Math.abs(n).toFixed(2).split(".");
  const inteiro = fixed[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return (n < 0 ? "-" : "") + "R$ " + inteiro + "," + fixed[1];
}

function fmtData(iso: string) {
  if (!iso) return "—";
  const p = String(iso).slice(0, 10).split("-");
  return p.length === 3 ? p[2] + "/" + p[1] + "/" + p[0] : String(iso);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const token = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  if (!token) return json({ error: "Missing token" }, 401);

  const sb = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("APP_SECRET_KEY")!,
  );
  const { data: { user }, error: authErr } = await sb.auth.getUser(token);
  if (authErr || !user) return json({ error: "Invalid token" }, 401);

  const RESEND_KEY = Deno.env.get("RESEND_API_KEY");
  const KEPLARS_KEY = Deno.env.get("KEPLARS_API_KEY");
  const FROM_EMAIL = Deno.env.get("EMAIL_FROM") || "air-polato@outlook.com.br";
  const FROM_NAME = Deno.env.get("EMAIL_FROM_NAME") || "Air Polato";
  const PROVEDOR = RESEND_KEY ? "resend" : (KEPLARS_KEY ? "keplars" : null);
  if (!PROVEDOR) return json({ error: "Configure RESEND_API_KEY ou KEPLARS_API_KEY" }, 500);

  let body: any;
  try { body = await req.json(); } catch { return json({ error: "JSON inválido" }, 400); }

  const {
    tipo = "nova",
    cotacao = {},
    empresa = {},
    destinatarios = [],
    link = "",
  } = body || {};

  if (!Array.isArray(destinatarios) || !destinatarios.length) {
    return json({ error: "Faltam destinatários" }, 400);
  }
  if (!cotacao || (!cotacao.origem_label && !cotacao.destino_label)) {
    return json({ error: "Faltam dados da cotação" }, 400);
  }

  /* ---- Logo: URL pública (preferida) ou base64 ---- */
  const logoRaw = typeof empresa.logo_url === "string" ? empresa.logo_url.trim() : "";
  let LOGO_URL = /^https:\/\//i.test(logoRaw) ? logoRaw : null;
  if (LOGO_URL) {
    try {
      const head = await fetch(LOGO_URL, { method: "HEAD" });
      if (!head.ok) LOGO_URL = null;
    } catch { LOGO_URL = null; }
  }
  const LOGO_B64 = (empresa.logo_b64 && empresa.logo_mime)
    ? { b64: String(empresa.logo_b64), mime: String(empresa.logo_mime) }
    : null;
  const LOGO_EXT = LOGO_B64 ? (LOGO_B64.mime.split("/")[1] || "png").replace("svg+xml", "svg") : "png";
  const LOGO_SRC = LOGO_URL
    ? LOGO_URL
    : (LOGO_B64 ? (PROVEDOR === "resend" ? "cid:logo" : "data:" + LOGO_B64.mime + ";base64," + LOGO_B64.b64) : null);
  const LOGO_ATTACHMENTS = (!LOGO_URL && LOGO_B64 && PROVEDOR === "resend")
    ? [{ filename: "logo." + LOGO_EXT, content: LOGO_B64.b64, content_id: "logo" }]
    : undefined;

  const html = montarHTML({ tipo, cotacao, empresa, link, LOGO_SRC });
  const assunto = montarAssunto({ tipo, cotacao });

  let enviados = 0, falhas = 0, primeiroErro: string | null = null;

  for (const dest of destinatarios) {
    if (!dest?.email || !String(dest.email).includes("@")) { falhas++; continue; }
    const pessoal = html.replace(/__NOME_DEST__/g, esc(dest.nome || ""));
    const res = PROVEDOR === "resend"
      ? await enviarViaResend(RESEND_KEY!, {
          from_name: FROM_NAME, from_email: FROM_EMAIL,
          to_email: dest.email, to_name: dest.nome || "",
          subject: assunto, html: pessoal, attachments: LOGO_ATTACHMENTS,
        })
      : await enviarViaKeplars(KEPLARS_KEY!, {
          from_name: FROM_NAME, from_email: FROM_EMAIL,
          to_email: dest.email, to_name: dest.nome || "",
          subject: assunto, html: pessoal,
        });
    if (res.ok) enviados++;
    else { falhas++; primeiroErro = primeiroErro || res.err || "erro"; }
  }

  return json({ ok: falhas === 0, enviados, falhas, primeiroErro });
});

/* ============ provedores ============ */

async function enviarViaResend(apiKey: string, o: any) {
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": "Bearer " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: o.from_name ? (o.from_name + " <" + o.from_email + ">") : o.from_email,
        to: [o.to_email],
        subject: o.subject,
        html: o.html,
        ...(o.attachments && o.attachments.length ? { attachments: o.attachments } : {}),
      }),
    });
    const txt = await r.text();
    if (!r.ok) return { ok: false, err: "Resend " + r.status + ": " + txt.slice(0, 200) };
    return { ok: true };
  } catch (e: any) {
    return { ok: false, err: String(e?.message || e) };
  }
}

async function enviarViaKeplars(apiKey: string, o: any) {
  try {
    const limpo = String(o.html || "").replace(/<img[^>]*src="cid:logo"[^>]*>/gi, "");
    const r = await fetch("https://api.keplars.com/api/v1/send-email/instant", {
      method: "POST",
      headers: { "Authorization": "Bearer " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: o.from_email,
        from_name: o.from_name,
        to: [o.to_email],
        subject: o.subject,
        body: limpo,
        is_html: true,
      }),
    });
    const txt = await r.text();
    if (!r.ok) return { ok: false, err: "Keplars " + r.status + ": " + txt.slice(0, 200) };
    return { ok: true };
  } catch (e: any) {
    return { ok: false, err: String(e?.message || e) };
  }
}

/* ============ conteúdo ============ */

function montarAssunto({ tipo, cotacao }: any) {
  const rota = (cotacao.origem_label || "—") + " → " + (cotacao.destino_label || "—");
  const data = fmtData(cotacao.data_ida);
  if (tipo === "resposta") {
    const valor = cotacao?.resposta?.valor ? money(cotacao.resposta.valor) : "";
    return "Cotação respondida: " + rota + (valor ? " — " + valor : "");
  }
  return "Nova cotação: " + rota + (data !== "—" ? " · " + data : "");
}

/* Escurece um hex: factor 0 = preto, 1 = original */
function escurecer(hex: string, factor: number) {
  const h = String(hex || "").trim();
  if (!/^#[0-9a-fA-F]{6}$/.test(h)) return h;
  const f = Math.max(0, Math.min(1, Number(factor)));
  const canais = [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * f));
  return "#" + canais.map(c => c.toString(16).padStart(2, "0")).join("");
}

function montarHTML({ tipo, cotacao, empresa, link, LOGO_SRC }: any) {
  const cor1 = String(empresa.cor1 || "#1e293b");
  /* Botão um pouco mais escuro que o header para destacar no cartão branco */
  const corBotao = escurecer(cor1, 0.82);
  const nomeEmp = esc(empresa.nome || "Air Polato");
  const resposta = cotacao.resposta || null;
  const titulo = tipo === "resposta" ? "Cotação respondida" : "Nova cotação de voo";
  const intro = tipo === "resposta"
    ? "Um piloto respondeu a sua cotação. Confira o valor estimado abaixo."
    : "Existe uma cotação de voo em andamento aguardando resposta.";

  const marcaHTML = LOGO_SRC
    ? `<img src="${esc(LOGO_SRC)}" alt="${nomeEmp}" style="max-height:56px;max-width:190px;display:block;border:0;outline:none" />`
    : `<span style="font-size:18px;font-weight:800;color:#ffffff">${nomeEmp}</span>`;

  const linhaKV = (rotulo: string, valor: string) =>
    `<td style="padding:6px 12px 6px 0;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:.04em;vertical-align:top;white-space:nowrap">${rotulo}</td>`
    + `<td style="padding:6px 0;font-size:14px;color:#0f172a;font-weight:600">${valor}</td>`;

  const volta = cotacao.data_volta
    ? fmtData(cotacao.data_volta) + (cotacao.hora_volta ? " " + esc(cotacao.hora_volta) : "")
    : "—";

  const celTempo = (rotulo: string, valor: string) =>
    `<td width="50%" style="padding:0 6px;vertical-align:top">
       <div style="font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:.05em">${rotulo}</div>
       <div style="font-size:17px;font-weight:800;color:#0f172a;margin-top:3px;font-variant-numeric:tabular-nums">${esc(valor)} <span style="font-size:11px;font-weight:600;color:#64748b">(estimado)</span></div>
     </td>`;

  const blocoTempos = (resposta && (resposta.tempo_ida || resposta.tempo_volta))
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:12px">
         <tr>
           ${resposta.tempo_ida ? celTempo("Tempo total Ida", resposta.tempo_ida) : ""}
           ${resposta.tempo_volta ? celTempo("Tempo total Volta", resposta.tempo_volta) : ""}
         </tr>
       </table>`
    : "";

  const blocoValor = resposta
    ? `<tr><td colspan="3" style="padding:14px 0 0">
         <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;border-radius:10px">
           <tr><td style="padding:14px 16px">
             ${blocoTempos}
             <div style="font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:.05em">Valor estimado (ida e volta)</div>
${money(resposta.valor)}</div>
             ${resposta.validade ? `<div style="font-size:12px;color:#475569;margin-top:4px">Proposta válida até ${fmtData(resposta.validade)}</div>` : ""}
             ${resposta.obs ? `<div style="font-size:12px;color:#475569;margin-top:8px">Obs.: ${esc(resposta.obs)}</div>` : ""}
             <div style="font-size:12px;color:#64748b;margin-top:8px">Respondido por <strong>${esc(resposta.piloto_nome || "Piloto")}</strong></div>
           </td></tr>
         </table>
       </td></tr>`
    : `<tr><td colspan="3" style="padding:14px 0 0">
         <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff7ed;border-radius:10px">
           <tr><td style="padding:14px 16px">
             <div style="font-size:11px;color:#9a3412;text-transform:uppercase;letter-spacing:.05em">Valor estimado</div>
             <div style="font-size:16px;font-weight:800;color:#9a3412;margin-top:4px">Aguardando atualização</div>
           </td></tr>
         </table>
       </td></tr>`;

  const botao = link
    ? `<tr><td colspan="3" align="center" style="padding:22px 0 4px">
         <a href="${esc(link)}" style="display:inline-block;background:${esc(corBotao)};color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:8px">Abrir cotação</a>
       </td></tr>`
    : "";

  return `<!doctype html>
<html><body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:24px 12px">
 <tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 6px 24px rgba(15,23,42,.08)">
    <tr><td style="background:${esc(cor1)};padding:20px 24px">${marcaHTML}</td></tr>
    <tr><td style="padding:24px">
      <div style="font-size:12px;font-weight:800;color:#2563eb;text-transform:uppercase;letter-spacing:.08em">${titulo}</div>
      <p style="margin:10px 0 0;font-size:14px;line-height:1.6;color:#334155">Olá, <strong>__NOME_DEST__</strong>! ${intro}</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px">
        <tr>
          <td width="50%" style="padding:10px 12px;background:#f8fafc;border-radius:8px">
            <div style="font-size:10px;color:#64748b;text-transform:uppercase;letter-spacing:.05em">Origem</div>
            <div style="font-size:15px;font-weight:700;color:#0f172a;margin-top:2px">${esc(cotacao.origem_label || "—")}</div>
            ${cotacao.origem_icao ? `<div style="font-size:11px;color:#64748b;margin-top:2px">${esc(cotacao.origem_icao)}</div>` : ""}
          </td>
          <td width="16" align="center" style="font-size:16px;color:#94a3b8">→</td>
          <td width="50%" style="padding:10px 12px;background:#f8fafc;border-radius:8px">
            <div style="font-size:10px;color:#64748b;text-transform:uppercase;letter-spacing:.05em">Destino</div>
            <div style="font-size:15px;font-weight:700;color:#0f172a;margin-top:2px">${esc(cotacao.destino_label || "—")}</div>
            ${cotacao.destino_icao ? `<div style="font-size:11px;color:#64748b;margin-top:2px">${esc(cotacao.destino_icao)}</div>` : ""}
          </td>
        </tr>
        <tr><td colspan="3" style="padding-top:14px">
          <table role="presentation" cellpadding="0" cellspacing="0">
            <tr>${linhaKV("Ida", fmtData(cotacao.data_ida) + (cotacao.hora_ida ? " " + esc(cotacao.hora_ida) : ""))}</tr>
            <tr>${linhaKV("Volta", volta)}</tr>
            <tr>${linhaKV("Passageiros", esc(cotacao.pax || 1))}</tr>
            <tr>${linhaKV("Solicitante", esc(cotacao.solicitante_nome || "—"))}</tr>
            ${cotacao.obs ? `<tr>${linhaKV("Observações", esc(cotacao.obs))}</tr>` : ""}
          </table>
        </td></tr>
        ${blocoValor}
        ${botao}
      </table>
      <p style="margin:18px 0 0;font-size:11px;line-height:1.6;color:#94a3b8">Email enviado automaticamente por ${nomeEmp}. Dúvidas? Fale com o administrador.</p>
    </td></tr>
  </table>
 </td></tr>
</table>
</body></html>`;
}
