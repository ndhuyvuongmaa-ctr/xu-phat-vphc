// Danh sách vụ. Người nhập chỉ thấy vụ của đơn vị mình (RLS); người duyệt/quản trị thấy tất cả.
import { h, xoa, tienVN, ngayVN } from '../dom.js';
import { KET_QUA_NHAN } from '../truong.js';
import { moFormDeNghi, moFormHuy, moLichSu } from '../form-de-nghi.js';
import { gopLanNop } from '../bao-cao/index.js';

export async function hien(ctx, main) {
  const [dsVuTho, dsDN, dsLanNop, dsKhoa] = await Promise.all([ctx.api.lay('vu', { sapXep: 'ngay_bb', giamDan: true }), ctx.api.lay('de_nghi'), ctx.api.lay('lan_nop'), ctx.api.lay('moc_khoa')]);
  const chot = dsKhoa.filter((m) => m.dang_khoa).reduce((a, m) => (m.den_ngay > a ? m.den_ngay : a), '') || null;
  const biChot = (v) => !!(chot && v.ngay_qd && v.ngay_qd <= chot);
  const dsVu = gopLanNop(dsVuTho, dsLanNop);
  const dangCho = new Set(dsDN.filter((d) => d.trang_thai === 'cho' && d.vu_id).map((d) => d.vu_id));
  const laNguoiNhap = ctx.nguoi.vai === 'nguoi_nhap';

  const timO = h('input', { type: 'search', placeholder: 'Tìm theo mã vụ, tên, số biên bản, số QĐ…', 'aria-label': 'Tìm vụ', style: 'min-width:300px' });
  const dvO = h('select', { 'aria-label': 'Lọc theo đơn vị' }, h('option', { value: '' }, 'Tất cả đơn vị'), ctx.donVi.map((d) => h('option', { value: d.ma }, d.ma)));
  const ttO = h('select', { 'aria-label': 'Lọc theo trạng thái' },
    h('option', { value: 'hieu_luc' }, 'Đang hiệu lực'), h('option', { value: 'da_huy' }, 'Đã huỷ'), h('option', { value: '' }, 'Tất cả'));
  const bang = h('div', { class: 'cuon' });
  const dem = h('span', { class: 'nhat' });

  const ve = () => {
    const tu = timO.value.trim().toLowerCase();
    const ds = dsVu.filter((v) =>
      (!dvO.value || v.don_vi === dvO.value) && (!ttO.value || v.trang_thai === ttO.value) &&
      (!tu || [v.ma_vu, v.ten_vi_pham, v.so_bb, v.so_qd, v.hanh_vi].some((x) => String(x || '').toLowerCase().includes(tu))));
    dem.textContent = `${ds.length} vụ`;
    xoa(bang).append(h('table', {},
      h('thead', {}, h('tr', {}, ['', 'Mã vụ', 'Đơn vị', 'Biên bản', 'Người/tổ chức vi phạm', 'Hành vi', 'Quyết định', 'Số tiền', 'Kết quả', 'Thi hành', 'Trạng thái'].map((t, i) => h('th', { class: i === 7 ? 'so' : '' }, t)))),
      h('tbody', {}, ds.map((v) => h('tr', {},
        h('td', { class: 'thao-tac' },
          h('button', { class: 'nho', onclick: () => moLichSu(ctx, v) }, 'Lịch sử'), ' ',
          laNguoiNhap && v.trang_thai === 'hieu_luc' ? [
            h('button', { class: 'nho', disabled: dangCho.has(v.id), title: dangCho.has(v.id) ? 'Vụ đang có đề nghị chờ — rút đề nghị cũ trước' : (biChot(v) ? 'Vụ thuộc kỳ đã chốt: chỉ thêm lần nộp / cập nhật thi hành' : ''), onclick: () => moFormDeNghi(ctx, { loai: 'sua', vu: v, chot: biChot(v) ? chot : null }) }, 'Sửa'), ' ',
            h('button', { class: 'nho nguy', disabled: dangCho.has(v.id) || biChot(v), title: biChot(v) ? 'Vụ thuộc kỳ đã chốt, không huỷ được' : '', onclick: () => moFormHuy(ctx, v) }, 'Huỷ'),
          ] : null),
        h('td', {}, v.ma_vu),
        h('td', {}, v.don_vi),
        h('td', {}, `${v.so_bb} — ${ngayVN(v.ngay_bb)}`),
        h('td', {}, v.ten_vi_pham),
        h('td', {}, v.hanh_vi),
        h('td', {}, v.so_qd ? `${v.so_qd} — ${ngayVN(v.ngay_qd)}` : ''),
        h('td', { class: 'so' }, v.so_tien ? tienVN(v.so_tien) : ''),
        h('td', {}, KET_QUA_NHAN[v.ket_qua_vu] || v.ket_qua_vu),
        h('td', {}, v.ket_qua_vu === 'da_ra_qd' ? (v.thi_hanh === 'da_xong' ? 'Đã thi hành' : 'Chưa xong') : ''),
        h('td', {}, v.trang_thai === 'da_huy' ? h('span', { class: 'nhan xau' }, 'Đã huỷ')
          : dangCho.has(v.id) ? h('span', { class: 'nhan cho' }, 'Có đề nghị chờ duyệt')
          : biChot(v) ? h('span', { class: 'nhan', title: 'Thuộc kỳ đã chốt số liệu' }, 'Đã chốt kỳ') : h('span', { class: 'nhan tot' }, 'Hiệu lực')))))));
  };
  [timO, dvO, ttO].forEach((o) => o.addEventListener('input', ve));

  main.append(h('div', { class: 'the' },
    h('div', { class: 'hang' },
      h('h2', { class: 'gian' }, laNguoiNhap ? `Vụ của đơn vị ${ctx.nguoi.don_vi}` : 'Tất cả vụ'),
      laNguoiNhap ? h('button', { class: 'chinh', onclick: () => moFormDeNghi(ctx, { loai: 'them' }) }, '+ Đề nghị thêm vụ') : null),
    h('div', { class: 'hang' }, timO, laNguoiNhap ? null : dvO, ttO, dem),
    bang,
    laNguoiNhap ? h('p', { class: 'nhat' }, 'Mọi thay đổi đều phải gửi đề nghị và chờ người duyệt đồng ý; bảng chính không sửa trực tiếp được.') : null));
  ve();
}
