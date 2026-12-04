// XP-R6-A — Tình trạng hệ thống (chỉ quản trị): sao lưu gần nhất (đỏ nếu quá 36 giờ), số dòng từng bảng, kỳ đã khoá, tài khoản, việc bảo mật làm tay.
// Mọi số liệu lấy THẬT từ hàm tinh_trang_he_thong; việc bảo mật chỉ là ghi chú do quản trị tick (hệ không tự kiểm được xác minh 2 bước của Google).
import { h, xoa, ngayVN, gioVN, dauTrang } from '../dom.js';

export const GIO_BAO_DONG_SAO_LUU = 36;
/** Trạng thái sao lưu từ dòng nhịp gần nhất: { muc: 'tot'|'do', chu }. Hàm thuần để test. */
export function trangThaiSaoLuu(nhip, bayGio = new Date()) {
  if (!nhip) return { muc: 'do', chu: 'Chưa có bản sao lưu nào được ghi nhận' };
  const gio = (bayGio.getTime() - new Date(nhip.thoi_diem).getTime()) / 3600000;
  if (nhip.ket_qua !== 'thanh_cong') return { muc: 'do', chu: `Lần sao lưu gần nhất BỊ LỖI (${gioVN(nhip.thoi_diem)})${nhip.chi_tiet ? `: ${nhip.chi_tiet}` : ''}` };
  if (gio > GIO_BAO_DONG_SAO_LUU) return { muc: 'do', chu: `Sao lưu gần nhất đã ${Math.floor(gio)} giờ trước (${gioVN(nhip.thoi_diem)}) — quá ${GIO_BAO_DONG_SAO_LUU} giờ` };
  return { muc: 'tot', chu: `Sao lưu gần nhất: ${gioVN(nhip.thoi_diem)} (${Math.max(0, Math.floor(gio))} giờ trước)` };
}

export async function hien(ctx, main) {
  let tt = await ctx.api.rpc('tinh_trang_he_thong', {});
  if (typeof tt === 'string') tt = JSON.parse(tt);
  const sl = trangThaiSaoLuu(tt.sao_luu_gan_nhat);
  const bang = Object.entries(tt.bang || {}).sort((a, b) => a[0].localeCompare(b[0]));
  const khung = h('div', {});

  const veBaoMat = () => xoa(khung).append(h('div', { class: 'cuon' }, h('table', {},
    h('thead', {}, h('tr', {}, ['Tài khoản', 'Vai', 'Đơn vị', 'Đã nhắc bật xác minh 2 bước', 'Đã bật'].map((t) => h('th', {}, t)))),
    h('tbody', {}, (tt.bao_mat || []).map((a) => {
      const luu = async (nhac, bat) => {
        try { await ctx.api.rpc('dat_bao_mat_2fa', { p_email: a.email, p_da_nhac: nhac, p_da_bat: bat }); a.da_nhac = nhac; a.da_bat_2fa = bat; ctx.thongBao('Đã ghi chú.'); } catch (e) { ctx.thongBao(e.message, 'loi'); }
        veBaoMat();
      };
      return h('tr', {}, h('td', {}, a.email), h('td', {}, a.vai), h('td', { class: 'ma' }, a.don_vi || '—'),
        h('td', {}, h('input', { type: 'checkbox', checked: a.da_nhac, 'aria-label': `Đã nhắc ${a.email}`, onchange: (e) => luu(e.target.checked, a.da_bat_2fa) })),
        h('td', {}, h('input', { type: 'checkbox', checked: a.da_bat_2fa, 'aria-label': `Đã bật 2FA ${a.email}`, onchange: (e) => luu(a.da_nhac || e.target.checked, e.target.checked) })));
    })))));
  veBaoMat();

  main.append(h('div', { class: 'the' },
    dauTrang('Cài đặt hệ thống', 'Tình trạng hệ thống', 'Thông tin thật của hệ — để biết app còn chạy tốt và có sao lưu đều không.'),
    h('div', { class: `hop ${sl.muc === 'tot' ? 'ok' : 'loi'}` }, h('strong', {}, sl.muc === 'tot' ? 'Sao lưu: tốt. ' : 'Sao lưu: CẦN KIỂM TRA. '), sl.chu),
    h('p', { class: 'nhat' }, `Kỳ đã khoá đến hết ngày: ${tt.ngay_chot ? ngayVN(tt.ngay_chot) : 'chưa khoá kỳ nào'} · Tài khoản đang dùng: ${tt.so_tai_khoan_dang_dung}`),
    h('h3', {}, 'Số dòng từng bảng'),
    h('div', { class: 'cuon' }, h('table', {}, h('thead', {}, h('tr', {}, ['Bảng', 'Số dòng'].map((t) => h('th', {}, t)))),
      h('tbody', {}, bang.map(([b, n]) => h('tr', {}, h('td', { class: 'ma' }, b), h('td', { class: 'so' }, n)))))),
    h('h3', {}, 'Việc bảo mật làm tay'),
    h('p', { class: 'nhat' }, 'Bật xác minh 2 bước (2FA) của Google cho từng tài khoản đăng nhập. Hệ không tự kiểm được — bạn tick để nhớ ai đã được nhắc / đã bật.'),
    khung));
}
