// XP-R6-B — Tính HẠN (Manifesto #9: hạn là TÍNH TOÁN, không lưu). Một hàm dùng chung giao diện + job mail (bản sao deploy/saoluu/han.mjs — giống từng chữ,
// có test đối chiếu) + bản SQL han_sap_den (migration 015) cho tra cứu; test đối chiếu JS ↔ SQL ↔ bản tham chiếu. KHÔNG có con số pháp lý ở đây.
// Loại hạn: { ten, tu_ngay (tên cột NGÀY của vụ), so_ngay, kieu: 'lich'|'lam_viec', nhac_truoc, xong_khi: [tên cột…], ap_dung: {chi_co_tien?, chi_da_ra_qd?}, dang_dung }.
// Ngày nghỉ: mảng 'YYYY-MM-DD'; T7, CN LUÔN nghỉ khi tính ngày làm việc. Ngày xuất phát KHÔNG tính (ngày thứ nhất là ngày sau).
const ISO = (d) => d.toISOString().slice(0, 10);
const D = (s) => new Date(`${s}T00:00:00Z`);
export const congNgay = (s, n) => ISO(new Date(D(s).getTime() + n * 86400000));
export const laNgayNghi = (s, nghi = []) => { const t = D(s).getUTCDay(); return t === 0 || t === 6 || nghi.includes(s); };
export const chenhNgay = (a, b) => Math.round((D(a).getTime() - D(b).getTime()) / 86400000);   // a - b

/** Hạn cuối: lịch = cộng đúng N ngày; làm việc = đếm N ngày làm việc kể từ ngày sau ngày xuất phát. */
export function hanCuoi(tu, soNgay, kieu, nghi = []) {
  if (!tu) return null;
  if (kieu === 'lich') return congNgay(tu, soNgay);
  let d = tu, dem = 0;
  while (dem < soNgay) { d = congNgay(d, 1); if (!laNgayNghi(d, nghi)) dem++; }
  return d;
}

/** Danh sách hạn còn hiệu lực của vụ tại ngày homNay: [{ loai, han, trang_thai: 'qua_han'|'sap_den', con }] (con âm = quá hạn). Rỗng = không nhắc gì. */
export function tinhHanVu(vu, dsLoai, nghi, homNay) {
  if (!vu || vu.trang_thai === 'da_huy' || vu.ban_goc_id) return [];
  const kq = [];
  for (const l of dsLoai || []) {
    if (!l.dang_dung || !l.tu_ngay || !(Number(l.so_ngay) >= 0) || l.so_ngay === null || l.so_ngay === undefined || l.so_ngay === '') continue;   // cấu hình trống/thiếu số ngày = không nhắc
    if ((l.xong_khi || []).some((c) => vu[c] !== null && vu[c] !== undefined && vu[c] !== '' && vu[c] !== false)) continue;
    const ap = l.ap_dung || {};
    if (ap.chi_co_tien && !(Number(vu.so_tien) > 0)) continue;
    if (ap.chi_da_ra_qd && !(vu.so_qd && String(vu.so_qd).trim())) continue;
    const goc = vu[l.tu_ngay]; if (!goc) continue;
    const han = hanCuoi(String(goc).slice(0, 10), Number(l.so_ngay), l.kieu, nghi);
    const con = chenhNgay(han, homNay);
    if (con < 0) kq.push({ loai: l.ten, han, trang_thai: 'qua_han', con });
    else if (con <= Number(l.nhac_truoc || 0)) kq.push({ loai: l.ten, han, trang_thai: 'sap_den', con });
  }
  return kq.sort((a, b) => (a.han < b.han ? -1 : a.han > b.han ? 1 : 0));
}

/** Hạn của cả danh sách vụ → dòng phẳng { ma_vu, don_vi, vu_id, loai, han, con, trang_thai }, xếp theo ngày hạn (quá hạn trước). */
export function danhSachHan(dsVu, dsLoai, nghi, homNay) {
  const kq = [];
  for (const v of dsVu || []) for (const x of tinhHanVu(v, dsLoai, nghi, homNay)) kq.push({ ma_vu: v.ma_vu, don_vi: v.don_vi, vu_id: v.id, ...x });
  return kq.sort((a, b) => (a.han < b.han ? -1 : a.han > b.han ? 1 : String(a.ma_vu).localeCompare(String(b.ma_vu))));
}
export const hanGanNhat = (dsHanCuaVu) => (dsHanCuaVu && dsHanCuaVu.length ? dsHanCuaVu[0] : null);
export const homNayISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Gợi ý TÊN 4 loại hạn (KHÔNG số ngày, chưa dùng — người duyệt tự nhập theo quy định hiện hành). */
export const GOI_Y_TEN_LOAI_HAN = ['Ra quyết định từ ngày lập biên bản', 'Giao quyết định', 'Tự nguyện thi hành', 'Cưỡng chế'];
