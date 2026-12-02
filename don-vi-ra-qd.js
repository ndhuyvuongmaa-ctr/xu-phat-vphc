// XP-R5-1 — "Đơn vị ban hành quyết định": danh mục mã + gợi ý + cảnh báo lệch + đơn vị xếp dòng Biểu 01.
// MỘT chỗ viết cho giao diện + nhập Excel (SQL có bản song song goi_y_don_vi_ra_qd ở migrations/010 dùng điền dữ liệu cũ — tests đối chiếu hai bản).
// DAD = các phòng ở Đà Nẵng (CLDV, ATHK, QLC — quyết định do lãnh đạo Cảng vụ ký). Không có con số pháp lý ở đây.

export const MA_PHONG = ['CLDV', 'ATHK', 'QLC'];
export const MA_DAI_DIEN = ['HUI', 'TBB', 'UIH', 'CXR', 'PXU', 'VCL', 'BMV'];
export const MA_DON_VI_RA_QD = ['DAD', ...MA_DAI_DIEN];
/** Danh sách chọn: [mã, nhãn]. */
export const DON_VI_RA_QD = [['DAD', 'DAD — các phòng ở Đà Nẵng (lãnh đạo Cảng vụ ký)'], ...MA_DAI_DIEN.map((m) => [m, m])];

const NFC = (s) => String(s ?? '').normalize('NFC').trim();
const MA_CUOI = /(?:^|[^A-Za-z0-9])(HUI|TBB|UIH|CXR|PXU|VCL|BMV|DAD)[^A-Za-z0-9]*$/;

/**
 * Gợi ý đơn vị ban hành từ "Họ tên, chức vụ người ra quyết định".
 *  1) có mã đại diện/DAD đứng cuối (vd "… - Trưởng đại diện - CXR") → mã đó
 *  (so khớp chữ KHÔNG phân biệt dấu/hoa thường)
 *  2) có chữ "đại diện" mà không kèm mã → mã của đơn vị nhập (chỉ khi đơn vị nhập là một đại diện)
 *  3) "Giám đốc" / "Phó Giám đốc" → DAD
 *  Không đủ căn cứ → null.
 */
export function goiYDonViRaQD(nguoi, donViNhap) {
  const x = NFC(nguoi);
  if (!x) return null;
  const m = MA_CUOI.exec(x.toUpperCase());
  if (m) return m[1];
  // bỏ dấu để nhận cả chức vụ gõ không dấu ("Truong dai dien", "Pho Giam doc")
  const thuong = x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  if (thuong.includes('dai dien')) return MA_DAI_DIEN.includes(donViNhap) ? donViNhap : null;
  if (thuong.includes('giam doc')) return 'DAD';
  return null;
}

/** Cảnh báo vàng (không chặn) khi đơn vị ban hành không khớp đơn vị nhập; trả chữ hoặc null. */
export function canhBaoDonViRaQD(donViRaQD, donViNhap) {
  const ma = String(donViRaQD ?? '').trim();
  if (!ma || !MA_DON_VI_RA_QD.includes(ma)) return null;
  if (MA_PHONG.includes(donViNhap) && ma !== 'DAD') return `Đơn vị ban hành quyết định là ${ma} nhưng đơn vị nhập là phòng ${donViNhap} — phòng ở Đà Nẵng thường là DAD, hãy kiểm lại`;
  if (MA_DAI_DIEN.includes(donViNhap) && ma !== donViNhap) return `Đơn vị ban hành quyết định là ${ma} nhưng đơn vị nhập là ${donViNhap} — hãy kiểm lại`;
  return null;
}

/** Thứ tự đơn vị khi tổng hợp phụ lục: không gắn đơn vị (-1) → phòng ở Đà Nẵng (DAD) → các đại diện theo danh mục (trùng thu_tu_don_vi trong migration 012). */
export function thuTuDonVi(dv) {
  if (!dv) return -1;
  const p = MA_PHONG.indexOf(dv); if (p >= 0) return p + 1;
  const d = MA_DAI_DIEN.indexOf(dv); return d >= 0 ? 10 + d + 1 : 99;
}
/** Mã dùng ghi chú trong báo cáo: phòng ở Đà Nẵng → DAD, đại diện → mã của mình. */
export const maGhiChuDonVi = (dv) => (!dv ? '' : MA_PHONG.includes(dv) ? 'DAD' : dv);

/**
 * Đơn vị ban hành dùng để XẾP DÒNG Biểu 01 / ghi chú Phụ lục 3: ô don_vi_ra_qd nếu có;
 * chưa có thì theo đơn vị nhập (phòng ở Đà Nẵng → DAD).
 */
export function donViBanHanh(v) {
  const ma = String(v?.don_vi_ra_qd ?? '').trim();
  if (ma) return ma;
  return MA_PHONG.includes(v?.don_vi) ? 'DAD' : (v?.don_vi || '');
}
