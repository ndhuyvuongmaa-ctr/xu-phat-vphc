// Nhật ký chỉ-thêm. Người nhập chỉ thấy nhật ký của đơn vị mình (RLS).
import { h, xoa, dauTrang } from '../dom.js';
import { NHAN_HANH_DONG, bangNhatKy } from '../lich-su.js';

export async function hien(ctx, main) {
  const ds = await ctx.api.lay('nhat_ky', { sapXep: 'id', giamDan: true, gioiHan: 500 });
  const viecO = h('select', { 'aria-label': 'Lọc theo việc' }, h('option', { value: '' }, 'Tất cả việc'),
    Object.entries(NHAN_HANH_DONG).map(([k, v]) => h('option', { value: k }, v)));
  const timO = h('input', { type: 'search', placeholder: 'Tìm theo mã vụ hoặc người…', 'aria-label': 'Tìm trong nhật ký' });
  const khung = h('div', {});
  const ve = () => {
    const tu = timO.value.trim().toLowerCase();
    const loc = ds.filter((r) => (!viecO.value || r.hanh_dong === viecO.value) && (!tu || [r.ma_vu, r.nguoi].some((x) => String(x || '').toLowerCase().includes(tu))));
    xoa(khung).append(h('p', { class: 'nhat' }, `${loc.length} dòng (tối đa 500 dòng mới nhất)`), bangNhatKy(loc));
  };
  [viecO, timO].forEach((o) => o.addEventListener('input', ve));
  main.append(h('div', { class: 'the' }, dauTrang('Kiểm toán', 'Nhật ký hệ thống'),
    h('p', { class: 'nhat' }, 'Chỉ thêm, không ai sửa hay xoá được — kể cả quản trị.'),
    h('div', { class: 'hang' }, viecO, timO), khung));
  ve();
}
