import { jsPDF } from "jspdf";
import { applyUserDetailsToLetter } from "./civic";
import type { UserDetails } from "./types";

export function downloadComplaintPdf(
  letterText: string,
  subject: string,
  userDetails: UserDetails
): void {
  const finalLetter = applyUserDetailsToLetter(letterText, userDetails);
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const maxWidth = pageWidth - margin * 2;
  let y = 22;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(30, 41, 59);
  doc.text("CITIZEN CIVIC COMPLAINT LETTER", margin, y);

  y += 4;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(margin, y, pageWidth - margin, y);
  y += 10;

  doc.setFont("times", "normal");
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);

  const paragraphs = finalLetter.split("\n");
  for (const paragraph of paragraphs) {
    const trimmed = paragraph.trim();
    if (!trimmed) {
      y += 4;
      continue;
    }

    const isBoldLine = /^(To,|To:|Subject:|Yours sincerely,)/i.test(trimmed);
    doc.setFont("times", isBoldLine ? "bold" : "normal");

    const lines = doc.splitTextToSize(trimmed, maxWidth) as string[];
    for (const line of lines) {
      if (y > pageHeight - 22) {
        doc.addPage();
        y = 22;
      }
      doc.text(line, margin, y);
      y += 6;
    }
  }

  const safeSlug = subject
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `voicevent-${safeSlug || "complaint"}-${dateStamp}.pdf`;
  doc.save(filename);
}
