// XP-LV2 — Cài đặt → Danh mục lĩnh vực (người duyệt + quản trị): thêm, đổi tên, đóng / mở lại. Không xoá dòng (vụ đang tham chiếu).
import { h, dauTrang } from '../dom.js';

export async function hien(ctx, main) {
  const ds = (await ctx.api.lay('linh_vuc')).sort((a, b) => a.thu_tu - b.thu_tu || a.id - b.id);
  const soVu = {};
  for (const v of await ctx.api.lay('vu')) if (v.linh_vuc && v.trang_thai !== 'da_huy') soVu[v.linh_vuc] = (soVu[v.linh_vuc] || 0) + 1;
  const ghi = async (ten, args, chu) => { try { await ctx.api.rpc(ten, args); ctx.thongBao(chu); ctx.lamMoi(); } catch (e) { ctx.thongBao(e.message || String(e), 'loi'); } };
  const moi = h('input', { type: 'text', placeholder: 'Tên lĩnh vực mới', 'aria-label': 'Tên lĩnh vực mới', style: 'min-width:260px' });
  main.append(h('div', { class: 'the' },
    dauTrang('Cài đặt hệ thống', 'Danh mục lĩnh vực', 'Ô "Lĩnh vực" của vụ chọn từ danh sách này. Đổi tên thì mọi vụ hiện tên mới. Không xoá — đóng lại thì vụ cũ vẫn giữ, vụ mới không chọn được.'),
    h('div', { class: 'cuon' }, h('table', {},
      h('thead', {}, h('tr', {}, ['Thứ tự', 'Tên lĩnh vực', 'Số vụ', 'Trạng thái', ''].map((t) => h('th', {}, t)))),
      h('tbody', {}, ds.map((l) => {
        const ten = h('input', { type: 'text', value: l.ten, 'aria-label': `Tên lĩnh vực ${l.id}`, style: 'width:100%' });
        const tt = h('input', { type: 'number', value: l.thu_tu, 'aria-label': `Thứ tự ${l.ten}`, style: 'width:6em' });
        return h('tr', {}, h('td', {}, tt), h('td', {}, ten), h('td', { class: 'so' }, soVu[l.id] || 0),
          h('td', {}, h('span', { class: `nhan${l.dang_dung ? '' : ' cho'}` }, l.dang_dung ? 'Đang dùng' : 'Đã đóng')),
          h('td', { class: 'hang' },
            h('button', { class: 'nho', onclick: () => ghi('luu_linh_vuc', { p_id: l.id, p_ten: ten.value, p_thu_tu: Number(tt.value) || 0 }, 'Đã lưu.') }, 'Lưu'),
            h('button', { class: `nho${l.dang_dung ? ' nguy' : ''}`, onclick: async () => {
              if (l.dang_dung && !(await ctx.xacNhan('Đóng lĩnh vực?', `"${l.ten}" sẽ không chọn được cho vụ mới. Các vụ đang dùng vẫn giữ nguyên.`, 'Đóng'))) return;
              ghi('dong_linh_vuc', { p_id: l.id, p_dang_dung: !l.dang_dung }, l.dang_dung ? 'Đã đóng.' : 'Đã mở lại.');
            } }, l.dang_dung ? 'Đóng' : 'Mở lại')));
      })))),
    h('div', { class: 'hang' }, moi, h('button', { class: 'chinh', onclick: () => ghi('luu_linh_vuc', { p_id: null, p_ten: moi.value }, 'Đã thêm lĩnh vực.') }, '+ Thêm lĩnh vực'))));
}
