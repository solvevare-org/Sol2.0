export type ContactEmailDetails = {
  need: string;
  name?: string;
  business: string;
  location?: string;
  interestedService?: string;
  conversationSummary?: string;
  contact: string;
  submittedAt: Date;
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

export function createContactEmail(details: ContactEmailDetails) {
  const submittedAt = details.submittedAt.toISOString();
  const need = escapeHtml(details.need);
  const name = details.name ? escapeHtml(details.name) : "";
  const business = escapeHtml(details.business);
  const location = details.location ? escapeHtml(details.location) : "";
  const interestedService = details.interestedService
    ? escapeHtml(details.interestedService)
    : "";
  const conversationSummary = details.conversationSummary
    ? escapeHtml(details.conversationSummary)
    : "";
  const contact = escapeHtml(details.contact);

  const rows = [
    ["What they need", need],
    ...(name ? [["Name", name] as [string, string]] : []),
    ["Business", business],
    ...(location ? [["Business location", location] as [string, string]] : []),
    ...(interestedService
      ? [["Interested service", interestedService] as [string, string]]
      : []),
    ...(conversationSummary
      ? [["Conversation summary", conversationSummary] as [string, string]]
      : []),
    ["Preferred contact", contact],
    ["Submitted at (UTC)", escapeHtml(submittedAt)],
  ];

  return {
    subject: "New website inquiry from Solvevare chat",
    text: [
      "New website inquiry — Solvevare chat",
      "",
      `What they need:\n${details.need}`,
      ...(details.name ? [`Name:\n${details.name}`] : []),
      `Business:\n${details.business}`,
      ...(details.location ? [`Business location:\n${details.location}`] : []),
      ...(details.interestedService
        ? [`Interested service:\n${details.interestedService}`]
        : []),
      ...(details.conversationSummary
        ? [`Conversation summary:\n${details.conversationSummary}`]
        : []),
      `Preferred contact:\n${details.contact}`,
      `Submitted at (UTC): ${submittedAt}`,
    ].join("\n\n"),
    html: `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f5f5f7;font-family:Arial,Helvetica,sans-serif;color:#1d1d1f">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e5e5ea;border-radius:16px">
      <tr>
        <td style="padding:28px 30px 20px;border-bottom:1px solid #eeeeF0">
          <div style="font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#6e6e73">Solvevare</div>
          <h1 style="margin:10px 0 0;font-size:22px;line-height:1.3">New website inquiry</h1>
          <p style="margin:8px 0 0;font-size:14px;color:#6e6e73">Submitted through the website chat</p>
        </td>
      </tr>
      <tr>
        <td style="padding:8px 30px 24px">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            ${rows
              .map(
                ([label, value]) => `<tr>
              <th align="left" valign="top" style="width:155px;padding:16px 14px 16px 0;border-bottom:1px solid #eeeeF0;font-size:13px;font-weight:600;color:#6e6e73">${label}</th>
              <td valign="top" style="padding:16px 0;border-bottom:1px solid #eeeeF0;font-size:15px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere">${value}</td>
            </tr>`,
              )
              .join("")}
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,
  };
}
