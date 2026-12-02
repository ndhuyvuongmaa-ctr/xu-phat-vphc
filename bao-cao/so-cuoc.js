// XP-R5-2 — Đếm "Số cuộc kiểm tra" của kỳ từ bảng Phụ lục 2 (cuoc_kiem_tra). Module thuần, không chạm CSDL/giao diện.
// Quy tắc (QUY_TAC.bat_dau, mặc định): cuộc kiểm tra thuộc kỳ khi NGÀY BẮT ĐẦU thực hiện nằm trong [ky.tu, ky.den] (biên đầu/cuối tính);
// cuộc đã huỷ không tính; mỗi cuộc chỉ vào MỘT kỳ (không bị đếm hai lần khi kéo dài qua kỳ).
// QUY_TAC.giao_nhau: tính mọi cuộc có khoảng [bắt đầu, kết thúc] giao với kỳ — chỉ dùng nếu người duyệt yêu cầu.
export const QUY_TAC = { bat_dau: 'bat_dau', giao_nhau: 'giao_nhau' };

import { thuTuDonVi } from '../don-vi-ra-qd.js';

const ngay = (s) => String(s ?? '').slice(0, 10);

/** Danh sách cuộc (chưa huỷ) thuộc kỳ, theo thứ tự thu_tu rồi ngày bắt đầu. */
export function cuocTrongKy(dsCuoc, ky, { quyTac = QUY_TAC.bat_dau } = {}) {
  return (dsCuoc || [])
    .filter((c) => c && c.trang_thai !== 'huy' && ngay(c.ngay_bat_dau))
    .filter((c) => {
      const bd = ngay(c.ngay_bat_dau);
      if (quyTac === QUY_TAC.giao_nhau) { const kt = ngay(c.ngay_ket_thuc) || bd; return bd <= ky.den && kt >= ky.tu; }
      return bd >= ky.tu && bd <= ky.den;
    })
    .sort((a, b) => thuTuDonVi(a.don_vi) - thuTuDonVi(b.don_vi) || (a.thu_tu ?? 0) - (b.thu_tu ?? 0) || ngay(a.ngay_bat_dau).localeCompare(ngay(b.ngay_bat_dau)));   // XP-R5-3: DAD trước rồi các đại diện
}

/**
 * @param {object[]} dsCuoc  dòng cuoc_kiem_tra
 * @param {{tu:string,den:string}} ky
 * @param {{quyTac?:string, ghiDe?:number|null}} opt  ghiDe = số người duyệt tự nhập (phu_luc_ky muc so_cuoc_kiem_tra), có thì đè số đếm
 * @returns {{so:number, tu_dong:number, ghi_de:boolean, ds:object[]}}
 */
export function demCuocKiemTra(dsCuoc, ky, opt = {}) {
  const ds = cuocTrongKy(dsCuoc, ky, opt);
  // R5-F5: chỉ nhận số nguyên >= 0; âm / thập phân / chữ → dùng số đếm
  const g = opt.ghiDe;
  const coGhiDe = g !== undefined && g !== null && String(g).trim() !== '' && Number.isInteger(Number(g)) && Number(g) >= 0;
  return { so: coGhiDe ? Number(opt.ghiDe) : ds.length, tu_dong: ds.length, ghi_de: coGhiDe, ds };
}
