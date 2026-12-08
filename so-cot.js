// XP-R2-6 — Cột của "Sổ theo dõi xử phạt VPHC" ĐÚNG thứ tự + nhóm tiêu đề 2 tầng như sổ chị Quỳnh đang dùng
// (work/Q XPVPHC/DATA1.xlsx: TT · BIÊN BẢN · QUYẾT ĐỊNH (Hình thức xử phạt: số tiền / tước quyền / khắc phục) ·
// THEO DÕI KẾT QUẢ THỰC HIỆN · GHI CHÚ), rồi các cột của hệ ở cuối. Dùng chung cho bảng Sổ trên web, xuất Excel "Sổ"
// và file mẫu nhập của đơn vị (R2-2). Mỗi cột: ma, nhom (tầng 1), nhom2 (tầng 2, chỉ "Hình thức xử phạt"), nhan,
// o (các ô của vụ cột này sửa được), hien(v) chữ hiển thị, so(v) giá trị số cho Excel (nếu có).
import { tenLinhVuc } from './linh-vuc.js';
import { tienVN, ngayVN } from './dom.js';
import { LOAI_DOI_TUONG, KET_QUA_VU, THI_HANH } from './truong.js';

const N_LOAI = Object.fromEntries(LOAI_DOI_TUONG), N_KQ = Object.fromEntries(KET_QUA_VU), N_TH = Object.fromEntries(THI_HANH);
const soNgay = (so, ngay) => [so, ngay ? `ngày ${ngayVN(ngay)}` : ''].filter(Boolean).join(' ');
const daNopPhat = (v) => (v.lan_nop || []).filter((l) => l.loai === 'tien_phat').reduce((t, l) => t + Number(l.so_tien || 0), 0);
const coNgay = (co, ngay) => (co ? `Có${ngay ? ` — ${ngayVN(ngay)}` : ''}` : '');

export const NHOM_BB = 'BIÊN BẢN VI PHẠM HÀNH CHÍNH';
export const NHOM_QD = 'QUYẾT ĐỊNH XỬ PHẠT VI PHẠM HÀNH CHÍNH';
export const NHOM_TD = 'THEO DÕI KẾT QUẢ THỰC HIỆN';
export const NHOM_HE = 'THÔNG TIN CỦA HỆ THỐNG';

/** Theo dõi kết quả phạt tiền: "x" khi đã thi hành xong (như sổ mẫu), kèm ngày / số đã nộp. */
function theoDoiTien(v) {
  if (!Number(v.so_tien)) return '';
  if (v.thi_hanh === 'da_xong') return `x${v.ngay_thi_hanh ? ` (${ngayVN(v.ngay_thi_hanh)})` : ''}`;
  const n = daNopPhat(v);
  return n ? `Đã nộp ${tienVN(n)} đ` : 'Chưa nộp';
}
const theoDoiKhac = (v, k) => (v[k] ? (v.thi_hanh === 'da_xong' ? 'x' : 'Chưa xong') : '');

export const COT = [
  { ma: 'tt', nhan: 'TT', co_dinh: true },
  { ma: 'don_vi_ra_qd', nhan: 'Đơn vị ban hành quyết định', co_dinh: true, o: ['don_vi_ra_qd'], hien: (v) => v.don_vi_ra_qd },
  { ma: 'so_ngay_bb', nhom: NHOM_BB, nhan: 'Số; ngày ban hành biên bản', o: ['so_bb', 'ngay_bb'], hien: (v) => soNgay(v.so_bb, v.ngay_bb) },
  { ma: 'nguoi_lap_bb', nhom: NHOM_BB, nhan: 'Họ tên, chức vụ người lập biên bản', o: ['nguoi_lap_bb'], hien: (v) => v.nguoi_lap_bb },
  { ma: 'ten_vi_pham', nhom: NHOM_BB, nhan: 'Tên tổ chức, cá nhân vi phạm', o: ['ten_vi_pham'], hien: (v) => v.ten_vi_pham },
  { ma: 'hanh_vi', nhom: NHOM_BB, nhan: 'Hành vi vi phạm', o: ['hanh_vi'], hien: (v) => v.hanh_vi, dai: true },
  { ma: 'linh_vuc', nhom: NHOM_BB, nhan: 'Lĩnh vực', o: ['linh_vuc'], hien: (v) => tenLinhVuc(v.linh_vuc) },
  { ma: 'so_ngay_qd', nhom: NHOM_QD, nhan: 'Số; ngày ban hành quyết định', o: ['so_qd', 'ngay_qd'], hien: (v) => soNgay(v.so_qd, v.ngay_qd) },
  { ma: 'nguoi_ra_qd', nhom: NHOM_QD, nhan: 'Họ tên chức vụ người ra quyết định', o: ['nguoi_ra_qd'], hien: (v) => v.nguoi_ra_qd },
  { ma: 'can_cu', nhom: NHOM_QD, nhan: 'Văn bản QPPL áp dụng để xử phạt', o: ['can_cu'], hien: (v) => v.can_cu, dai: true },
  { ma: 'so_tien', nhom: NHOM_QD, nhom2: 'Hình thức xử phạt', nhan: 'Số tiền', o: ['so_tien'], hien: (v) => (Number(v.so_tien) ? tienVN(v.so_tien) : ''), so: (v) => Number(v.so_tien) || 0, laSo: true },
  { ma: 'phat_bo_sung', nhom: NHOM_QD, nhom2: 'Hình thức xử phạt', nhan: 'Tước quyền sử dụng GP, CCHN', o: ['phat_bo_sung'], hien: (v) => v.phat_bo_sung },
  { ma: 'khac_phuc', nhom: NHOM_QD, nhom2: 'Hình thức xử phạt', nhan: 'Biện pháp khắc phục hậu quả', o: ['khac_phuc'], hien: (v) => v.khac_phuc },
  { ma: 'td_tien', nhom: NHOM_TD, nhan: 'Phạt tiền', o: ['thi_hanh', 'ngay_thi_hanh', 'lan_nop'], hien: theoDoiTien },
  { ma: 'td_bo_sung', nhom: NHOM_TD, nhan: 'Phạt bổ sung', hien: (v) => theoDoiKhac(v, 'phat_bo_sung') },
  { ma: 'td_khac_phuc', nhom: NHOM_TD, nhan: 'Khắc phục hậu quả', hien: (v) => theoDoiKhac(v, 'khac_phuc') },
  { ma: 'ghi_chu', nhan: 'GHI CHÚ', o: ['ghi_chu'], hien: (v) => v.ghi_chu },
  // ----- Cột của hệ (ở cuối) -----
  { ma: 'don_vi', nhom: NHOM_HE, nhan: 'Đơn vị', hien: (v) => v.don_vi },
  { ma: 'quoc_tich', nhom: NHOM_HE, nhan: 'Quốc tịch', o: ['quoc_tich'], hien: (v) => v.quoc_tich },
  { ma: 'hinh_thuc', nhom: NHOM_HE, nhan: 'Hình thức xử phạt chính', o: ['hinh_thuc'], hien: (v) => v.hinh_thuc },
  { ma: 'loai_doi_tuong', nhom: NHOM_HE, nhan: 'Loại đối tượng', o: ['loai_doi_tuong', 'loai_doi_tuong_khac'], hien: (v) => (v.loai_doi_tuong === 'khac' && v.loai_doi_tuong_khac ? `Khác: ${v.loai_doi_tuong_khac}` : N_LOAI[v.loai_doi_tuong] || '') },
  { ma: 'ket_qua_vu', nhom: NHOM_HE, nhan: 'Kết quả vụ', o: ['ket_qua_vu', 'ket_qua_khac', 'ket_qua_khac_cot'], hien: (v) => (v.ket_qua_vu === 'khac' && v.ket_qua_khac ? `Khác: ${v.ket_qua_khac}` : N_KQ[v.ket_qua_vu] || '') },
  { ma: 'ngay_giao_qd', nhom: NHOM_HE, nhan: 'Ngày giao quyết định', o: ['ngay_giao_qd'], hien: (v) => ngayVN(v.ngay_giao_qd) },
  { ma: 'thi_hanh', nhom: NHOM_HE, nhan: 'Tình trạng thi hành', o: ['thi_hanh', 'ngay_thi_hanh'], hien: (v) => [N_TH[v.thi_hanh] || '', v.ngay_thi_hanh ? ngayVN(v.ngay_thi_hanh) : ''].filter(Boolean).join(' — ') },
  { ma: 'da_nop', nhom: NHOM_HE, nhan: 'Đã nộp — tiền phạt (đồng)', hien: (v) => (daNopPhat(v) ? tienVN(daNopPhat(v)) : ''), so: daNopPhat, laSo: true },
  { ma: 'hoan_mien_giam', nhom: NHOM_HE, nhan: 'Hoãn/miễn/giảm', o: ['hoan_mien_giam', 'ngay_hoan_mien_giam'], hien: (v) => coNgay(v.hoan_mien_giam, v.ngay_hoan_mien_giam) },
  { ma: 'cuong_che', nhom: NHOM_HE, nhan: 'Cưỡng chế', o: ['cuong_che', 'ngay_cuong_che'], hien: (v) => coNgay(v.cuong_che, v.ngay_cuong_che) },
  { ma: 'khieu_nai', nhom: NHOM_HE, nhan: 'Khiếu nại, khởi kiện', o: ['khieu_nai', 'ngay_khieu_nai'], hien: (v) => coNgay(v.khieu_nai, v.ngay_khieu_nai) },
  { ma: 'trang_thai', nhom: NHOM_HE, nhan: 'Trạng thái', hien: (v) => nhanTrangThai(v) },
  // XP-R5-1: Mã vụ ở CỘT CUỐI (chỉ để hệ theo dõi)
  { ma: 'ma_vu', nhan: 'Mã vụ', hien: (v) => v.ma_vu },
];

export const nhanTrangThai = (v) => (v.trang_thai === 'da_huy' ? (v.ban_goc_id ? 'Đã huỷ (bản cũ)' : 'Đã huỷ') : 'Hiệu lực');

/** Cột mặc định ẩn trên màn hình (bấm "Cột" để hiện) — giữ bảng gọn như sổ mẫu. */
export const AN_MAC_DINH = new Set(['quoc_tich', 'ngay_giao_qd', 'da_nop', 'hoan_mien_giam', 'cuong_che', 'khieu_nai', 'thi_hanh']);

/** Dựng 2 tầng tiêu đề từ danh sách cột (đã lọc ẩn): trả [{nhan, cot, hang}] cho tầng 1 và tầng 2.
 *  Cột không có nhóm: chiếm cả 2 tầng (hang=2). Nhóm có nhóm con (Hình thức xử phạt) → tầng 2 có ô gộp, tầng 3 là tên cột. */
export function tieuDe2Tang(ds) {
  const t1 = [], t2 = [], t3 = [];
  const coNhom2 = ds.some((c) => c.nhom2);
  const soTang = coNhom2 ? 3 : 2;
  for (let i = 0; i < ds.length;) {
    const c = ds[i];
    if (!c.nhom) { t1.push({ nhan: c.nhan, cot: 1, hang: soTang, c }); i++; continue; }
    let j = i; while (j < ds.length && ds[j].nhom === c.nhom) j++;
    t1.push({ nhan: c.nhom, cot: j - i, hang: 1 });
    for (let k = i; k < j;) {
      const d = ds[k];
      if (!d.nhom2) { t2.push({ nhan: d.nhan, cot: 1, hang: soTang - 1, c: d }); k++; continue; }
      let m = k; while (m < j && ds[m].nhom2 === d.nhom2) m++;
      t2.push({ nhan: d.nhom2, cot: m - k, hang: 1 });
      for (let n = k; n < m; n++) t3.push({ nhan: ds[n].nhan, cot: 1, hang: 1, c: ds[n] });
      k = m;
    }
    i = j;
  }
  return coNhom2 ? [t1, t2, t3] : [t1, t2];
}
