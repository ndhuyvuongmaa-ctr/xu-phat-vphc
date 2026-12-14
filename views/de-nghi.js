// Hồ sơ đơn vị đã gửi (XP-R2-2, chữ trung tính): Đã gửi / Đã nhận / Cần bổ sung (kèm lý do) và rút hồ sơ chưa được nhận.
import { h, gioVN, ngayVN, dauTrang } from '../dom.js';
import { NHAN_LOAI_DV as NHAN_LOAI_DN, NHAN_TRANG_THAI_DV as NHAN_TRANG_THAI_DN, NHAN } from '../truong.js';
import { moFormDeNghi } from '../form-de-nghi.js';
import { gopLanNop } from '../bao-cao/index.js';
import { lanGuiLai } from '../chao.js';

const LOP = { cho: 'cho', da_duyet: 'tot', tra_lai: 'xau', rut: '' };

export async function hien(ctx, main) {
  const [ds, dsVuTho, dsLanNop, dsKhoa] = await Promise.all([ctx.api.lay('de_nghi', { sapXep: 'gui_luc', giamDan: true }), ctx.api.lay('vu'), ctx.api.lay('lan_nop'), ctx.api.lay('moc_khoa')]);
  const dsVu = gopLanNop(dsVuTho, dsLanNop);
  const chot = dsKhoa.filter((m) => m.dang_khoa).reduce((a, m) => (m.den_ngay > a ? m.den_ngay : a), '') || null;
  const guiLai = (d) => {
    if (d.loai === 'them') { moFormDeNghi(ctx, { loai: 'them', dau: d.du_lieu }); return; }
    const v = dsVu.find((x) => x.id === d.vu_id);
    if (!v || v.trang_thai !== 'hieu_luc') { ctx.thongBao('Vụ không còn hiệu lực, không sửa lại được', 'loi'); return; }
    moFormDeNghi(ctx, { loai: 'sua', vu: v, dau: d.du_lieu, chot: chot && v.ngay_qd && v.ngay_qd <= chot ? chot : null });
  };
  const maVu = Object.fromEntries(dsVu.map((v) => [v.id, v.ma_vu]));
  const moTa = (d) => d.loai === 'them' ? `${d.du_lieu.so_bb || ''} · ${d.du_lieu.ten_vi_pham || ''}`
    : d.loai === 'huy' ? '' : Object.keys(d.du_lieu).map((k) => NHAN[k] || k).join(', ');

  main.append(h('div', { class: 'the' },
    dauTrang('Theo dõi xử lý', `Hồ sơ đơn vị ${ctx.nguoi.don_vi} đã gửi`, 'Hồ sơ vào sổ khi pháp chế nhận. Hồ sơ "Cần bổ sung" bấm "Sửa & gửi lại".'),
    ds.length === 0 ? h('p', { class: 'nhat' }, 'Chưa gửi hồ sơ nào.') : h('div', { class: 'cuon' }, h('table', {},
      h('thead', {}, h('tr', {}, ['Gửi lúc', 'Việc', 'Vụ', 'Nội dung', 'Lý do / ghi chú', 'Trạng thái', ''].map((t) => h('th', {}, t)))),
      h('tbody', {}, ds.map((d) => h('tr', {},
        h('td', {}, gioVN(d.gui_luc)),
        h('td', {}, NHAN_LOAI_DN[d.loai]),
        h('td', { class: 'ma' }, maVu[d.vu_id] || (d.vu_truoc && d.vu_truoc.ma_vu) || '(vụ mới)'),
        h('td', { class: 'dai' }, moTa(d)),
        h('td', { class: 'dai' }, d.ly_do),
        h('td', { class: 'tt' }, h('span', { class: `nhan ${LOP[d.trang_thai]}` }, NHAN_TRANG_THAI_DN[d.trang_thai]),
          d.trang_thai === 'tra_lai' ? h('div', { class: 'hop loi' }, `Cần bổ sung: ${d.ly_do_tra_lai}`) : null,
          d.canh_bao?.length && d.trang_thai === 'cho' ? h('div', { class: 'nhat' }, `Cảnh báo: ${d.canh_bao.join('; ')}`) : null),
        h('td', {}, d.trang_thai === 'tra_lai' && d.loai !== 'huy'
          ? (lanGuiLai(d, ds) ? h('span', { class: 'nhat' }, `Đã gửi lại ngày ${gioVN(lanGuiLai(d, ds).gui_luc).slice(0, 10)}`) : h('button', { class: 'nho chinh', onclick: () => guiLai(d) }, 'Sửa & gửi lại')) : null,   // tránh gửi trùng
          d.trang_thai === 'cho' ? h('button', { class: 'nho', onclick: async () => {
          if (!(await ctx.xacNhan('Rút hồ sơ', `Rút hồ sơ "${NHAN_LOAI_DN[d.loai].toLowerCase()}" này? Bạn có thể sửa và gửi lại sau.`, 'Rút hồ sơ'))) return;
          if (await ctx.thucHien(() => ctx.api.rpc('rut_de_nghi', { p_id: d.id })) !== undefined) { ctx.thongBao('Đã rút hồ sơ. Bạn có thể sửa và gửi lại.'); ctx.lamMoi(); }
        } }, 'Rút') : null))))))));
}
