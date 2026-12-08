// XP-S2 — Kỳ báo cáo. Module thuần (không gọi mạng, không phụ thuộc Node/DOM) — chạy được ở trình duyệt và Node.
// Kỳ do người duyệt (pháp chế) tự chọn: từ ngày–đến ngày, hoặc chọn nhanh tháng/quý/năm.
// Mốc ngày đầu kỳ là THAM SỐ (mặc định 10: tháng 10/2026 = 10/9/2026 → 09/10/2026 theo báo cáo mẫu), không phải hằng số pháp lý.

/** Chuẩn hoá về 'YYYY-MM-DD' (chuỗi ISO, so sánh được theo thứ tự chữ). Chấp nhận Date (kiểu PGlite trả về UTC). */
export function ngayISO(v) {
  if (v === null || v === undefined || v === '') return null;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).slice(0, 10);
}

const pad = (n) => String(n).padStart(2, '0');
const tuUTC = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

/** 'dd/mm/yyyy' */
export function ngayVN(iso) {
  const s = ngayISO(iso);
  return s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '';
}

/** Kiểu ghi trong báo cáo mẫu: ngày 2 chữ số, tháng KHÔNG đệm số 0 — vd '09/9/2026'. */
export function ngayVNBaoCao(iso) {
  const s = ngayISO(iso);
  return s ? `${s.slice(8, 10)}/${Number(s.slice(5, 7))}/${s.slice(0, 4)}` : '';
}

/** Kỳ tự chọn từ ngày – đến ngày (bao gồm cả hai đầu). */
export function taoKy(tu, den, nhan) {
  const a = ngayISO(tu);
  const b = ngayISO(den);
  if (!a || !b) throw new Error('Kỳ báo cáo thiếu ngày bắt đầu hoặc kết thúc');
  if (a > b) throw new Error('Kỳ báo cáo có ngày bắt đầu sau ngày kết thúc');
  return { tu: a, den: b, nhan: nhan || `${ngayVN(a)} – ${ngayVN(b)}` };
}

/** Tháng t của năm n. Mặc định ngayDauKy=10: tháng 10/2026 = 10/9/2026 → 09/10/2026. ngayDauKy=1: tháng lịch. */
export function kyThang(nam, thang, { ngayDauKy = 10 } = {}) {
  // ngayDauKy = 1 là tháng lịch (1 → cuối tháng t); lớn hơn 1 thì kỳ bắt đầu từ ngày đó của THÁNG TRƯỚC
  const lui = ngayDauKy === 1 ? 1 : 2;
  const tu = new Date(Date.UTC(nam, thang - lui, ngayDauKy));
  const den = new Date(Date.UTC(nam, thang - lui + 1, ngayDauKy - 1));
  return taoKy(tuUTC(tu), tuUTC(den), `Tháng ${thang}/${nam}`);
}

/** Khoảng CÙNG ĐỘ DÀI ngay trước khoảng ky (XP-TH1: "so với kỳ trước" của khoảng tự chọn). */
export function kyLienTruoc(ky) {
  const so = (s) => Date.parse(`${s}T00:00:00Z`) / 86400000;
  const ngay = (n) => new Date(n * 86400000).toISOString().slice(0, 10);
  const dai = so(ky.den) - so(ky.tu) + 1;
  return taoKy(ngay(so(ky.tu) - dai), ngay(so(ky.tu) - 1));
}

/** Quý q (1–4) của năm n: từ đầu kỳ của tháng đầu quý đến cuối kỳ của tháng cuối quý. */
export function kyQuy(nam, quy, opt = {}) {
  const dau = kyThang(nam, quy * 3 - 2, opt);
  const cuoi = kyThang(nam, quy * 3, opt);
  return taoKy(dau.tu, cuoi.den, `Quý ${['I', 'II', 'III', 'IV'][quy - 1]}/${nam}`);
}

/** Năm n: từ đầu kỳ tháng 1 đến cuối kỳ tháng 12. ngayDauKy=1 cho năm lịch. */
export function kyNam(nam, opt = {}) {
  const dau = kyThang(nam, 1, opt);
  const cuoi = kyThang(nam, 12, opt);
  return taoKy(dau.tu, cuoi.den, `Năm ${nam}`);
}

/** ngay (ISO) có nằm trong kỳ không. Ngày trống = không thuộc kỳ nào. */
export function trongKy(ngay, ky) {
  const d = ngayISO(ngay);
  return d !== null && d >= ky.tu && d <= ky.den;
}
