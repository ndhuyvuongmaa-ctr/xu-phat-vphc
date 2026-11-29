// XP-R2-7 — Danh mục hành vi & khung xử phạt (người duyệt + quản trị sửa, có nhật ký).
// Mỗi dòng: mô tả hành vi · văn bản/điều/khoản/điểm · khung tiền cá nhân (từ–đến) · khung tổ chức · bổ sung · khắc phục ·
// hiệu lực từ / hết hiệu lực. VBPL đổi: "Đóng" dòng cũ (đặt ngày hết hiệu lực) rồi "Mở dòng mới từ dòng này" — KHÔNG xoá.
// Không có con số pháp lý trong mã: bảng bắt đầu TRỐNG, dữ liệu do Quản lý nạp lên kho.
import { h, xoa, tienVN, ngayVN, dauTrang } from '../dom.js';
import { gan_tien } from '../form-de-nghi.js';

const homNay = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const conHieuLuc = (r, ngay = homNay()) => r.hieu_luc_tu <= ngay && (!r.het_hieu_luc || r.het_hieu_luc >= ngay);
const khung = (tu, den) => (tu == null && den == null ? '' : `${tu != null ? tienVN(tu) : '…'} – ${den != null ? tienVN(den) : '…'}`);

export async function hien(ctx, main) {
  const ds = await ctx.api.lay('danh_muc_hanh_vi', { sapXep: 'hieu_luc_tu', giamDan: true });
  const loc = h('select', { 'aria-label': 'Lọc hiệu lực' }, h('option', { value: 'con' }, 'Đang hiệu lực hôm nay'), h('option', { value: 'het' }, 'Đã hết hiệu lực'), h('option', { value: '' }, 'Tất cả'));
  const tim = h('input', { type: 'search', placeholder: 'Tìm hành vi, căn cứ…', 'aria-label': 'Tìm trong danh mục' });
  const bang = h('div', { class: 'cuon' });

  const moForm = (cu, { taoTu } = {}) => {
    const goc = taoTu || cu || {};
    const o = {
      mo_ta: h('textarea', { rows: 3, maxlength: 5000, value: goc.mo_ta || '' }),
      can_cu: h('input', { type: 'text', maxlength: 2000, value: goc.can_cu || '', placeholder: 'vd: điểm a khoản 1 Điều … Nghị định …' }),
      tien_ca_nhan_tu: gan_tien(h('input', { type: 'text', inputmode: 'numeric', value: goc.tien_ca_nhan_tu != null ? tienVN(goc.tien_ca_nhan_tu) : '' })),
      tien_ca_nhan_den: gan_tien(h('input', { type: 'text', inputmode: 'numeric', value: goc.tien_ca_nhan_den != null ? tienVN(goc.tien_ca_nhan_den) : '' })),
      tien_to_chuc_tu: gan_tien(h('input', { type: 'text', inputmode: 'numeric', value: goc.tien_to_chuc_tu != null ? tienVN(goc.tien_to_chuc_tu) : '' })),
      tien_to_chuc_den: gan_tien(h('input', { type: 'text', inputmode: 'numeric', value: goc.tien_to_chuc_den != null ? tienVN(goc.tien_to_chuc_den) : '' })),
      bo_sung: h('input', { type: 'text', maxlength: 2000, value: goc.bo_sung || '' }),
      khac_phuc: h('input', { type: 'text', maxlength: 2000, value: goc.khac_phuc || '' }),
      hieu_luc_tu: h('input', { type: 'date', value: taoTu ? homNay() : (goc.hieu_luc_tu || homNay()) }),
      het_hieu_luc: h('input', { type: 'date', value: taoTu ? '' : (goc.het_hieu_luc || '') }),
    };
    const nhan = { mo_ta: 'Mô tả hành vi', can_cu: 'Văn bản / điều / khoản / điểm', tien_ca_nhan_tu: 'Cá nhân — từ (đồng)', tien_ca_nhan_den: 'Cá nhân — đến (đồng)', tien_to_chuc_tu: 'Tổ chức — từ (đồng)', tien_to_chuc_den: 'Tổ chức — đến (đồng)', bo_sung: 'Hình thức xử phạt bổ sung', khac_phuc: 'Biện pháp khắc phục hậu quả', hieu_luc_tu: 'Hiệu lực từ ngày', het_hieu_luc: 'Hết hiệu lực (để trống = còn hiệu lực)' };
    const loi = h('div', {});
    const lay = () => {
      const so = (el) => { const t = String(el.value).replace(/\D/g, ''); return t === '' ? null : Number(t); };
      const chu = (el) => { const t = el.value.trim(); return t === '' ? null : t; };
      return { mo_ta: chu(o.mo_ta), can_cu: chu(o.can_cu), tien_ca_nhan_tu: so(o.tien_ca_nhan_tu), tien_ca_nhan_den: so(o.tien_ca_nhan_den), tien_to_chuc_tu: so(o.tien_to_chuc_tu), tien_to_chuc_den: so(o.tien_to_chuc_den),
        bo_sung: chu(o.bo_sung), khac_phuc: chu(o.khac_phuc), hieu_luc_tu: o.hieu_luc_tu.value || null, het_hieu_luc: o.het_hieu_luc.value || null };
    };
    const ht = ctx.hopThoai({
      tieuDe: cu ? 'Sửa dòng danh mục' : taoTu ? 'Mở dòng mới (VBPL đổi)' : 'Thêm hành vi vào danh mục', lop: 'rong',
      than: [
        taoTu ? h('div', { class: 'hop cb' }, 'Dòng mới chép nội dung dòng cũ để sửa theo văn bản mới. Nhớ "Đóng" dòng cũ (đặt ngày hết hiệu lực) nếu chưa đóng.') : null,
        h('div', { class: 'luoi' }, Object.entries(o).map(([k, el]) => h('label', { class: `o${k === 'mo_ta' ? ' rong' : ''}` }, h('span', { class: ['mo_ta', 'hieu_luc_tu'].includes(k) ? 'bat-buoc' : '' }, nhan[k]), el))),
        loi],
      nut: [h('button', { type: 'button', onclick: () => ht.dong() }, 'Đóng'), h('button', { type: 'button', class: 'chinh', onclick: async () => {
        const d = lay();
        xoa(loi);
        if (!d.mo_ta || !d.hieu_luc_tu) { loi.append(h('div', { class: 'hop loi' }, 'Cần mô tả hành vi và ngày bắt đầu hiệu lực')); return; }
        if (await ctx.thucHien(() => ctx.api.rpc('luu_danh_muc_hanh_vi', { p_id: cu?.id ?? null, p_du_lieu: d })) !== undefined) { ht.dong(); ctx.thongBao('Đã lưu danh mục.'); ctx.lamMoi(); }
      } }, 'Lưu')],
    });
  };

  const dong = async (r) => {
    const ngay = h('input', { type: 'date', value: homNay(), min: r.hieu_luc_tu, 'aria-label': 'Ngày hết hiệu lực' });
    const ht = ctx.hopThoai({
      tieuDe: 'Đóng dòng danh mục (hết hiệu lực)',
      than: [h('p', {}, r.mo_ta), h('label', { class: 'o' }, h('span', {}, 'Hết hiệu lực từ sau ngày'), ngay), h('p', { class: 'nhat' }, 'Dòng không bị xoá; hồ sơ cũ vẫn tra được. Sau đó có thể "Mở dòng mới" theo văn bản mới.')],
      nut: [h('button', { type: 'button', onclick: () => ht.dong() }, 'Không'), h('button', { type: 'button', class: 'chinh', onclick: async () => {
        if (await ctx.thucHien(() => ctx.api.rpc('dong_danh_muc_hanh_vi', { p_id: r.id, p_het: ngay.value || null })) !== undefined) { ht.dong(); ctx.thongBao('Đã đóng dòng danh mục.'); ctx.lamMoi(); }
      } }, 'Đóng dòng')],
    });
  };

  const ve = () => {
    const tu = tim.value.trim().toLowerCase();
    const loc2 = ds.filter((r) => (!loc.value || (loc.value === 'con' ? conHieuLuc(r) : !conHieuLuc(r))) && (!tu || [r.mo_ta, r.can_cu].some((x) => String(x || '').toLowerCase().includes(tu))));
    xoa(bang).append(loc2.length === 0
      ? h('p', { class: 'trong-rong' }, ds.length ? 'Không có dòng nào khớp bộ lọc.' : 'Danh mục đang trống. Bấm "+ Thêm hành vi" để nhập, hoặc chờ Quản lý nạp dữ liệu sẵn có.')
      : h('table', {},
        h('thead', {}, h('tr', {}, ['Hành vi', 'Căn cứ', 'Khung tiền cá nhân', 'Khung tiền tổ chức', 'Bổ sung', 'Khắc phục', 'Hiệu lực', ''].map((t, i) => h('th', { class: i === 2 || i === 3 ? 'so' : '' }, t)))),
        h('tbody', {}, loc2.map((r) => h('tr', { class: conHieuLuc(r) ? null : 'mo' },
          h('td', { class: 'dai' }, r.mo_ta), h('td', {}, r.can_cu || ''),
          h('td', { class: 'so' }, khung(r.tien_ca_nhan_tu, r.tien_ca_nhan_den)), h('td', { class: 'so' }, khung(r.tien_to_chuc_tu, r.tien_to_chuc_den)),
          h('td', {}, r.bo_sung || ''), h('td', {}, r.khac_phuc || ''),
          h('td', { class: 'tt' }, `${ngayVN(r.hieu_luc_tu)} → ${r.het_hieu_luc ? ngayVN(r.het_hieu_luc) : 'nay'}`, ' ', h('span', { class: `nhan ${conHieuLuc(r) ? 'tot' : ''}` }, conHieuLuc(r) ? 'Hiệu lực' : (r.hieu_luc_tu > homNay() ? 'Chưa tới' : 'Hết hiệu lực'))),
          h('td', { class: 'thao-tac' },
            h('button', { class: 'nho', onclick: () => moForm(r) }, 'Sửa'), ' ',
            !r.het_hieu_luc ? h('button', { class: 'nho', onclick: () => dong(r) }, 'Đóng') : null, ' ',
            h('button', { class: 'nho', title: 'VBPL đổi: tạo dòng mới chép từ dòng này', onclick: () => moForm(null, { taoTu: r }) }, 'Mở dòng mới')))))));
  };
  [loc, tim].forEach((x) => x.addEventListener('input', ve));

  main.append(h('div', { class: 'the' },
    h('div', { class: 'dau-man' },
      dauTrang('Dữ liệu danh mục', 'Danh mục hành vi & khung xử phạt', 'Gợi ý ô "Hành vi" khi thêm vụ việc và tự điền căn cứ. Văn bản đổi thì đóng dòng cũ, mở dòng mới — không xoá.'),
      h('div', { class: 'thao-tac-dau' }, h('button', { class: 'chinh', onclick: () => moForm(null) }, '+ Thêm hành vi'))),
    h('div', { class: 'hang' }, tim, loc, h('span', { class: 'nhat' }, `${ds.length} dòng`)),
    bang));
  ve();
}
