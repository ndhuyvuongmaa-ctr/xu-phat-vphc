// Chờ duyệt (người duyệt + quản trị): trước/sau đặt cạnh nhau, ô đổi tô màu, tích chọn duyệt nhiều vụ một lần.
import { h, xoa, gioVN } from '../dom.js';
import { TRUONG, O_KHAC, NHAN, NHAN_LOAI_DN, hienGiaTri } from '../truong.js';

const TAT_CA = [...TRUONG, ...O_KHAC];
const chuan = (v) => JSON.stringify(v === undefined || v === '' ? null : v);

/** Danh sách các ô: { k, truoc, sau, doi } theo từng loại đề nghị. */
function cacO(d) {
  if (d.loai === 'huy') return [];
  const truoc = d.vu_truoc || {};
  const sau = { ...truoc, ...d.du_lieu };
  const hang = TAT_CA.map((t) => ({ k: t.k, truoc: truoc[t.k], sau: sau[t.k], doi: d.loai === 'them' ? d.du_lieu[t.k] !== undefined && d.du_lieu[t.k] !== null : chuan(truoc[t.k]) !== chuan(sau[t.k]) }));
  // Các lần nộp tiền: đề nghị sửa gửi cả danh sách mới (thay thế)
  const lnMoi = d.du_lieu.lan_nop;
  hang.push({ k: 'lan_nop', truoc: truoc.lan_nop, sau: lnMoi !== undefined ? lnMoi : truoc.lan_nop,
    doi: d.loai === 'them' ? Array.isArray(lnMoi) && lnMoi.length > 0 : lnMoi !== undefined && chuan(truoc.lan_nop) !== chuan(lnMoi) });
  return hang;
}

export async function hien(ctx, main) {
  const ds = (await ctx.api.lay('de_nghi', { sapXep: 'gui_luc' })).filter((d) => d.trang_thai === 'cho');
  const dsVu = await ctx.api.lay('vu');
  const maVu = Object.fromEntries(dsVu.map((v) => [v.id, v]));
  const chon = new Set();
  const khungKq = h('div', {});
  const nutNhieu = h('button', { class: 'chinh', disabled: true }, 'Duyệt các mục đã chọn');

  const capNhatNut = () => { nutNhieu.disabled = chon.size === 0; nutNhieu.textContent = chon.size ? `Duyệt ${chon.size} mục đã chọn` : 'Duyệt các mục đã chọn'; };

  const duyet = async (ids) => {
    if (ids.length > 1 && !(await ctx.xacNhan('Duyệt nhiều đề nghị', `Duyệt ${ids.length} đề nghị đã chọn? Mỗi đề nghị được duyệt riêng và ghi vào nhật ký; duyệt xong không hoàn tác được, chỉ sửa tiếp bằng đề nghị mới.`, `Duyệt ${ids.length} đề nghị`))) return;
    const kq = await ctx.thucHien(() => ctx.api.rpc('duyet_de_nghi', { p_ids: ids }));
    if (!kq) return;
    const hong = kq.filter((x) => !x.ok);
    const tot = kq.filter((x) => x.ok);
    if (tot.length) ctx.thongBao(`Đã duyệt ${tot.length} đề nghị${tot.length === 1 && tot[0].ma_vu ? ` (vụ ${tot[0].ma_vu})` : ''}.`);
    if (hong.length) ctx.thongBao(['Không duyệt được:', h('ul', {}, hong.map((x) => h('li', {}, x.loi)))], 'loi');
    ctx.lamMoi();
  };
  const traLai = async (d) => {
    const lyDo = await ctx.hoiLyDo('Trả lại đề nghị', 'Lý do trả lại (đơn vị sẽ thấy)…');
    if (!lyDo) return;
    if (await ctx.thucHien(() => ctx.api.rpc('tra_lai_de_nghi', { p_id: d.id, p_ly_do: lyDo })) !== undefined) { ctx.thongBao('Đã trả lại đề nghị.'); ctx.lamMoi(); }
  };

  const the = (d) => {
    const hien_tat = { v: false };
    const kv = d.vu_id ? maVu[d.vu_id] : null;
    const thanBang = h('div', {});
    const ve = () => {
      const o = cacO(d);
      const hang = hien_tat.v ? o : o.filter((x) => x.doi);
      xoa(thanBang);
      if (d.loai === 'huy') {
        thanBang.append(h('p', {}, `Đề nghị huỷ vụ ${kv?.ma_vu || d.vu_truoc?.ma_vu}: ${d.vu_truoc?.ten_vi_pham || ''} — ${d.vu_truoc?.hanh_vi || ''}`));
        return;
      }
      thanBang.append(h('div', { class: 'cuon' }, h('table', {},
        h('thead', {}, h('tr', {}, h('th', {}, 'Ô'), h('th', {}, d.loai === 'them' ? '—' : 'Trước'), h('th', {}, 'Sau'))),
        h('tbody', {}, hang.map((x) => h('tr', {},
          h('td', {}, NHAN[x.k]),
          h('td', { class: x.doi && d.loai === 'sua' ? 'cu' : '' }, d.loai === 'them' ? '' : hienGiaTri(x.k, x.truoc)),
          h('td', { class: x.doi ? 'doi' : '' }, hienGiaTri(x.k, x.sau))))))),
        h('button', { class: 'nho', type: 'button', onclick: () => { hien_tat.v = !hien_tat.v; ve(); } }, hien_tat.v ? 'Chỉ hiện ô thay đổi' : 'Hiện tất cả các ô'));
    };
    ve();
    const hop = h('input', { type: 'checkbox', 'aria-label': 'Chọn đề nghị này', onchange: (e) => { e.target.checked ? chon.add(d.id) : chon.delete(d.id); capNhatNut(); } });
    return h('div', { class: 'the de-nghi', 'data-id': d.id },
      h('header', {}, hop,
        h('strong', {}, `${NHAN_LOAI_DN[d.loai]} — ${d.don_vi}`),
        h('span', { class: 'nhat gian' }, `${d.nguoi_gui} · ${gioVN(d.gui_luc)}${kv ? ` · vụ ${kv.ma_vu}` : ''}`),
        h('button', { class: 'nho', onclick: () => traLai(d) }, 'Trả lại'),
        h('button', { class: 'nho chinh', onclick: () => duyet([d.id]) }, 'Duyệt')),
      h('p', {}, h('strong', {}, 'Lý do: '), d.ly_do),
      d.canh_bao?.length ? h('div', { class: 'hop cb' }, 'Cảnh báo: ', h('ul', {}, d.canh_bao.map((c) => h('li', {}, c)))) : null,
      thanBang);
  };

  nutNhieu.addEventListener('click', () => duyet([...chon]));
  main.append(
    h('div', { class: 'hang' },
      h('h2', { class: 'gian' }, `Chờ duyệt (${ds.length})`),
      ds.length ? h('button', { onclick: () => { document.querySelectorAll('.de-nghi input[type=checkbox]').forEach((c) => { c.checked = true; c.dispatchEvent(new Event('change')); }); } }, 'Chọn tất cả') : null,
      nutNhieu),
    khungKq,
    ...(ds.length === 0 ? [h('div', { class: 'the' }, h('p', { class: 'nhat' }, 'Không có đề nghị nào đang chờ.'))] : ds.map(the)));
}
