// Form đề nghị thêm / sửa / huỷ vụ (người nhập của đơn vị) + hộp lịch sử vụ.
import { luaChonLinhVuc, coLinhVucDangDung, GOI_Y_TRONG } from './linh-vuc.js';
import { h, xoa, tienVN } from './dom.js';
import { TRUONG, LOAI_LAN_NOP } from './truong.js';
import { bangNhatKy } from './lich-su.js';
import { LY_DO_THEM } from './truong.js';
import { goiYDonViRaQD, canhBaoDonViRaQD } from './don-vi-ra-qd.js';

// Các ô của vụ đã chốt kỳ VẪN được đề nghị đổi (kèm ngày sau ngày chốt)
const MO_SAU_CHOT = new Set(['thi_hanh', 'ngay_thi_hanh', 'hoan_mien_giam', 'ngay_hoan_mien_giam', 'cuong_che', 'ngay_cuong_che', 'khieu_nai', 'ngay_khieu_nai']);
const ngayKe = (iso) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
/** Ô tiền: hiện dấu chấm nghìn khi gõ (ô chữ, không phải type=number nên lăn chuột không đổi số). */
export const gan_tien = (el) => { el.addEventListener('input', () => { const d = el.value.replace(/\D/g, ''); el.value = d ? tienVN(d) : ''; }); return el; };
const chuoiHoacNull = (s) => { const t = String(s ?? '').trim(); return t === '' ? null : t; };

/** Chuẩn hoá để so sánh "ô này có đổi không". */
export function chuan(k, v, kieu) {
  if (kieu === 'so') return Number(v) || 0;
  if (kieu === 'bool') return !!v;
  if (kieu === 'cot_khac' || kieu === 'linh_vuc') return v === undefined || v === null || v === '' ? null : Number(v);
  return v === undefined || v === '' ? null : v;
}

/** Danh sách lần nộp về dạng so sánh được (đã sắp xếp, số biên lai trống = null). */
export const chuanLanNop = (ds) => (ds || [])
  .map((x) => ({ loai: x.loai, so_tien: Number(x.so_tien) || 0, ngay_nop: x.ngay_nop ? String(x.ngay_nop).slice(0, 10) : null, so_bien_lai: chuoiHoacNull(x.so_bien_lai) }))
  .sort((a, b) => `${a.ngay_nop}|${a.loai}|${a.so_tien}`.localeCompare(`${b.ngay_nop}|${b.loai}|${b.so_tien}`));

function dungO(t, giaTri, tuDong) {
  const id = `o-${t.k}`;
  if (t.kieu === 'chon') {
    const khacO = t.khac ? h('input', { type: 'text', id: `o-${t.khac}`, placeholder: 'Gõ nội dung khác…', 'aria-label': `${t.nhan} — khác`, value: giaTri[t.khac] || '' }) : null;
    const nhom = h('div', { class: 'chon-hang', role: 'radiogroup', 'aria-label': t.nhan },
      t.chon.map(([g, nhan]) => h('label', {},
        h('input', { type: 'radio', name: `o-${t.k}`, value: g, checked: (giaTri[t.k] ?? t.macDinh) === g, onchange: () => { if (tuDong.onChon) tuDong.onChon(t.k); } }),
        nhan)));
    const lay = () => nhom.querySelector('input:checked')?.value ?? null;
    return { phanTu: h('div', { class: 'o rong' }, h('span', { class: t.batBuoc ? 'nhat bat-buoc' : 'nhat' }, t.nhan), nhom, khacO), lay,
      layKhac: khacO ? () => chuoiHoacNull(khacO.value) : null, datGiaTri: (g) => { const r = nhom.querySelector(`input[value="${g}"]`); if (r) r.checked = true; } };
  }
  if (t.kieu === 'don_vi_ra_qd') {
    // XP-R5-1: ô chọn + dòng "hệ gợi ý" + cảnh báo vàng khi lệch đơn vị nhập (không chặn). Việc gợi ý/cảnh báo nối ở ganDonViRaQD().
    const sel = h('select', { id, 'aria-label': t.nhan }, h('option', { value: '' }, '— chưa chọn —'),
      t.chon.map(([g, nhan]) => h('option', { value: g, selected: giaTri[t.k] === g }, nhan)));
    const goiY = h('div', { class: 'nhat', 'data-goi-y-dv': '' });
    const canhBao = h('div', { class: 'hop cb', hidden: true, role: 'status' });
    const phanTu = h('label', { class: 'o', for: id }, h('span', {}, t.nhan), sel, goiY, canhBao);
    return { phanTu, sel, goiY, canhBao, lay: () => (sel.value === '' ? null : sel.value) };
  }
  if (t.kieu === 'linh_vuc') {
    // XP-LV: chọn từ danh mục (không gõ tự do)
    const sel = h('select', { id, 'aria-label': t.nhan }, h('option', { value: '' }, '— chọn lĩnh vực —'),
      luaChonLinhVuc(giaTri[t.k]).map(([g, nhan]) => h('option', { value: g, selected: Number(giaTri[t.k]) === g }, nhan)));
    const co = coLinhVucDangDung();
    const phanTu = h('label', { class: 'o', for: id }, h('span', {}, t.nhan, co ? h('span', { class: 'nhat' }, ' (bắt buộc với vụ mới)') : null), sel, co ? null : h('span', { class: 'nhat' }, GOI_Y_TRONG));
    return { phanTu, lay: () => (sel.value === '' ? null : Number(sel.value)) };
  }
  if (t.kieu === 'cot_khac') {
    // Chỉ hiện khi kết quả vụ = "khác"; bắt buộc chọn để biểu luôn cân
    const sel = h('select', { id, 'aria-label': t.nhan }, h('option', { value: '' }, '— chọn cột —'),
      t.chon.map(([g, nhan]) => h('option', { value: g, selected: Number(giaTri[t.k]) === g }, nhan)));
    const phanTu = h('label', { class: 'o rong', for: id }, h('span', { class: 'bat-buoc' }, t.nhan), sel);
    return { phanTu, lay: () => (sel.value === '' ? null : Number(sel.value)), hien: (bat) => { phanTu.style.display = bat ? '' : 'none'; } };
  }
  if (t.kieu === 'bool') {
    const o = h('input', { type: 'checkbox', id, checked: !!giaTri[t.k] });
    return { phanTu: h('div', { class: 'o' }, h('span', {}, ' '), h('label', { class: 'chon-hang', for: id }, o, t.nhan)), lay: () => o.checked };
  }
  let o;
  if (t.kieu === 'chu_dai') o = h('textarea', { id, rows: 2, maxlength: 5000, style: 'min-height:48px', value: giaTri[t.k] ?? '' });
  else if (t.kieu === 'ngay') o = h('input', { type: 'date', id, value: giaTri[t.k] ?? '' });
  else if (t.kieu === 'so') o = gan_tien(h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', id, value: tienVN(giaTri[t.k] ?? 0) }));
  else o = h('input', { type: 'text', id, maxlength: 2000, value: giaTri[t.k] ?? '' });
  if (t.k === 'so_qd') o.addEventListener('input', () => tuDong.onSoQD && tuDong.onSoQD(o.value));
  const lay = () => (t.kieu === 'so' ? Number(String(o.value).replace(/[^\d]/g, '')) || 0 : t.kieu === 'ngay' ? (o.value || null) : chuoiHoacNull(o.value));
  return { phanTu: h('label', { class: `o${t.kieu === 'chu_dai' ? ' rong' : ''}`, for: id }, h('span', { class: t.batBuoc ? 'bat-buoc' : '' }, t.nhan), o), lay };
}

/**
 * XP-R5-1: nối ô "Người ra quyết định" → gợi ý "Đơn vị ban hành quyết định" (người nhập sửa tay được; đã sửa tay thì không ghi đè),
 * và hiện cảnh báo vàng khi đơn vị ban hành không khớp đơn vị nhập.
 */
function ganDonViRaQD(cac, donViNhap, daCoGiaTri) {
  const o = cac.don_vi_ra_qd; const nguoi = cac.nguoi_ra_qd?.phanTu.querySelector('input');
  if (!o || !nguoi) return;
  let tay = daCoGiaTri;   // đã có giá trị sẵn (sửa vụ) hoặc người dùng tự chọn → không tự ghi đè
  const capNhat = () => {
    const g = goiYDonViRaQD(nguoi.value, donViNhap);
    o.goiY.textContent = g ? `Hệ gợi ý: ${g} (từ chức vụ người ra quyết định)${o.sel.value === g ? '' : ' — bấm chọn nếu đúng'}` : '';
    const cb = canhBaoDonViRaQD(o.sel.value, donViNhap);
    o.canhBao.hidden = !cb; o.canhBao.textContent = cb || '';
  };
  nguoi.addEventListener('input', () => { if (!tay) { const g = goiYDonViRaQD(nguoi.value, donViNhap); o.sel.value = g || ''; } capNhat(); });
  o.sel.addEventListener('change', () => { tay = o.sel.value !== ''; capNhat(); });
  capNhat();
}

/** Bảng nhập các lần nộp tiền (nhiều đợt). Ngày nộp bắt buộc. */
export function dungLanNop(dsBanDau, chot) {
  const thanh = h('div', {});
  const hang = [];
  const ve = () => {
    xoa(thanh);
    if (!hang.length) thanh.append(h('p', { class: 'nhat' }, 'Chưa có lần nộp nào.'));
    hang.forEach((x, i) => thanh.append(h('div', { class: 'hang', style: 'align-items:end' },
      h('label', { class: 'o' }, 'Loại khoản', x.loai),
      h('label', { class: 'o' }, 'Số tiền (đồng)', x.soTien),
      h('label', { class: 'o' }, h('span', { class: 'bat-buoc' }, 'Ngày nộp'), x.ngay),
      h('label', { class: 'o' }, 'Số biên lai', x.bienLai),
      x.cu && chot ? h('span', { class: 'nhan' }, 'đã chốt') : h('button', { type: 'button', class: 'nho nguy', 'aria-label': `Xoá lần nộp ${i + 1}`, onclick: () => { hang.splice(i, 1); ve(); } }, 'Xoá'))));
  };
  const them = (x = {}) => {
    hang.push({
      loai: h('select', { 'aria-label': 'Loại khoản' }, LOAI_LAN_NOP.map(([g, n]) => h('option', { value: g, selected: (x.loai || 'tien_phat') === g }, n))),
      soTien: gan_tien(h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', 'aria-label': 'Số tiền', value: x.so_tien ? tienVN(x.so_tien) : '' })),
      ngay: h('input', { type: 'date', 'aria-label': 'Ngày nộp', min: chot ? ngayKe(chot) : null, value: x.ngay_nop ? String(x.ngay_nop).slice(0, 10) : '' }),
      bienLai: h('input', { type: 'text', maxlength: 200, 'aria-label': 'Số biên lai', value: x.so_bien_lai ?? '' }),
    });
    ve();
  };
  (dsBanDau || []).forEach((x) => hang.push({
    cu: true,
    loai: h('select', { 'aria-label': 'Loại khoản', disabled: !!chot }, LOAI_LAN_NOP.map(([g, n]) => h('option', { value: g, selected: x.loai === g }, n))),
    soTien: gan_tien(h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', 'aria-label': 'Số tiền', disabled: !!chot, value: x.so_tien ? tienVN(x.so_tien) : '' })),
    ngay: h('input', { type: 'date', 'aria-label': 'Ngày nộp', disabled: !!chot, value: x.ngay_nop ? String(x.ngay_nop).slice(0, 10) : '' }),
    bienLai: h('input', { type: 'text', maxlength: 200, 'aria-label': 'Số biên lai', disabled: !!chot, value: x.so_bien_lai ?? '' }),
  }));
  ve();
  const phanTu = h('fieldset', {}, h('legend', {}, h('span', { class: 'so-muc' }, '05'), 'Các lần nộp tiền'),
    h('p', { class: 'nhat' }, 'Mỗi lần nộp ghi một dòng (nộp nhiều đợt thì thêm dòng). Ngày nộp bắt buộc — báo cáo cộng tiền theo ngày từng lần. Chỉ ghi khi vụ đã có quyết định.'),
    chot ? h('p', { class: 'hop cb' }, `Vụ thuộc kỳ đã chốt đến hết ngày ${chot.slice(8, 10)}/${chot.slice(5, 7)}/${chot.slice(0, 4)}: các lần nộp cũ giữ nguyên; chỉ được thêm lần nộp có ngày nộp sau ngày chốt.`) : null,
    thanh, h('button', { type: 'button', onclick: () => them() }, '+ Thêm lần nộp'));
  const lay = () => hang
    .map((x) => ({ loai: x.loai.value, so_tien: Number(String(x.soTien.value).replace(/[^\d]/g, '')) || 0, ngay_nop: x.ngay.value || null, so_bien_lai: chuoiHoacNull(x.bienLai.value) }))
    .filter((x) => x.so_tien || x.ngay_nop || x.so_bien_lai);   // dòng trống hoàn toàn thì bỏ
  return { phanTu, lay };
}

/** XP-R2-7: ô "Hành vi" gợi ý từ danh mục hành vi còn hiệu lực tại ngày lập biên bản; chọn xong tự điền căn cứ
 *  (và bổ sung / khắc phục nếu đang trống). Vẫn gõ tự do được. Danh mục trống thì không hiện gì. */
async function ganGoiYHanhVi(ctx, cac) {
  let ds = [];
  try { ds = await ctx.api.lay('danh_muc_hanh_vi'); } catch { return; }
  if (!ds.length) return;
  const o = cac.hanh_vi.phanTu.querySelector('textarea');
  const ngayO = cac.ngay_bb.phanTu.querySelector('input');
  const canCu = cac.can_cu.phanTu.querySelector('textarea, input');
  const boSung = cac.phat_bo_sung.phanTu.querySelector('input');
  const khacPhuc = cac.khac_phuc.phanTu.querySelector('input');
  const hop = h('ul', { class: 'goi-y', role: 'listbox', 'aria-label': 'Gợi ý từ danh mục hành vi', hidden: true });
  o.after(hop);
  o.setAttribute('aria-autocomplete', 'list');
  let dangChon = false;
  const conHL = (r, ngay) => r.hieu_luc_tu <= ngay && (!r.het_hieu_luc || r.het_hieu_luc >= ngay);
  const khung = (a, b) => (a == null && b == null ? '' : `${a != null ? tienVN(a) : '…'}–${b != null ? tienVN(b) : '…'}`);
  const chon = (r) => {
    o.value = r.mo_ta;
    if (canCu) canCu.value = r.can_cu || canCu.value;
    if (boSung && !boSung.value.trim() && r.bo_sung) boSung.value = r.bo_sung;
    if (khacPhuc && !khacPhuc.value.trim() && r.khac_phuc) khacPhuc.value = r.khac_phuc;
    hop.hidden = true;
    dangChon = true; o.dispatchEvent(new Event('input', { bubbles: true })); dangChon = false;   // cập nhật tiến độ form, không mở lại gợi ý
  };
  const ve = () => {
    const tu = o.value.trim().toLowerCase();
    const ngay = ngayO?.value || new Date().toISOString().slice(0, 10);
    const kq = tu.length < 2 ? [] : ds.filter((r) => conHL(r, ngay) && `${r.mo_ta} ${r.can_cu || ''}`.toLowerCase().includes(tu)).slice(0, 6);
    xoa(hop);
    kq.forEach((r) => hop.append(h('li', { role: 'option', tabindex: -1, onmousedown: (e) => { e.preventDefault(); chon(r); }, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); chon(r); } } },
      h('strong', {}, r.mo_ta), h('span', { class: 'nhat' }, [r.can_cu, r.tien_ca_nhan_tu != null || r.tien_ca_nhan_den != null ? `cá nhân ${khung(r.tien_ca_nhan_tu, r.tien_ca_nhan_den)} đ` : '', r.tien_to_chuc_tu != null || r.tien_to_chuc_den != null ? `tổ chức ${khung(r.tien_to_chuc_tu, r.tien_to_chuc_den)} đ` : ''].filter(Boolean).join(' · ')))));
    hop.hidden = !kq.length;
  };
  o.addEventListener('input', () => { if (!dangChon) ve(); });
  o.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' && !hop.hidden) { e.preventDefault(); hop.querySelector('li')?.focus(); } if (e.key === 'Escape') hop.hidden = true; });
  hop.addEventListener('keydown', (e) => {
    const li = document.activeElement;
    if (e.key === 'ArrowDown') { e.preventDefault(); li.nextElementSibling?.focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); (li.previousElementSibling || o).focus(); }
    if (e.key === 'Escape') { hop.hidden = true; o.focus(); }
  });
  o.addEventListener('blur', () => setTimeout(() => { if (!hop.contains(document.activeElement)) hop.hidden = true; }, 150));
}

/** Mở form. loai: 'them' | 'sua'. Với 'sua' truyền vu (dòng hiện tại, có thể kèm vu.lan_nop).
 *  dau: giá trị điền sẵn (vd sửa lại đề nghị bị trả); chot: ngày chốt (ISO) nếu vụ thuộc kỳ đã chốt. */
export function moFormDeNghi(ctx, { loai, vu, dau, chot }) {
  const goc = vu || {};
  const dienSan = { ...goc, ...(dau || {}) };
  const cac = {};
  const tuDong = {
    // Gõ số QĐ -> tự chọn "đã ra quyết định" (và ngược lại) cho đỡ phải tick tay
    onSoQD: (giaTri) => {
      const ql = cac.ket_qua_vu; if (!ql) return;
      const hienTai = ql.lay();
      if (giaTri.trim() && hienTai === 'chua_ra_qd') ql.datGiaTri('da_ra_qd');
      else if (!giaTri.trim() && hienTai === 'da_ra_qd') ql.datGiaTri('chua_ra_qd');
      tuDong.onChon('ket_qua_vu');
    },
    // Chọn kết quả "khác" -> hiện ô chọn cột Biểu 01
    onChon: (k) => { if (k === 'ket_qua_vu' && cac.ket_qua_khac_cot) cac.ket_qua_khac_cot.hien(cac.ket_qua_vu.lay() === 'khac'); },
  };
  const nhomHienThi = [];
  for (const t of TRUONG) {
    if (!nhomHienThi.includes(t.nhom)) nhomHienThi.push(t.nhom);
    cac[t.k] = dungO(t, dienSan, tuDong);
    if (chot) {   // kỳ đã chốt: khoá các ô không được đổi; ô ngày của nhóm cờ phải sau ngày chốt
      cac[t.k].phanTu.querySelectorAll('input,select,textarea').forEach((e) => {
        if (!MO_SAU_CHOT.has(t.k)) e.disabled = true;
        else if (t.kieu === 'ngay') e.min = ngayKe(chot);
      });
    }
  }
  tuDong.onChon('ket_qua_vu');
  if (!chot) ganDonViRaQD(cac, vu?.don_vi || ctx.nguoi.don_vi, !!dienSan.don_vi_ra_qd);
  const lanNop = dungLanNop(dau?.lan_nop ? [...(goc.lan_nop || []), ...dau.lan_nop.filter((x) => !(goc.lan_nop || []).some((y) => JSON.stringify(chuanLanNop([y])) === JSON.stringify(chuanLanNop([x]))))] : goc.lan_nop, chot);
  const khungLoi = h('div', {});
  // XP-R2-2: thêm mới KHÔNG cần lý do (hệ tự ghi "Thêm vụ việc mới"); sửa thì bắt buộc để pháp chế hiểu vì sao đổi
  const canLyDo = loai !== 'them';
  const lyDo = h('textarea', { id: 'o-ly-do', maxlength: 2000, placeholder: canLyDo ? 'Vì sao sửa? (bắt buộc — pháp chế đọc để hiểu thay đổi)' : 'Ghi chú cho pháp chế (không bắt buộc)', 'aria-label': canLyDo ? 'Lý do sửa' : 'Ghi chú' });

  const thuThap = () => {
    const kq = {};
    for (const t of TRUONG) {
      kq[t.k] = cac[t.k].lay();
      if (t.khac) kq[t.khac] = cac[t.k].layKhac();
    }
    return kq;
  };

  const gui = async () => {
    xoa(khungLoi);
    if (canLyDo && !lyDo.value.trim()) { khungLoi.append(h('div', { class: 'hop loi' }, 'Phải ghi lý do sửa')); lyDo.focus(); return; }
    const tatCa = thuThap();
    const dsNop = lanNop.lay();
    let duLieu;
    if (loai === 'them') {
      duLieu = Object.fromEntries(Object.entries(tatCa).filter(([, v]) => v !== null));
      if (dsNop.length) duLieu.lan_nop = dsNop;
    } else {
      duLieu = {};
      for (const [k, v] of Object.entries(tatCa)) {
        const kieu = TRUONG.find((t) => t.k === k)?.kieu || 'chu';
        if (JSON.stringify(chuan(k, v, kieu)) !== JSON.stringify(chuan(k, goc[k], kieu))) duLieu[k] = v;
      }
      // Lần nộp: nếu có đổi thì gửi CẢ danh sách mới (thay thế)
      if (JSON.stringify(chuanLanNop(dsNop)) !== JSON.stringify(chuanLanNop(goc.lan_nop))) duLieu.lan_nop = dsNop;
      if (!Object.keys(duLieu).length) { khungLoi.append(h('div', { class: 'hop loi' }, 'Chưa có ô nào thay đổi')); return; }
    }
    const kq = await ctx.thucHien(() => ctx.api.rpc('gui_de_nghi', { p_loai: loai, p_vu_id: vu?.id ?? null, p_du_lieu: duLieu, p_ly_do: lyDo.value.trim() || LY_DO_THEM }));
    if (!kq) return;
    if (!kq.ok) {
      khungLoi.append(h('div', { class: 'hop loi' }, 'Chưa gửi được — sửa các lỗi sau:', h('ul', {}, kq.loi.map((l) => h('li', {}, l)))));
      if (kq.canh_bao?.length) khungLoi.append(h('div', { class: 'hop cb' }, h('ul', {}, kq.canh_bao.map((l) => h('li', {}, l)))));
      khungLoi.scrollIntoView({ block: 'nearest' });
      return;
    }
    ht.dong();
    ctx.thongBao(kq.canh_bao?.length ? ['Đã gửi hồ sơ cho pháp chế. Lưu ý: ', kq.canh_bao.join('; ')] : 'Đã gửi hồ sơ cho pháp chế.', kq.canh_bao?.length ? 'cb' : 'ok');
    ctx.diDen('de_nghi');
  };

  // ----- Cột phải (theo bản Stitch): tiến độ nhập liệu + quy trình + lời nhắc — tính từ chính các ô của form -----
  const batBuoc = TRUONG.filter((t) => t.batBuoc);
  const daDien = (t) => { const v = cac[t.k].lay(); return v !== null && v !== undefined && String(v).trim() !== ''; };
  const soTienDo = h('strong', {});
  const thanhTienDo = h('span', {});
  const buoc = (chu) => { const el = h('li', {}, h('span', { class: 'dau-buoc', 'aria-hidden': 'true' }), chu); return el; };
  const b1 = buoc('Nhập đủ các trường bắt buộc (*)');
  const b2 = buoc(canLyDo ? 'Ghi lý do sửa' : 'Ghi chú cho pháp chế (nếu cần)');
  const b3 = buoc('Gửi hồ sơ — pháp chế đối chiếu');
  const b4 = buoc('Pháp chế nhận — hồ sơ vào sổ, ghi nhật ký');
  const capNhatTienDo = () => {
    const n = batBuoc.filter(daDien).length;
    soTienDo.textContent = `${n}/${batBuoc.length}`;
    thanhTienDo.style.width = `${Math.round((n / batBuoc.length) * 100)}%`;
    b1.classList.toggle('xong', n === batBuoc.length);
    b2.classList.toggle('xong', !canLyDo || !!lyDo.value.trim());
  };
  const ray = h('aside', { class: 'ray ray-form' },
    h('div', { class: 'the' }, h('div', { class: 'nhan-so' }, 'Tiến độ nhập liệu'),
      h('div', { class: 'tien-do-dong' }, soTienDo, h('span', { class: 'nhat' }, 'trường bắt buộc')),
      h('div', { class: 'thanh-tien-do' }, thanhTienDo)),
    h('div', { class: 'the' }, h('h3', {}, 'Quy trình xử lý hồ sơ'), h('ol', { class: 'ds-buoc' }, b1, b2, b3, b4)),
    h('div', { class: 'the' }, h('h3', {}, 'Lời nhắc'),
      h('ul', { class: 'ds-dau' },
        loai === 'them' ? h('li', {}, 'Mã vụ tự sinh theo đơn vị + ngày lập biên bản khi được duyệt.') : h('li', {}, 'Chỉ các ô bạn thay đổi mới được gửi; đổi ngày lập biên bản thì mã vụ đổi theo.'),
        h('li', {}, 'Gõ số quyết định thì kết quả vụ tự chuyển sang "Đã ra quyết định xử phạt".'),
        h('li', {}, 'Số tiền chỉ gõ số, hệ tự thêm dấu chấm nghìn.'),
        h('li', {}, 'Nộp tiền nhiều đợt: mỗi đợt một dòng, ngày nộp bắt buộc.'))));

  const ht = ctx.hopThoai({
    tieuDe: loai === 'them' ? 'Thêm vụ việc' : `Sửa hồ sơ ${goc.ma_vu}`,
    lop: 'rong',
    than: h('div', { class: 'form-2cot' }, h('div', { class: 'cot-form', oninput: () => capNhatTienDo(), onchange: () => capNhatTienDo() },
      h('div', { class: 'hop nhac' }, h('strong', {}, 'Lời nhắc: '), 'kiểm tra các trường có dấu * trước khi gửi. Hồ sơ vào sổ sau khi pháp chế nhận; mọi thay đổi đều ghi nhật ký.'),
      loai === 'sua' ? h('p', { class: 'nhat' }, 'Chỉ các ô bạn thay đổi mới được gửi. Mã vụ sẽ tự đổi nếu bạn đổi ngày lập biên bản.') : null,
      chot ? h('div', { class: 'hop cb' }, `Vụ này thuộc kỳ đã chốt đến hết ngày ${chot.slice(8, 10)}/${chot.slice(5, 7)}/${chot.slice(0, 4)}. Bạn chỉ sửa được tình trạng thi hành, cờ hoãn/cưỡng chế/khiếu nại (kèm ngày sau ngày chốt) và thêm lần nộp mới. Muốn sửa thông tin khác cần người duyệt mở khoá.`) : null,
      nhomHienThi.map((nh, i) => h('fieldset', {}, h('legend', {}, h('span', { class: 'so-muc' }, String(i + 1).padStart(2, '0')), TIEU_DE_NHOM[nh] || nh),
        h('div', { class: 'luoi' }, TRUONG.filter((t) => t.nhom === nh).map((t) => cac[t.k].phanTu)))),
      lanNop.phanTu,
      h('fieldset', {}, h('legend', {}, h('span', { class: 'so-muc' }, '06'), h('span', { class: canLyDo ? 'bat-buoc' : '' }, canLyDo ? 'Lý do sửa' : 'Ghi chú cho pháp chế')), lyDo),
      khungLoi), ray),
    nut: [h('button', { type: 'button', onclick: () => ht.dong() }, 'Đóng'), h('button', { class: 'chinh', type: 'button', onclick: gui }, 'Gửi hồ sơ')],
  });
  capNhatTienDo();
  if (!chot) ganGoiYHanhVi(ctx, cac);
}

const TIEU_DE_NHOM = { 'Biên bản': 'Thông tin biên bản', 'Người / tổ chức vi phạm': 'Đối tượng & hành vi vi phạm', 'Quyết định xử phạt': 'Quyết định & biện pháp xử phạt', 'Thi hành': 'Thi hành & thu nộp' };

/** Đề nghị huỷ vụ (chỉ cần lý do). */
export async function moFormHuy(ctx, vu) {
  const lyDo = await ctx.hoiLyDo(`Huỷ hồ sơ ${vu.ma_vu}`, 'Vì sao huỷ? (bắt buộc) Vụ không bị xoá, chỉ chuyển sang "đã huỷ" sau khi pháp chế nhận.');
  if (!lyDo) return;
  const kq = await ctx.thucHien(() => ctx.api.rpc('gui_de_nghi', { p_loai: 'huy', p_vu_id: vu.id, p_du_lieu: {}, p_ly_do: lyDo }));
  if (kq?.ok) { ctx.thongBao('Đã gửi hồ sơ huỷ cho pháp chế.'); ctx.diDen('de_nghi'); }
}

/** Hộp lịch sử của một vụ (từ nhật ký). */
export async function moLichSu(ctx, vu) {
  const ds = (await ctx.api.lay('nhat_ky', { sapXep: 'id', giamDan: true })).filter((r) => r.vu_id === vu.id);
  ctx.hopThoai({ tieuDe: `Lịch sử vụ ${vu.ma_vu}`, than: ds.length ? bangNhatKy(ds) : h('p', { class: 'nhat' }, 'Chưa có lịch sử.') });
}
