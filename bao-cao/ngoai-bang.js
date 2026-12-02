// XP-R5-2 — Dựng phần "ngoài xử phạt" của báo cáo tháng (Phụ lục 1, 2, số cuộc kiểm tra, đề cương tiếp công dân) từ BẢNG dữ liệu mới
// (kh_kiem_tra, cuoc_kiem_tra, phu_luc_ky). Phần nào bảng mới chưa có thì dùng dữ liệu cũ (bao_cao_ngoai) để không mất số liệu đã nhập.
import { demCuocKiemTra, QUY_TAC } from './so-cuoc.js';
import { thuTuDonVi, maGhiChuDonVi } from '../don-vi-ra-qd.js';

const ngay10 = (s) => String(s ?? '').slice(0, 10);
const dmy = (s) => { const t = ngay10(s); return t ? `${t.slice(8, 10)}/${t.slice(5, 7)}/${t.slice(0, 4)}` : ''; };
const co = (x) => String(x ?? '').trim() !== '';
// XP-R5-3: gộp dòng của mọi đơn vị — xếp theo thứ tự đơn vị (DAD trước, rồi các đại diện) rồi thu_tu; dòng không gắn đơn vị (nhập chung / dữ liệu cũ) đứng đầu
const sapXep = (a, b) => thuTuDonVi(a.don_vi) - thuTuDonVi(b.don_vi) || (a.thu_tu ?? 0) - (b.thu_tu ?? 0);
/** Cột Ghi chú: trống → mã đơn vị (phòng → DAD); có chữ → "DAD — <ghi chú>"; dòng không gắn đơn vị giữ nguyên. */
export const ghiChuTheoDonVi = (r) => { const m = maGhiChuDonVi(r.don_vi); const g = String(r.ghi_chu ?? '').trim(); return !m ? (r.ghi_chu ?? '') : g ? `${m} — ${g}` : m; };

/** Thời gian thực hiện của một cuộc: "dd/mm/yyyy" hoặc "dd/mm/yyyy – dd/mm/yyyy". */
export function thoiGianThucHien(c) {
  const bd = dmy(c.ngay_bat_dau), kt = dmy(c.ngay_ket_thuc);
  return kt && kt !== bd ? `${bd} – ${kt}` : bd;
}

/** Hàng Phụ lục 1 của năm kế hoạch (không tính dòng huỷ): [nội dung, đối tượng, thời gian dự kiến, ghi chú]. */
export function hangPhuLuc1(dsKH, nam) {
  return (dsKH || []).filter((r) => r.trang_thai !== 'huy' && Number(r.nam) === Number(nam)).sort(sapXep)
    .map((r) => [r.noi_dung, r.doi_tuong ?? '', r.thoi_gian_du_kien ?? '', ghiChuTheoDonVi(r)]);
}

/** Hàng Phụ lục 2: [nội dung, đối tượng, thời gian thực hiện, thời gian theo kế hoạch (tự lấy từ dòng KH liên kết), ghi chú]. */
export function hangPhuLuc2(dsCuoc, dsKH, ky, opt) {
  const kh = new Map((dsKH || []).map((r) => [r.id, r]));
  return demCuocKiemTra(dsCuoc, ky, opt).ds.map((c) => [c.noi_dung, c.doi_tuong ?? '', thoiGianThucHien(c),
    co(c.thoi_gian_ke_hoach) ? c.thoi_gian_ke_hoach : (kh.get(c.kh_id)?.thoi_gian_du_kien ?? ''), ghiChuTheoDonVi(c)]);
}

/** Lấy mục theo kỳ (phu_luc_ky) cho đúng kỳ ky. */
export const mucKy = (dsKy, ky, muc, donVi = null) => (dsKy || []).find((r) => ngay10(r.ky_tu) === ky.tu && ngay10(r.ky_den) === ky.den && r.muc === muc && (r.don_vi ?? null) === donVi) || null;
/** Các dòng theo kỳ của TỪNG đơn vị (don_vi khác null) cho một mục. */
export const mucKyCacDonVi = (dsKy, ky, muc) => (dsKy || []).filter((r) => ngay10(r.ky_tu) === ky.tu && ngay10(r.ky_den) === ky.den && r.muc === muc && r.don_vi).sort((a, b) => thuTuDonVi(a.don_vi) - thuTuDonVi(b.don_vi));
/** Tổng số đơn các đơn vị đã nhập trong kỳ. */
export const tongSoDon = (dsKy, ky) => mucKyCacDonVi(dsKy, ky, 'tiep_nhan_don').reduce((t, r) => t + (Number(r.so) || 0), 0);
/** Chữ ghép sẵn từ các đơn vị: "CXR: …; HUI: …" (bỏ đơn vị ghi "Không") — bản JS của ghep_de_cuong_phu_luc để xem trước/thử. */
export function ghepChuDeCuong(dsKy, ky, muc) {
  return mucKyCacDonVi(dsKy, ky, muc).filter((r) => co(r.noi_dung) && !/^(không|khong)$/i.test(String(r.noi_dung).trim().replace(/[.\s]+$/g, '')))
    .map((r) => `${r.don_vi}: ${String(r.noi_dung).trim()}`).join('; ');
}

/**
 * Văn bản đề cương tiếp công dân (thay cả khối "1. … 2. …" trong mẫu Word).
 * Chưa lưu gì → null (để bản xuất giữ khung mẫu "Không"). Đã lưu mà trống → "Không.".
 */
export function vanBanTiepDan(dsKy, ky) {
  // bản TỔNG HỢP (don_vi null) cho chữ; số đơn = ô tổng hợp nếu người duyệt đã đè, không thì cộng các đơn vị
  const m1 = mucKy(dsKy, ky, 'tiep_cong_dan'), m2 = mucKy(dsKy, ky, 'tiep_nhan_don');
  const coDonVi = mucKyCacDonVi(dsKy, ky, 'tiep_cong_dan').length + mucKyCacDonVi(dsKy, ky, 'tiep_nhan_don').length > 0;
  if (!m1 && !m2 && !coDonVi) return null;
  const kyNhan = /^(Tháng|Quý|Năm)\b/.test(ky.nhan || '') ? ky.nhan.charAt(0).toLowerCase() + ky.nhan.slice(1) : `kỳ ${ky.nhan || `${dmy(ky.tu)} – ${dmy(ky.den)}`}`;
  const so = m2?.so !== null && m2?.so !== undefined ? m2.so : (mucKyCacDonVi(dsKy, ky, 'tiep_nhan_don').length ? tongSoDon(dsKy, ky) : null);
  const dong = ['1. Công tác tiếp công dân', co(m1?.noi_dung) ? String(m1.noi_dung).trim() : 'Không.', '2. Tiếp nhận, phân loại và xử lý đơn'];
  if (so === null || so === undefined || Number(so) === 0) dong.push(`Trong ${kyNhan} (từ ngày ${dmy(ky.tu)} - ${dmy(ky.den)}), Cảng vụ HKMT không tiếp nhận đơn phản ánh nào.`);
  else dong.push(`Trong ${kyNhan} (từ ngày ${dmy(ky.tu)} - ${dmy(ky.den)}), Cảng vụ HKMT tiếp nhận được ${so} đơn phản ánh. Cụ thể như sau:`);
  if (co(m2?.noi_dung)) dong.push(String(m2.noi_dung).trim()); else if (so !== null && so !== undefined && Number(so) > 0) dong.push('Không.'); else dong.push('Không.');
  return dong.join('\n');
}

/**
 * Gộp thành đối tượng `ngoai` cho trang xem trước + xuất Word.
 * @param {{kh:object[], cuoc:object[], ky_cu:object[], cu?:object}} nguon  cu = ngoai từ bao_cao_ngoai (dữ liệu hộp chữ cũ)
 */
export function dungNgoai({ kh, cuoc, phuLucKy, cu = {} }, ky, { quyTac = QUY_TAC.bat_dau } = {}) {
  const nam = Number(String(ky.den).slice(0, 4));
  const ngoai = { ...cu };
  const p1 = hangPhuLuc1(kh, nam);
  if (p1.length) ngoai.phu_luc_1 = { hang: p1 };
  const p2 = hangPhuLuc2(cuoc, kh, ky, { quyTac });
  if (p2.length) ngoai.phu_luc_2 = { hang: p2 };
  const ghiDe = mucKy(phuLucKy, ky, 'so_cuoc_kiem_tra')?.so;
  const dem = demCuocKiemTra(cuoc, ky, { quyTac, ghiDe });
  if (dem.ghi_de || dem.tu_dong > 0) ngoai.so_cuoc_kiem_tra = { so: dem.so };
  const vb = vanBanTiepDan(phuLucKy, ky);
  if (vb) ngoai.tiep_dan = { van_ban: vb };
  return { ngoai, dem };
}
