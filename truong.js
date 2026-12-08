// Danh sách ô của một vụ: dùng chung cho form đề nghị, bảng trước/sau khi duyệt, chi tiết vụ.
// Khoá `k` khớp cột bảng `vu` (xem migrations/001_luoc_do.sql). Không có số liệu pháp lý ở đây.
import { tenLinhVuc } from './linh-vuc.js';
import { tienVN, ngayVN } from './dom.js';
import { DON_VI_RA_QD } from './don-vi-ra-qd.js';

export const LOAI_DOI_TUONG = [
  ['to_chuc', 'Tổ chức'],
  ['ca_nhan_duoi_18', 'Cá nhân dưới 18 tuổi'],
  ['ca_nhan_tu_18', 'Cá nhân từ đủ 18 tuổi'],
  ['khac', 'Khác (hộ kinh doanh…)'],
];
export const KET_QUA_VU = [
  ['da_ra_qd', 'Đã ra quyết định xử phạt'],
  ['chua_ra_qd', 'Đã lập biên bản, chưa ra quyết định'],
  ['khong_ra_qd', 'Không ra quyết định xử phạt'],
  ['chuyen_hinh_su', 'Chuyển truy cứu trách nhiệm hình sự'],
  ['nhac_nho_duoi_18', 'Nhắc nhở (người chưa thành niên)'],
  ['khac', 'Khác'],
];
export const THI_HANH = [['chua_xong', 'Chưa thi hành xong'], ['da_xong', 'Đã thi hành']];
// Kết quả "khác" phải chọn thêm cột Biểu 01 để xếp vào
export const COT_DICH_KHAC = [
  [3, '(3) Chuyển truy cứu trách nhiệm hình sự'], [5, '(5) Vụ bị xử phạt'], [6, '(6) Không ra quyết định xử phạt'],
  [7, '(7) Đã lập biên bản, chưa ra quyết định'], [8, '(8) Do cơ quan tố tụng hình sự chuyển đến'], [9, '(9) Nhắc nhở (người chưa thành niên)'],
];
export const LOAI_LAN_NOP = [
  ['tien_phat', 'Tiền phạt'], ['nop_cham', 'Nộp do chậm thi hành'], ['ban_tang_vat', 'Bán, thanh lý tang vật'], ['khac', 'Khoản thu khác'],
];

// kieu: chu | chu_dai | ngay | so | bool | chon
export const TRUONG = [
  { k: 'ngay_bb', nhan: 'Ngày lập biên bản', kieu: 'ngay', nhom: 'Biên bản', batBuoc: true },
  { k: 'so_bb', nhan: 'Số biên bản', kieu: 'chu', nhom: 'Biên bản', batBuoc: true },
  { k: 'nguoi_lap_bb', nhan: 'Người lập (họ tên, chức vụ)', kieu: 'chu', nhom: 'Biên bản' },

  { k: 'ten_vi_pham', nhan: 'Tên tổ chức, cá nhân vi phạm', kieu: 'chu', nhom: 'Người / tổ chức vi phạm', batBuoc: true },
  { k: 'quoc_tich', nhan: 'Quốc tịch', kieu: 'chu', nhom: 'Người / tổ chức vi phạm' },
  { k: 'hanh_vi', nhan: 'Hành vi vi phạm', kieu: 'chu_dai', nhom: 'Người / tổ chức vi phạm', batBuoc: true },
  { k: 'linh_vuc', nhan: 'Lĩnh vực', kieu: 'linh_vuc', nhom: 'Người / tổ chức vi phạm' },   // XP-LV: chọn từ danh mục; bắt buộc với vụ mới (máy chủ kiểm)
  { k: 'loai_doi_tuong', nhan: 'Loại đối tượng (cho Biểu 01)', kieu: 'chon', chon: LOAI_DOI_TUONG, khac: 'loai_doi_tuong_khac', nhom: 'Người / tổ chức vi phạm', batBuoc: true },

  { k: 'ket_qua_vu', nhan: 'Kết quả vụ (cho Biểu 01)', kieu: 'chon', chon: KET_QUA_VU, khac: 'ket_qua_khac', nhom: 'Quyết định xử phạt', macDinh: 'chua_ra_qd' },
  { k: 'ket_qua_khac_cot', nhan: 'Kết quả "khác" xếp vào cột nào của Biểu 01', kieu: 'cot_khac', chon: COT_DICH_KHAC, nhom: 'Quyết định xử phạt' },
  { k: 'so_qd', nhan: 'Số quyết định', kieu: 'chu', nhom: 'Quyết định xử phạt' },
  { k: 'ngay_qd', nhan: 'Ngày quyết định', kieu: 'ngay', nhom: 'Quyết định xử phạt' },
  { k: 'nguoi_ra_qd', nhan: 'Người ra quyết định (họ tên, chức vụ)', kieu: 'chu', nhom: 'Quyết định xử phạt' },
  { k: 'don_vi_ra_qd', nhan: 'Đơn vị ban hành quyết định', kieu: 'don_vi_ra_qd', chon: DON_VI_RA_QD, nhom: 'Quyết định xử phạt' },
  { k: 'can_cu', nhan: 'Văn bản QPPL áp dụng (căn cứ)', kieu: 'chu_dai', nhom: 'Quyết định xử phạt' },
  { k: 'hinh_thuc', nhan: 'Hình thức xử phạt chính', kieu: 'chu', nhom: 'Quyết định xử phạt' },
  { k: 'so_tien', nhan: 'Số tiền phạt (đồng)', kieu: 'so', nhom: 'Quyết định xử phạt' },
  { k: 'phat_bo_sung', nhan: 'Phạt bổ sung (tước quyền sử dụng GP, CCHN…)', kieu: 'chu', nhom: 'Quyết định xử phạt' },
  { k: 'khac_phuc', nhan: 'Biện pháp khắc phục hậu quả', kieu: 'chu', nhom: 'Quyết định xử phạt' },
  { k: 'ghi_chu', nhan: 'Ghi chú', kieu: 'chu', nhom: 'Quyết định xử phạt' },

  { k: 'ngay_giao_qd', nhan: 'Ngày giao quyết định', kieu: 'ngay', nhom: 'Thi hành' },
  { k: 'thi_hanh', nhan: 'Tình trạng thi hành', kieu: 'chon', chon: THI_HANH, nhom: 'Thi hành', macDinh: 'chua_xong' },
  { k: 'ngay_thi_hanh', nhan: 'Ngày thi hành xong', kieu: 'ngay', nhom: 'Thi hành' },
  { k: 'hoan_mien_giam', nhan: 'Có hoãn, miễn, giảm', kieu: 'bool', nhom: 'Thi hành' },
  { k: 'ngay_hoan_mien_giam', nhan: 'Ngày hoãn, miễn, giảm', kieu: 'ngay', nhom: 'Thi hành' },
  { k: 'cuong_che', nhan: 'Bị cưỡng chế thi hành', kieu: 'bool', nhom: 'Thi hành' },
  { k: 'ngay_cuong_che', nhan: 'Ngày cưỡng chế', kieu: 'ngay', nhom: 'Thi hành' },
  { k: 'khieu_nai', nhan: 'Bị khiếu nại, khởi kiện', kieu: 'bool', nhom: 'Thi hành' },
  { k: 'ngay_khieu_nai', nhan: 'Ngày khiếu nại, khởi kiện', kieu: 'ngay', nhom: 'Thi hành' },

];

// Các ô "khác" đi kèm lựa chọn (gõ tay)
export const O_KHAC = TRUONG.filter((t) => t.khac).map((t) => ({ k: t.khac, nhan: `${t.nhan} — nội dung "khác"`, kieu: 'chu' }));
export const TAT_CA_O = [...TRUONG, ...O_KHAC];
export const NHAN = { ...Object.fromEntries(TAT_CA_O.map((t) => [t.k, t.nhan])), lan_nop: 'Các lần nộp tiền' };

/** Giá trị -> chữ để hiển thị. */
const NHAN_LAN_NOP = Object.fromEntries(LOAI_LAN_NOP);
/** Một lần nộp -> chữ: "Tiền phạt 4.000.000 đ — 20/09/2026 — BL-1". */
export const moTaLanNop = (l) => `${NHAN_LAN_NOP[l.loai] || l.loai} ${tienVN(l.so_tien)} đ — ${ngayVN(l.ngay_nop)}${l.so_bien_lai ? ` — ${l.so_bien_lai}` : ''}`;

export function hienGiaTri(k, v) {
  if (k === 'lan_nop') return Array.isArray(v) && v.length ? v.map(moTaLanNop).join('; ') : '';
  const t = TAT_CA_O.find((x) => x.k === k);
  if (v === null || v === undefined || v === '') return '';
  if (!t) return String(v);
  if (t.kieu === 'ngay') return ngayVN(v);
  if (t.kieu === 'so') return tienVN(v);
  if (t.kieu === 'bool') return v ? 'Có' : 'Không';
  if (t.kieu === 'linh_vuc') return tenLinhVuc(v);
  if (t.kieu === 'don_vi_ra_qd') return String(v);   // chỉ hiện mã (DAD, CXR…)
  if (t.kieu === 'chon' || t.kieu === 'cot_khac') return (t.chon.find(([g]) => g === v) || [, v])[1];
  return String(v);
}

export const KET_QUA_NHAN = Object.fromEntries(KET_QUA_VU);
export const LOAI_NHAN = Object.fromEntries(LOAI_DOI_TUONG);
export const NHAN_LOAI_DN = { them: 'Thêm vụ', sua: 'Sửa vụ', huy: 'Huỷ vụ' };
export const NHAN_TRANG_THAI_DN = { cho: 'Chờ duyệt', da_duyet: 'Đã duyệt', tra_lai: 'Bị trả lại', rut: 'Đã rút' };
// Phía đơn vị (XP-R2-2): chữ trung tính — đơn vị "gửi hồ sơ", pháp chế "nhận"; phía pháp chế giữ chữ duyệt.
export const NHAN_TRANG_THAI_DV = { cho: 'Đã gửi', da_duyet: 'Đã nhận', tra_lai: 'Cần bổ sung', rut: 'Đã rút' };
export const NHAN_LOAI_DV = { them: 'Thêm vụ việc', sua: 'Sửa hồ sơ', huy: 'Huỷ hồ sơ' };
export const NHAN_VAI = { quan_tri: 'Quản trị', nguoi_duyet: 'Người duyệt (pháp chế)', nguoi_nhap: 'Người nhập (đơn vị)' };
export const LY_DO_THEM = 'Thêm vụ việc mới';   // XP-R2-2: thêm mới không cần lý do — hệ tự ghi câu này
