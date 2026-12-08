// XP-R6-B — Cài đặt nhắc hạn: loại hạn (người duyệt + quản trị), ngày nghỉ, bật/tắt mail nhắc theo đơn vị (quản trị).
// KHÔNG có số ngày mặc định/gợi ý: số ngày để trống cho đến khi người duyệt tự nhập theo quy định hiện hành. Ghi qua hàm, có nhật ký.
import { h, xoa, ngayVN, dauTrang } from '../dom.js';
import { GOI_Y_TEN_LOAI_HAN } from '../bao-cao/han.js';
import { docNgay } from '../nhap-excel.js';

const COT_NGAY = [['ngay_bb', 'Ngày lập biên bản'], ['ngay_qd', 'Ngày quyết định'], ['ngay_giao_qd', 'Ngày giao quyết định'], ['ngay_thi_hanh', 'Ngày thi hành'], ['ngay_hoan_mien_giam', 'Ngày hoãn/miễn/giảm'], ['ngay_cuong_che', 'Ngày cưỡng chế'], ['ngay_khieu_nai', 'Ngày khiếu nại']];
const COT_XONG = [['so_qd', 'Đã có số quyết định'], ['ngay_giao_qd', 'Đã có ngày giao QĐ'], ['ngay_thi_hanh', 'Đã có ngày thi hành'], ['ngay_cuong_che', 'Đã có ngày cưỡng chế'], ['cuong_che', 'Đã cưỡng chế'], ['ngay_khieu_nai', 'Đã có khiếu nại']];

export async function hien(ctx, main) {
  const laQT = ctx.nguoi.vai === 'quan_tri';
  const [dsLoai, dsNghi, dsMail] = await Promise.all([ctx.api.lay('loai_han'), ctx.api.lay('ngay_nghi'), laQT || ctx.nguoi.vai === 'nguoi_duyet' ? ctx.api.lay('nhac_mail_don_vi') : []]);
  // UI-R6-1: lỗi ràng buộc của CSDL (tiếng Anh) → câu tiếng Việt; kiểm trước ở trình duyệt
  const DICH_LOI = [[/so_ngay_check/, 'Số ngày phải từ 0 đến 3650.'], [/nhac_truoc_check/, 'Nhắc trước phải từ 0 đến 365 ngày.'], [/ten_check/, 'Tên không được để trống, tối đa 200 ký tự.'], [/violates check constraint/, 'Giá trị nhập không hợp lệ, vui lòng kiểm tra lại.']];
  const dichLoi = (m) => (DICH_LOI.find(([re]) => re.test(m)) || [null, m])[1];
  const ghi = async (ten, args, thanhCong) => { try { await ctx.api.rpc(ten, args); if (thanhCong) ctx.thongBao(thanhCong); ctx.lamMoi(); } catch (e) { ctx.thongBao(dichLoi(e.message || String(e)), 'loi'); } };
  const kiemSo = (e) => {
    const loi = [];
    const sn = e.so_ngay.value.trim(), nt = e.nhac_truoc.value.trim();
    if (sn !== '' && !(/^\d+$/.test(sn) && Number(sn) <= 3650)) loi.push('Số ngày phải là số nguyên từ 0 đến 3650.');
    if (nt !== '' && !(/^\d+$/.test(nt) && Number(nt) <= 365)) loi.push('Nhắc trước phải là số nguyên từ 0 đến 365 ngày.');
    if (!e.ten.value.trim()) loi.push('Chưa nhập tên loại hạn.');
    if (loi.length) { ctx.thongBao(loi.join(' '), 'loi'); return false; }
    return true;
  };

  const theLoai = (l) => {
    const e = {
      ten: h('input', { type: 'text', value: l.ten ?? '', 'aria-label': 'Tên loại hạn' }),
      tu_ngay: h('select', { 'aria-label': 'Tính từ ngày' }, COT_NGAY.map(([m, t]) => h('option', { value: m, selected: m === (l.tu_ngay || 'ngay_qd') }, t))),
      so_ngay: h('input', { type: 'number', min: 0, max: 3650, step: 1, value: l.so_ngay ?? '', placeholder: 'chưa nhập', style: 'width:8em', 'aria-label': 'Số ngày' }),
      kieu: h('select', { 'aria-label': 'Kiểu ngày' }, [['lich', 'Ngày lịch'], ['lam_viec', 'Ngày làm việc']].map(([m, t]) => h('option', { value: m, selected: m === (l.kieu || 'lich') }, t))),
      nhac_truoc: h('input', { type: 'number', min: 0, max: 365, step: 1, value: l.nhac_truoc ?? 0, style: 'width:6em', 'aria-label': 'Nhắc trước (ngày)' }),
      dang_dung: h('input', { type: 'checkbox', checked: !!l.dang_dung, 'aria-label': 'Đang dùng' }),
      co_tien: h('input', { type: 'checkbox', checked: !!l.ap_dung?.chi_co_tien }), da_qd: h('input', { type: 'checkbox', checked: !!l.ap_dung?.chi_da_ra_qd }),
    };
    const xong = COT_XONG.map(([m, t]) => [m, t, h('input', { type: 'checkbox', checked: (l.xong_khi || []).includes(m) })]);
    return h('div', { class: 'the' },
      h('div', { class: 'hang' }, h('label', { class: 'o' }, 'Tên loại hạn', e.ten), h('label', { class: 'o' }, 'Tính từ ngày', e.tu_ngay), h('label', { class: 'o' }, 'Số ngày', e.so_ngay), h('label', { class: 'o' }, 'Kiểu ngày', e.kieu), h('label', { class: 'o' }, 'Nhắc trước (ngày)', e.nhac_truoc)),
      h('div', { class: 'hang' }, h('strong', {}, 'Xong khi có: '), xong.map(([, t, c]) => h('label', {}, c, ` ${t}  `))),
      h('div', { class: 'hang' }, h('strong', {}, 'Chỉ áp dụng khi: '), h('label', {}, e.co_tien, ' vụ có tiền phạt  '), h('label', {}, e.da_qd, ' vụ đã ra quyết định  '), h('label', {}, e.dang_dung, ' ĐANG DÙNG (cần có số ngày)')),
      h('div', { class: 'hang' }, h('button', { class: 'chinh', onclick: () => kiemSo(e) && ghi('luu_loai_han', { p_id: l.id || null, p_du_lieu: {
        ten: e.ten.value, tu_ngay: e.tu_ngay.value, so_ngay: e.so_ngay.value === '' ? null : Number(e.so_ngay.value), kieu: e.kieu.value, nhac_truoc: Number(e.nhac_truoc.value) || 0,
        xong_khi: xong.filter(([, , c]) => c.checked).map(([m]) => m), ap_dung: { ...(e.co_tien.checked ? { chi_co_tien: true } : {}), ...(e.da_qd.checked ? { chi_da_ra_qd: true } : {}) }, dang_dung: e.dang_dung.checked } }, 'Đã lưu loại hạn.') }, l.id ? 'Lưu' : 'Thêm loại hạn'),
        l.id ? h('button', { class: 'nguy', onclick: async () => { if (await ctx.xacNhan('Xoá loại hạn?', `Xoá "${l.ten}"? Hệ sẽ thôi nhắc hạn này.`, 'Xoá')) ghi('xoa_loai_han', { p_id: l.id }, 'Đã xoá.'); } }, 'Xoá') : null));
  };

  // Ngày nghỉ
  const ngayO = h('input', { type: 'date', 'aria-label': 'Ngày nghỉ' }), tenO = h('input', { type: 'text', placeholder: 'Tên ngày nghỉ', 'aria-label': 'Tên ngày nghỉ' });
  const nhieuO = h('textarea', { rows: 4, placeholder: 'Mỗi dòng một ngày: dd/mm/yyyy tên ngày nghỉ', 'aria-label': 'Nhập nhiều ngày nghỉ' });
  const nhapNhieu = () => {
    const ds = []; const loi = [];
    nhieuO.value.split(/\r?\n/).map((x) => x.trim()).filter(Boolean).forEach((dong, i) => { const m = /^(\S+)\s+(.+)$/.exec(dong); const d = m && docNgay(m[1]); if (!m || !d) loi.push(`Dòng ${i + 1}: cần "dd/mm/yyyy tên"`); else ds.push({ ngay: d, ten: m[2] }); });
    if (loi.length) { ctx.thongBao(loi.join('; '), 'loi'); return; }
    if (!ds.length) { ctx.thongBao('Chưa nhập ngày nào', 'loi'); return; }
    ghi('nhap_ngay_nghi', { p_ds: ds }, `Đã lưu ${ds.length} ngày nghỉ.`);
  };

  main.append(h('div', { class: 'the' },
    dauTrang('Cài đặt hệ thống', 'Nhắc hạn', 'Hạn được TÍNH từ ngày bạn chọn + số ngày bạn nhập (hệ không gợi ý số ngày — nhập theo quy định hiện hành). Chưa nhập số ngày / chưa bật "đang dùng" thì hệ không nhắc gì.'),
    h('h3', {}, 'Loại hạn'), dsLoai.map(theLoai), theLoai({}),
    h('p', { class: 'nhat' }, 'Gợi ý tên (chưa có số ngày, chưa dùng): ', GOI_Y_TEN_LOAI_HAN.join(' · ')),
    h('h3', {}, 'Ngày nghỉ (để tính ngày làm việc; thứ Bảy, Chủ Nhật tự nghỉ)'),
    h('div', { class: 'cuon' }, h('table', {}, h('thead', {}, h('tr', {}, ['Ngày', 'Tên', ''].map((t) => h('th', {}, t)))),
      h('tbody', {}, dsNghi.length ? dsNghi.map((n) => h('tr', {}, h('td', {}, ngayVN(n.ngay)), h('td', {}, n.ten), h('td', {}, h('button', { class: 'nho nguy', onclick: () => ghi('xoa_ngay_nghi', { p_ngay: String(n.ngay).slice(0, 10) }, 'Đã xoá.') }, 'Xoá')))) : h('tr', {}, h('td', { colspan: 3, class: 'nhat' }, 'Chưa nhập ngày nghỉ nào.'))))),
    h('div', { class: 'hang' }, ngayO, tenO, h('button', { class: 'chinh', onclick: () => ngayO.value ? ghi('luu_ngay_nghi', { p_ngay: ngayO.value, p_ten: tenO.value }, 'Đã lưu ngày nghỉ.') : ctx.thongBao('Chọn ngày', 'loi') }, '+ Thêm ngày nghỉ')),
    h('div', { class: 'hang' }, nhieuO, h('button', { onclick: nhapNhieu }, 'Nhập nhiều ngày')),
    h('h3', {}, 'Mail nhắc theo đơn vị'),
    h('p', { class: 'nhat' }, laQT ? 'Mỗi đơn vị một mail (gửi tới các tài khoản đang dùng của đơn vị), chị Quỳnh một mail tổng. Chỉ gửi khi có hạn. Mail không có tên người vi phạm hay số tiền. Mặc định TẮT — bật cho từng đơn vị.' : 'Chỉ quản trị bật/tắt.'),
    h('div', { class: 'hang' }, (ctx.donVi || []).map((d) => { const bat = !!dsMail.find((x) => x.don_vi === d.ma)?.bat; return h('label', {}, h('input', { type: 'checkbox', checked: bat, disabled: !laQT, 'aria-label': `Mail nhắc ${d.ma}`, onchange: (ev) => ghi('dat_nhac_mail_don_vi', { p_don_vi: d.ma, p_bat: ev.target.checked }, `Mail nhắc ${d.ma}: ${ev.target.checked ? 'BẬT' : 'TẮT'}.`) }), ` ${d.ma}  `); }))));
}
