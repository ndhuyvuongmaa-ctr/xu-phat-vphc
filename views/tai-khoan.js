// Quản lý tài khoản + đơn vị (chỉ quản trị). Tài khoản khớp theo email Google.
import { h, gioVN, dauTrang } from '../dom.js';
import { NHAN_VAI } from '../truong.js';

export async function hien(ctx, main) {
  const [ds, dv] = await Promise.all([ctx.api.lay('tai_khoan', { sapXep: 'email' }), ctx.api.lay('don_vi', { sapXep: 'ma' })]);

  const them = () => {
    const email = h('input', { type: 'email', placeholder: 'ten@gmail.com', 'aria-label': 'Email' });
    const ten = h('input', { type: 'text', placeholder: 'Tên hiển thị', 'aria-label': 'Tên' });
    const vai = h('select', { 'aria-label': 'Vai' }, Object.entries(NHAN_VAI).map(([k, v]) => h('option', { value: k }, v)));
    const don = h('select', { 'aria-label': 'Đơn vị' }, dv.filter((d) => d.dang_dung).map((d) => h('option', { value: d.ma }, `${d.ma} — ${d.ten}`)));
    const capNhat = () => { don.disabled = vai.value !== 'nguoi_nhap'; };
    vai.value = 'nguoi_nhap'; vai.addEventListener('change', capNhat);
    return h('div', { class: 'hang' },
      h('label', { class: 'o' }, 'Email', email), h('label', { class: 'o' }, 'Tên', ten),
      h('label', { class: 'o' }, 'Vai', vai), h('label', { class: 'o' }, 'Đơn vị (người nhập)', don),
      h('button', { class: 'chinh', onclick: async () => {
        const mail = email.value.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { ctx.thongBao('Email chưa đúng dạng (vd ten@gmail.com)', 'loi'); return; }
        const r = await ctx.thucHien(() => ctx.api.rpc('them_tai_khoan', { p_email: mail, p_ten: ten.value, p_vai: vai.value, p_don_vi: vai.value === 'nguoi_nhap' ? don.value : '' }));
        if (r) { ctx.thongBao('Đã thêm tài khoản.'); ctx.lamMoi(); }
      } }, 'Thêm tài khoản'));
  };

  const dongTK = (t) => {
    const vai = h('select', { 'aria-label': `Vai của ${t.email}` }, Object.entries(NHAN_VAI).map(([k, v]) => h('option', { value: k, selected: k === t.vai }, v)));
    const don = h('select', { 'aria-label': `Đơn vị của ${t.email}` }, h('option', { value: '' }, '—'), dv.map((d) => h('option', { value: d.ma, selected: d.ma === t.don_vi }, d.ma)));
    const dung = h('input', { type: 'checkbox', checked: t.dang_dung, 'aria-label': `Đang dùng ${t.email}` });
    return h('tr', {},
      h('td', {}, t.email), h('td', {}, t.ten || ''), h('td', {}, vai), h('td', {}, don), h('td', {}, dung), h('td', {}, gioVN(t.tao_luc)),
      h('td', {}, h('button', { class: 'nho', onclick: async () => {
        const r = await ctx.thucHien(() => ctx.api.rpc('sua_tai_khoan', { p_id: t.id, p_vai: vai.value, p_don_vi: vai.value === 'nguoi_nhap' ? don.value : '', p_dang_dung: dung.checked }));
        if (r !== undefined) ctx.thongBao('Đã lưu tài khoản.');
        ctx.lamMoi();   // dù thành công hay lỗi đều vẽ lại theo dữ liệu thật
      } }, 'Lưu')));
  };

  const maO = h('input', { type: 'text', placeholder: 'Mã (vd DAD)', 'aria-label': 'Mã đơn vị', style: 'width:110px' });
  const tenO = h('input', { type: 'text', placeholder: 'Tên đơn vị', 'aria-label': 'Tên đơn vị', style: 'min-width:260px' });

  main.append(
    h('div', { class: 'the' }, dauTrang('Quản trị', 'Tài khoản & phân quyền'),
      h('p', { class: 'nhat' }, 'Chỉ quản trị thêm / sửa. Khi chưa có tên trong danh sách thì người đó đăng nhập vẫn không thấy gì. Số tài khoản tăng giảm tuỳ ý; không xoá, chỉ tắt "đang dùng".'),
      them(),
      h('div', { class: 'cuon' }, h('table', {},
        h('thead', {}, h('tr', {}, ['Email', 'Tên', 'Vai', 'Đơn vị', 'Đang dùng', 'Tạo lúc', ''].map((t) => h('th', {}, t)))),
        h('tbody', {}, ds.map(dongTK))))),
    h('div', { class: 'the' }, h('h3', {}, 'Đơn vị'),
      h('div', { class: 'cuon' }, h('table', {}, h('thead', {}, h('tr', {}, ['Mã', 'Tên', 'Đang dùng'].map((t) => h('th', {}, t)))),
        h('tbody', {}, dv.map((d) => h('tr', {}, h('td', {}, d.ma), h('td', {}, d.ten), h('td', {}, d.dang_dung ? 'Có' : 'Không')))))),
      h('div', { class: 'hang', style: 'margin-top:12px' }, maO, tenO,
        h('button', { onclick: async () => {
          if (!maO.value.trim() || !tenO.value.trim()) { ctx.thongBao('Nhập mã và tên đơn vị', 'loi'); return; }
          if (await ctx.thucHien(() => ctx.api.rpc('dat_don_vi', { p_ma: maO.value, p_ten: tenO.value, p_dang_dung: true })) !== undefined) { ctx.thongBao('Đã lưu đơn vị.'); ctx.lamMoi(); }
        } }, 'Thêm / cập nhật đơn vị'))));
}
