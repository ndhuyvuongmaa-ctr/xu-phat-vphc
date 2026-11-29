// Khoá / mở kỳ: "đã chốt số liệu đến ngày X" — vụ có quyết định từ ngày X trở về trước bị khoá.
import { h, gioVN, ngayVN, dauTrang } from '../dom.js';

export async function hien(ctx, main) {
  const ds = await ctx.api.lay('moc_khoa', { sapXep: 'id', giamDan: true });
  const dangKhoa = ds.filter((m) => m.dang_khoa);
  const max = dangKhoa.reduce((a, m) => (m.den_ngay > a ? m.den_ngay : a), '');
  const ngayO = h('input', { type: 'date', 'aria-label': 'Chốt số liệu đến ngày' });

  main.append(
    h('div', { class: 'the' },
      dauTrang('Kiểm soát số liệu', 'Chốt số liệu kỳ báo cáo'),
      max ? h('div', { class: 'hop cb' }, `Hiện đã chốt số liệu đến hết ngày ${ngayVN(max)}: vụ có quyết định từ ngày này trở về trước không sửa được.`)
          : h('p', { class: 'nhat' }, 'Chưa khoá kỳ nào.'),
      h('div', { class: 'hang' },
        h('label', { class: 'o' }, 'Chốt số liệu đến ngày', ngayO),
        h('button', { class: 'chinh', onclick: async () => {
          if (!ngayO.value) { ctx.thongBao('Chọn ngày chốt', 'loi'); return; }
          if (await ctx.thucHien(() => ctx.api.rpc('khoa_ky', { p_den_ngay: ngayO.value })) !== undefined) { ctx.thongBao(`Đã khoá đến hết ngày ${ngayVN(ngayO.value)}.`); ctx.lamMoi(); }
        } }, 'Khoá kỳ'))),
    h('div', { class: 'the' },
      h('h3', {}, 'Lịch sử chốt / mở khoá'),
      ds.length === 0 ? h('p', { class: 'nhat' }, 'Trống.') : h('div', { class: 'cuon' }, h('table', {},
        h('thead', {}, h('tr', {}, ['Chốt đến ngày', 'Khoá bởi', 'Lúc khoá', 'Trạng thái', 'Mở bởi / lý do', ''].map((t) => h('th', {}, t)))),
        h('tbody', {}, ds.map((m) => h('tr', {},
          h('td', {}, ngayVN(m.den_ngay)),
          h('td', {}, m.khoa_boi),
          h('td', {}, gioVN(m.khoa_luc)),
          h('td', {}, m.dang_khoa ? h('span', { class: 'nhan cho' }, 'Đang khoá') : h('span', { class: 'nhan' }, 'Đã mở')),
          h('td', {}, m.dang_khoa ? '' : `${m.mo_boi} — ${m.ly_do_mo} (${gioVN(m.mo_luc)})`),
          h('td', {}, m.dang_khoa ? h('button', { class: 'nho', onclick: async () => {
            const ly = await ctx.hoiLyDo('Mở khoá kỳ', 'Vì sao phải mở khoá? (ghi vào nhật ký)');
            if (!ly) return;
            if (await ctx.thucHien(() => ctx.api.rpc('mo_khoa', { p_id: m.id, p_ly_do: ly })) !== undefined) { ctx.thongBao('Đã mở khoá.'); ctx.lamMoi(); }
          } }, 'Mở khoá') : null))))))));
}
