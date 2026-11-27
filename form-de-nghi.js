// Form đề nghị thêm / sửa / huỷ vụ (người nhập của đơn vị) + hộp lịch sử vụ.
import { h, xoa, tienVN } from './dom.js';
import { TRUONG, LOAI_LAN_NOP } from './truong.js';
import { bangNhatKy } from './lich-su.js';

// Các ô của vụ đã chốt kỳ VẪN được đề nghị đổi (kèm ngày sau ngày chốt)
const MO_SAU_CHOT = new Set(['thi_hanh', 'ngay_thi_hanh', 'hoan_mien_giam', 'ngay_hoan_mien_giam', 'cuong_che', 'ngay_cuong_che', 'khieu_nai', 'ngay_khieu_nai']);
const ngayKe = (iso) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
/** Ô tiền: hiện dấu chấm nghìn khi gõ (ô chữ, không phải type=number nên lăn chuột không đổi số). */
const gan_tien = (el) => { el.addEventListener('input', () => { const d = el.value.replace(/\D/g, ''); el.value = d ? tienVN(d) : ''; }); return el; };
const chuoiHoacNull = (s) => { const t = String(s ?? '').trim(); return t === '' ? null : t; };

/** Chuẩn hoá để so sánh "ô này có đổi không". */
function chuan(k, v, kieu) {
  if (kieu === 'so') return Number(v) || 0;
  if (kieu === 'bool') return !!v;
  if (kieu === 'cot_khac') return v === undefined || v === null || v === '' ? null : Number(v);
  return v === undefined || v === '' ? null : v;
}

/** Danh sách lần nộp về dạng so sánh được (đã sắp xếp, số biên lai trống = null). */
const chuanLanNop = (ds) => (ds || [])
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

/** Bảng nhập các lần nộp tiền (nhiều đợt). Ngày nộp bắt buộc. */
function dungLanNop(dsBanDau, chot) {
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
  const phanTu = h('fieldset', {}, h('legend', {}, 'Các lần nộp tiền'),
    h('p', { class: 'nhat' }, 'Mỗi lần nộp ghi một dòng (nộp nhiều đợt thì thêm dòng). Ngày nộp bắt buộc — báo cáo cộng tiền theo ngày từng lần. Chỉ ghi khi vụ đã có quyết định.'),
    chot ? h('p', { class: 'hop cb' }, `Vụ thuộc kỳ đã chốt đến hết ngày ${chot.slice(8, 10)}/${chot.slice(5, 7)}/${chot.slice(0, 4)}: các lần nộp cũ giữ nguyên; chỉ được thêm lần nộp có ngày nộp sau ngày chốt.`) : null,
    thanh, h('button', { type: 'button', onclick: () => them() }, '+ Thêm lần nộp'));
  const lay = () => hang
    .map((x) => ({ loai: x.loai.value, so_tien: Number(String(x.soTien.value).replace(/[^\d]/g, '')) || 0, ngay_nop: x.ngay.value || null, so_bien_lai: chuoiHoacNull(x.bienLai.value) }))
    .filter((x) => x.so_tien || x.ngay_nop || x.so_bien_lai);   // dòng trống hoàn toàn thì bỏ
  return { phanTu, lay };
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
  const lanNop = dungLanNop(dau?.lan_nop ? [...(goc.lan_nop || []), ...dau.lan_nop.filter((x) => !(goc.lan_nop || []).some((y) => JSON.stringify(chuanLanNop([y])) === JSON.stringify(chuanLanNop([x]))))] : goc.lan_nop, chot);
  const khungLoi = h('div', {});
  const lyDo = h('textarea', { id: 'o-ly-do', maxlength: 2000, placeholder: 'Vì sao thêm / sửa? (bắt buộc, sẽ lưu vào nhật ký)', 'aria-label': 'Lý do' });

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
    if (!lyDo.value.trim()) { khungLoi.append(h('div', { class: 'hop loi' }, 'Phải ghi lý do')); lyDo.focus(); return; }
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
    const kq = await ctx.thucHien(() => ctx.api.rpc('gui_de_nghi', { p_loai: loai, p_vu_id: vu?.id ?? null, p_du_lieu: duLieu, p_ly_do: lyDo.value.trim() }));
    if (!kq) return;
    if (!kq.ok) {
      khungLoi.append(h('div', { class: 'hop loi' }, 'Chưa gửi được — sửa các lỗi sau:', h('ul', {}, kq.loi.map((l) => h('li', {}, l)))));
      if (kq.canh_bao?.length) khungLoi.append(h('div', { class: 'hop cb' }, h('ul', {}, kq.canh_bao.map((l) => h('li', {}, l)))));
      khungLoi.scrollIntoView({ block: 'nearest' });
      return;
    }
    ht.dong();
    ctx.thongBao(kq.canh_bao?.length ? ['Đã gửi đề nghị, chờ người duyệt. Lưu ý: ', kq.canh_bao.join('; ')] : 'Đã gửi đề nghị, chờ người duyệt.', kq.canh_bao?.length ? 'cb' : 'ok');
    ctx.diDen('de_nghi');
  };

  const ht = ctx.hopThoai({
    tieuDe: loai === 'them' ? 'Đề nghị thêm vụ mới' : `Đề nghị sửa vụ ${goc.ma_vu}`,
    than: [
      loai === 'sua' ? h('p', { class: 'nhat' }, 'Chỉ các ô bạn thay đổi mới được gửi. Mã vụ sẽ tự đổi nếu bạn đổi ngày lập biên bản.') : null,
      chot ? h('div', { class: 'hop cb' }, `Vụ này thuộc kỳ đã chốt đến hết ngày ${chot.slice(8, 10)}/${chot.slice(5, 7)}/${chot.slice(0, 4)}. Bạn chỉ sửa được tình trạng thi hành, cờ hoãn/cưỡng chế/khiếu nại (kèm ngày sau ngày chốt) và thêm lần nộp mới. Muốn sửa thông tin khác cần người duyệt mở khoá.`) : null,
      nhomHienThi.map((nh) => h('fieldset', {}, h('legend', {}, nh),
        h('div', { class: 'luoi' }, TRUONG.filter((t) => t.nhom === nh).map((t) => cac[t.k].phanTu)))),
      lanNop.phanTu,
      h('label', { class: 'o' }, h('span', { class: 'bat-buoc' }, 'Lý do'), lyDo),
      khungLoi,
    ],
    nut: [h('button', { type: 'button', onclick: () => ht.dong() }, 'Đóng'), h('button', { class: 'chinh', type: 'button', onclick: gui }, 'Gửi đề nghị')],
  });
}

/** Đề nghị huỷ vụ (chỉ cần lý do). */
export async function moFormHuy(ctx, vu) {
  const lyDo = await ctx.hoiLyDo(`Đề nghị huỷ vụ ${vu.ma_vu}`, 'Vì sao huỷ? Vụ không bị xoá, chỉ chuyển sang "đã huỷ" sau khi được duyệt.');
  if (!lyDo) return;
  const kq = await ctx.thucHien(() => ctx.api.rpc('gui_de_nghi', { p_loai: 'huy', p_vu_id: vu.id, p_du_lieu: {}, p_ly_do: lyDo }));
  if (kq?.ok) { ctx.thongBao('Đã gửi đề nghị huỷ, chờ người duyệt.'); ctx.diDen('de_nghi'); }
}

/** Hộp lịch sử của một vụ (từ nhật ký). */
export async function moLichSu(ctx, vu) {
  const ds = (await ctx.api.lay('nhat_ky', { sapXep: 'id', giamDan: true })).filter((r) => r.vu_id === vu.id);
  ctx.hopThoai({ tieuDe: `Lịch sử vụ ${vu.ma_vu}`, than: ds.length ? bangNhatKy(ds) : h('p', { class: 'nhat' }, 'Chưa có lịch sử.') });
}
