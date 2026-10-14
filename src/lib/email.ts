/** ทำอีเมลให้เป็นรูปมาตรฐานเพื่อจับคู่: Gmail ไม่สนจุดและ +tag ในชื่อผู้ใช้ */
export function emailKey(email: string): string {
  const [local = "", domain = ""] = email.trim().toLowerCase().split("@");
  if (domain === "gmail.com" || domain === "googlemail.com") {
    return `${local.split("+")[0].replace(/\./g, "")}@gmail.com`;
  }
  return `${local}@${domain}`;
}
