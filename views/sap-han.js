// XP-R6-B — "Sắp đến hạn": đỏ = quá hạn, vàng = trong N ngày nhắc trước. Hạn là TÍNH TOÁN (web/bao-cao/han.js), không lưu.
// Đơn vị chỉ thấy vụ của mình (RLS đã lọc bảng vu); người duyệt/quản trị thấy tất cả, lọc theo đơn vị / loại hạn.
import { h, xoa, ngayVN, dauTrang } from '../dom.js';
import { danhSachHan, homNayISO } from '../bao-cao/han.js';

export const chuCon = (x) => (x.con < 0 ? `Quá ${-x.con} ngày` : x.con === 0 ? 'Hôm nay' : `Còn ${x.con} ngày`);

export async function hien(ctx, main) {
  const laDuyet = ctx.nguoi.vai !== 'nguoi_nhap';
  const [dsVu, loai, nghi] = await Promise.all([ctx.api.lay('vu'), ctx.api.lay('loai_han'), ctx.api.lay('ngay_nghi')]);
  const homNay = homNayISO();
  const ds = danhSachHan(dsVu.filter((v) => v.trang_thai === 'hieu_luc'), loai.filter((l) => l.dang_dung), nghi.map((n) => String(n.ngay).slice(0, 10)), homNay);
  const khung = h('div', {});
  const dvO = laDuyet ? h('select', { 'aria-label': 'Đơn vị' }, h('option', { value: '' }, 'Mọi đơn vị'), (ctx.donVi || []).map((d) => h('option', { value: d.ma }, d.ma))) : null;
  const loaiO = laDuyet ? h('select', { 'aria-label': 'Loại hạn' }, h('option', { value: '' }, 'Mọi loại hạn'), [...new Set(ds.map((x) => x.loai))].map((t) => h('option', { value: t }, t))) : null;
  const ve = () => {
    const loc = ds.filter((x) => (!dvO?.value || x.don_vi === dvO.value) && (!loaiO?.value || x.loai === loaiO.value));
    xoa(khung).append(loc.length === 0 ? h('p', { class: 'nhat' }, loai.some((l) => l.dang_dung) ? 'Không có vụ nào quá hạn hoặc sắp đến hạn.' : 'Chưa cài loại hạn nào (người duyệt cài ở Cài đặt → Nhắc hạn) nên chưa có gì để nhắc.')
      : h('div', { class: 'cuon' }, h('table', {},
        h('thead', {}, h('tr', {}, ['Mã vụ', 'Đơn vị', 'Loại hạn', 'Ngày hạn', 'Tình trạng'].map((t) => h('th', {}, t)))),
        h('tbody', {}, loc.map((x) => h('tr', { class: x.trang_thai === 'qua_han' ? 'han-do' : 'han-vang' },
          h('td', { class: 'ma' }, h('a', { href: `#/vu?ma=${encodeURIComponent(x.ma_vu)}`, class: 'ma-han', title: 'Mở vụ này trong sổ' }, x.ma_vu)), h('td', { class: 'ma' }, x.don_vi), h('td', {}, x.loai), h('td', {}, ngayVN(x.han)),
          h('td', {}, h('span', { class: `nhan ${x.trang_thai === 'qua_han' ? 'xau' : 'cho'}` }, chuCon(x)))))))));
  };
  [dvO, loaiO].forEach((o) => o?.addEventListener('change', ve));
  main.append(h('div', { class: 'the' },
    dauTrang('Theo dõi', 'Sắp đến hạn', 'Đỏ là quá hạn, vàng là sắp đến hạn. Xếp theo ngày hạn.'),
    laDuyet ? h('div', { class: 'hang' }, h('label', { class: 'o' }, 'Đơn vị', dvO), h('label', { class: 'o' }, 'Loại hạn', loaiO)) : null, khung));
  ve();
}
