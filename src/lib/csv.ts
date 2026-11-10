/** แปลงข้อความ CSV/TSV (จาก Google Sheets) เป็นตาราง รองรับเครื่องหมายคำพูด ขึ้นบรรทัดใหม่ในช่อง และ BOM */
export function parseTable(input: string): string[][] {
  const text = input.replace(/^﻿/, "");
  const first = text.split(/\r?\n/, 1)[0] ?? "";
  const tabs = (first.match(/\t/g) ?? []).length;
  const commas = (first.match(/,/g) ?? []).length;
  const delim = tabs > commas ? "\t" : ",";

  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let quoted = false;
  const pushRow = () => {
    row.push(cur); cur = "";
    if (row.some((x) => x.trim() !== "")) rows.push(row);
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else quoted = false; }
      else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === delim) { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; pushRow(); }
    else cur += c;
  }
  if (cur !== "" || row.length) pushRow();
  return rows;
}

/** ล้างอักขระที่มองไม่เห็น (zero-width space/joiner, BOM, soft hyphen) และแปลงช่องว่างพิเศษเป็นช่องว่างธรรมดา แล้วตัดหัวท้าย — ไฟล์จาก Google Form/Excel มักมีติดมาทำให้อีเมลไม่ผ่าน */
export const cleanText = (v: string) => v.replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, "").replace(/[\u00A0\u2007\u202F]/g, " ").trim();
