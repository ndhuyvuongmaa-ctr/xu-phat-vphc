// Hiển thị nhật ký (dùng ở màn Nhật ký và hộp "Lịch sử" của từng vụ).
import { h, gioVN } from './dom.js';
import { NHAN, hienGiaTri } from './truong.js';

export const NHAN_HANH_DONG = {
  dien_don_vi_ra_qd: 'Điền Đơn vị ban hành quyết định (dữ liệu cũ)', gui_de_nghi_them: 'Gửi đề nghị thêm vụ', gui_de_nghi_sua: 'Gửi đề nghị sửa vụ', gui_de_nghi_huy: 'Gửi đề nghị huỷ vụ',
  rut_de_nghi: 'Rút đề nghị', tra_lai: 'Trả lại đề nghị',
  duyet_them: 'Duyệt: thêm vụ', duyet_sua: 'Duyệt: sửa vụ', duyet_huy: 'Duyệt: huỷ vụ', nhap_ban_dau: 'Nhập ban đầu',
  khoa_ky: 'Khoá kỳ', mo_khoa: 'Mở khoá kỳ', luu_bao_cao_ngoai: 'Lưu phần báo cáo ngoài xử phạt', luu_kh_kiem_tra: 'Lưu dòng Phụ lục 1 (kế hoạch kiểm tra)', huy_kh_kiem_tra: 'Huỷ dòng Phụ lục 1', luu_cuoc_kiem_tra: 'Lưu cuộc kiểm tra (Phụ lục 2)', huy_cuoc_kiem_tra: 'Huỷ cuộc kiểm tra', sap_xep_phu_luc: 'Đổi thứ tự dòng phụ lục', luu_phu_luc_ky: 'Lưu số cuộc / đề cương tiếp công dân', chep_phu_luc_ky: 'Chép đề cương từ kỳ trước', gui_phu_luc: 'Gửi phụ lục kỳ', luu_linh_vuc: 'Lưu lĩnh vực', dong_linh_vuc: 'Đóng / mở lĩnh vực', luu_loai_han: 'Lưu loại hạn', xoa_loai_han: 'Xoá loại hạn', luu_ngay_nghi: 'Lưu ngày nghỉ', xoa_ngay_nghi: 'Xoá ngày nghỉ', dat_nhac_mail_don_vi: 'Bật/tắt mail nhắc hạn', dat_bao_mat_2fa: 'Ghi chú bảo mật tài khoản', tra_lai_phu_luc: 'Trả lại phụ lục kỳ',
  sua_truc_tiep: 'Pháp chế sửa trực tiếp', sua_ky_khoa: 'Sửa trực tiếp — KỲ ĐÃ CHỐT', sao_luu_ban_cu: 'Sao lưu bản cũ',
  them_danh_muc: 'Thêm vào danh mục hành vi', sua_danh_muc: 'Sửa danh mục hành vi', dong_danh_muc: 'Đóng dòng danh mục (hết hiệu lực)', dat_mau_ma_vu: 'Đổi cấu trúc mã hồ sơ',
  them_tai_khoan: 'Thêm tài khoản', sua_tai_khoan: 'Sửa tài khoản', dat_don_vi: 'Cập nhật đơn vị',
};

export const NHAN_PHAN_NGOAI = { so_cuoc_kiem_tra: 'Số cuộc kiểm tra', phu_luc_1: 'Phụ lục 1 — kế hoạch kiểm tra', phu_luc_2: 'Phụ lục 2 — thực hiện kế hoạch', tiep_dan: 'Tiếp công dân, khiếu nại, tố cáo' };

const BO_QUA = new Set(['id', 'ma_vu', 'don_vi', 'trang_thai', 'nhap_ban_dau', 'version', 'tao_luc', 'cap_nhat_luc', 'ban_goc_id', 'lan_nop_cu', 'ban_cu']);

/** Danh sách dòng chữ mô tả thay đổi giữa truoc/sau của một dòng nhật ký. */
export function tomTatThayDoi(r) {
  const truoc = r.truoc || null;
  const sau = r.sau || null;
  if (r.hanh_dong === 'duyet_huy') return ['Chuyển sang trạng thái ĐÃ HUỶ'];
  if (r.hanh_dong === 'sao_luu_ban_cu') return [`Bản sao lưu trước khi sửa ${sau?.ban_goc || ''} — trạng thái "Đã huỷ (bản cũ)", không tính vào báo cáo`];
  if (r.hanh_dong === 'khoa_ky' && sau?.den_ngay) return [`Chốt số liệu đến hết ngày ${String(sau.den_ngay).slice(8, 10)}/${String(sau.den_ngay).slice(5, 7)}/${String(sau.den_ngay).slice(0, 4)}`];
  if (r.hanh_dong === 'mo_khoa' && truoc?.den_ngay) return [`Mở khoá mốc chốt đến hết ngày ${String(truoc.den_ngay).slice(8, 10)}/${String(truoc.den_ngay).slice(5, 7)}/${String(truoc.den_ngay).slice(0, 4)}`];
  if (r.hanh_dong === 'luu_bao_cao_ngoai' && sau?.loai) return [`Phần "${NHAN_PHAN_NGOAI[sau.loai] || sau.loai}" — kỳ ${String(sau.ky_tu).slice(8, 10)}/${String(sau.ky_tu).slice(5, 7)}/${String(sau.ky_tu).slice(0, 4)} đến ${String(sau.ky_den).slice(8, 10)}/${String(sau.ky_den).slice(5, 7)}/${String(sau.ky_den).slice(0, 4)}`];
  if (r.hanh_dong === 'them_tai_khoan' && sau?.email) return [`${sau.email} (${sau.vai})`];
  if (r.hanh_dong === 'dat_mau_ma_vu') return [`Mẫu mã: ${truoc?.mau_ma_vu || '(mặc định)'} → ${sau?.mau_ma_vu}`];
  if (r.hanh_dong === 'dong_danh_muc') return [`${sau?.mo_ta || ''} — hết hiệu lực ${String(sau?.het_hieu_luc || '').split('-').reverse().join('/')}`];
  if (r.hanh_dong === 'them_danh_muc' || r.hanh_dong === 'sua_danh_muc') return [`${sau?.mo_ta || ''}${sau?.can_cu ? ` — ${sau.can_cu}` : ''}`];
  if (r.hanh_dong === 'sua_tai_khoan' && truoc?.email) return [`${truoc.email}: ${truoc.vai}${truoc.dang_dung ? '' : ' (đang tắt)'} → ${sau?.vai}${sau?.dang_dung === false ? ' (tắt)' : ''}`];
  if (sau && !truoc) {
    if (r.hanh_dong === 'duyet_them' || r.hanh_dong === 'nhap_ban_dau') return [`Tạo vụ ${sau.ma_vu || ''}`];
    return Object.entries(sau).filter(([k]) => NHAN[k]).map(([k, v]) => `${NHAN[k]}: ${hienGiaTri(k, v)}`);
  }
  if (sau && truoc) {
    const kq = [];
    for (const k of Object.keys(sau)) {
      if (BO_QUA.has(k) && k !== 'ma_vu') continue;
      if (JSON.stringify(sau[k] ?? null) === JSON.stringify(truoc[k] ?? null)) continue;
      if (k === 'ma_vu') { kq.push(`Mã vụ: ${truoc[k]} → ${sau[k]}`); continue; }
      if (!NHAN[k]) continue;
      kq.push(`${NHAN[k]}: ${hienGiaTri(k, truoc[k]) || '(trống)'} → ${hienGiaTri(k, sau[k]) || '(trống)'}`);
    }
    if (sau.ban_cu) kq.push(`Bản cũ lưu thành ${sau.ban_cu}`);
    return kq;
  }
  return [];
}

/** Bảng nhật ký. */
export function bangNhatKy(ds) {
  return h('div', { class: 'cuon' }, h('table', {},
    h('thead', {}, h('tr', {}, ['Thời gian', 'Ai', 'Việc', 'Vụ', 'Thay đổi / lý do'].map((t) => h('th', {}, t)))),
    h('tbody', {}, ds.map((r) => h('tr', {},
      h('td', { class: 'ma' }, gioVN(r.thoi_gian)),
      h('td', {}, r.nguoi || ''),
      h('td', { class: 'tt' }, NHAN_HANH_DONG[r.hanh_dong] || r.hanh_dong),
      h('td', {}, r.ma_vu || ''),
      h('td', { class: 'dai' }, tomTatThayDoi(r).map((d) => h('div', {}, d)), r.ly_do ? h('div', { class: 'nhat' }, `Lý do: ${r.ly_do}`) : null))))));
}
