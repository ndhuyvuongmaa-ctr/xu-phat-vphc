// Hồ sơ chờ duyệt (người duyệt + quản trị) — XP-R2-3: duyệt nhanh, không đảo mắt.
// Hồ sơ MỚI: 1 thẻ đọc liền như 1 dòng sổ, gom nhóm Biên bản / Đối tượng / Hành vi / Quyết định / Tiền & thi hành (ô trống ẩn).
// Hồ sơ SỬA: chỉ hiện các ô ĐỔI, mỗi ô 1 dòng "Nhãn: cũ (gạch) → mới (tô tím)"; ô không đổi gom lại, bấm mở được.
// Cảnh báo ngay trên đầu thẻ; nút Duyệt / Cần bổ sung trên thẻ; vẫn tích chọn duyệt nhiều + thanh đáy.
// Phím tắt: J/K chuyển thẻ, A duyệt thẻ đang chọn, R trả lại (cần bổ sung).
import { tenLinhVuc } from '../linh-vuc.js';
import { h, xoa, gioVN, ngayVN, tienVN, dauTrang } from '../dom.js';
import { TRUONG, O_KHAC, NHAN, NHAN_LOAI_DN, hienGiaTri, LOAI_NHAN } from '../truong.js';

const TAT_CA = [...TRUONG, ...O_KHAC];
const chuan = (v) => JSON.stringify(v === undefined || v === '' ? null : v);
const coGT = (v) => v !== null && v !== undefined && v !== '' && v !== false && !(Array.isArray(v) && !v.length);

/** Các ô của đề nghị: { k, truoc, sau, doi }. */
function cacO(d) {
  if (d.loai === 'huy') return [];
  const truoc = d.vu_truoc || {};
  const sau = { ...truoc, ...d.du_lieu };
  const hang = TAT_CA.map((t) => ({ k: t.k, truoc: truoc[t.k], sau: sau[t.k], doi: d.loai === 'them' ? coGT(d.du_lieu[t.k]) : chuan(truoc[t.k]) !== chuan(sau[t.k]) }));
  const lnMoi = d.du_lieu.lan_nop;
  hang.push({ k: 'lan_nop', truoc: truoc.lan_nop, sau: lnMoi !== undefined ? lnMoi : truoc.lan_nop,
    doi: d.loai === 'them' ? Array.isArray(lnMoi) && lnMoi.length > 0 : lnMoi !== undefined && chuan(truoc.lan_nop) !== chuan(lnMoi) });
  return hang;
}

/** Thẻ hồ sơ mới: đọc liền như một dòng sổ. */
function theMoi(x) {
  const gop = (...ds) => ds.filter((s) => s && String(s).trim()).join(' · ');
  const loai = x.loai_doi_tuong === 'khac' && x.loai_doi_tuong_khac ? `Khác: ${x.loai_doi_tuong_khac}` : LOAI_NHAN[x.loai_doi_tuong];
  const nhom = [
    ['Biên bản', gop(x.so_bb, x.ngay_bb && `ngày ${ngayVN(x.ngay_bb)}`, x.nguoi_lap_bb)],
    ['Đối tượng', gop(x.ten_vi_pham, loai, x.quoc_tich)],
    ['Hành vi', x.hanh_vi],
    ['Lĩnh vực', tenLinhVuc(x.linh_vuc)],
    ['Quyết định', gop(x.so_qd, x.ngay_qd && `ngày ${ngayVN(x.ngay_qd)}`, x.nguoi_ra_qd, x.can_cu, x.hinh_thuc) || hienGiaTri('ket_qua_vu', x.ket_qua_vu)],
    ['Tiền & thi hành', gop(Number(x.so_tien) ? `${tienVN(x.so_tien)} đ` : '', x.phat_bo_sung && `Bổ sung: ${x.phat_bo_sung}`, x.khac_phuc && `Khắc phục: ${x.khac_phuc}`,
      x.ngay_giao_qd && `giao QĐ ${ngayVN(x.ngay_giao_qd)}`, x.thi_hanh === 'da_xong' ? `đã thi hành${x.ngay_thi_hanh ? ` ${ngayVN(x.ngay_thi_hanh)}` : ''}` : '',
      x.hoan_mien_giam && 'có hoãn/miễn/giảm', x.cuong_che && 'có cưỡng chế', x.khieu_nai && 'có khiếu nại',
      Array.isArray(x.lan_nop) && x.lan_nop.length ? `nộp: ${hienGiaTri('lan_nop', x.lan_nop)}` : '')],
    ['Ghi chú', x.ghi_chu],
  ].filter(([, v]) => v && String(v).trim());
  return h('dl', { class: 'the-doc' }, nhom.map(([n, v]) => [h('dt', {}, n), h('dd', {}, v)]));
}

export async function hien(ctx, main) {
  const [ds0, dsVu, dsKhoa] = await Promise.all([ctx.api.lay('de_nghi', { sapXep: 'gui_luc' }), ctx.api.lay('vu'), ctx.api.lay('moc_khoa')]);
  const ds = ds0.filter((d) => d.trang_thai === 'cho');
  const maVu = Object.fromEntries(dsVu.map((v) => [v.id, v]));
  const chot = dsKhoa.filter((m) => m.dang_khoa).reduce((a, m) => (m.den_ngay > a ? m.den_ngay : a), '') || null;
  const chon = new Set();
  const nutNhieu = h('button', { class: 'chinh', disabled: true }, 'Duyệt các mục đã chọn');
  const capNhatNut = () => { nutNhieu.disabled = chon.size === 0; nutNhieu.textContent = chon.size ? `Duyệt ${chon.size} mục đã chọn` : 'Duyệt các mục đã chọn'; };

  const duyet = async (ids) => {
    if (ids.length > 1 && !(await ctx.xacNhan('Duyệt nhiều hồ sơ', `Duyệt ${ids.length} hồ sơ đã chọn? Mỗi hồ sơ được duyệt riêng và ghi vào nhật ký.`, `Duyệt ${ids.length} hồ sơ`))) return;
    const kq = await ctx.thucHien(() => ctx.api.rpc('duyet_de_nghi', { p_ids: ids }));
    if (!kq) return;
    const hong = kq.filter((x) => !x.ok);
    const tot = kq.filter((x) => x.ok);
    if (tot.length) ctx.thongBao(`Đã duyệt ${tot.length} hồ sơ${tot.length === 1 && tot[0].ma_vu ? ` (vụ ${tot[0].ma_vu})` : ''}.`);
    if (hong.length) ctx.thongBao(['Không duyệt được:', h('ul', {}, hong.map((x) => h('li', {}, x.loi)))], 'loi');
    ctx.lamMoi();
  };
  const traLai = async (d) => {
    const lyDo = await ctx.hoiLyDo('Cần bổ sung — trả lại hồ sơ', 'Đơn vị cần bổ sung / sửa gì? (đơn vị sẽ thấy)…');
    if (!lyDo) return;
    if (await ctx.thucHien(() => ctx.api.rpc('tra_lai_de_nghi', { p_id: d.id, p_ly_do: lyDo })) !== undefined) { ctx.thongBao('Đã trả lại hồ sơ để đơn vị bổ sung.'); ctx.lamMoi(); }
  };

  const the = (d) => {
    const kv = d.vu_id ? maVu[d.vu_id] : null;
    const o = cacO(d);
    const sau = d.loai === 'them' ? d.du_lieu : { ...(d.vu_truoc || {}), ...d.du_lieu };
    // ----- Cảnh báo đặt trên đầu thẻ -----
    const cb = [...(d.canh_bao || [])];
    if (chot && ((d.vu_truoc?.ngay_qd && d.vu_truoc.ngay_qd <= chot) || (sau.ngay_qd && sau.ngay_qd <= chot))) cb.push(`Kỳ đã chốt đến hết ngày ${ngayVN(chot)}`);
    if (kv && d.vu_version_goc && kv.version !== d.vu_version_goc) cb.push('Vụ đã đổi sau khi đơn vị gửi (vd pháp chế đã sửa thẳng) — hồ sơ này sẽ không duyệt được, hãy chọn "Cần bổ sung" để đơn vị gửi lại');
    if (!sau.ngay_qd && sau.so_qd) cb.push('Có số quyết định nhưng thiếu ngày quyết định');

    let than;
    if (d.loai === 'huy') {
      than = h('p', { class: 'huy-mo-ta' }, `Huỷ vụ ${kv?.ma_vu || d.vu_truoc?.ma_vu || ''}: ${d.vu_truoc?.ten_vi_pham || ''} — ${d.vu_truoc?.hanh_vi || ''}`);
    } else if (d.loai === 'them') {
      than = theMoi(sau);
    } else {
      const doi = o.filter((x) => x.doi);
      const giu = o.filter((x) => !x.doi && coGT(x.sau));
      const moRong = h('div', { class: 'khong-doi', hidden: true }, h('ul', { class: 'thay-doi nhat' }, giu.map((x) => h('li', {}, h('span', { class: 'nhan-o' }, `${NHAN[x.k]}: `), hienGiaTri(x.k, x.sau)))));
      than = [
        h('ul', { class: 'thay-doi' }, doi.map((x) => h('li', {}, h('span', { class: 'nhan-o' }, `${NHAN[x.k]}: `),
          h('del', {}, hienGiaTri(x.k, x.truoc) || '(trống)'), ' → ', h('ins', {}, hienGiaTri(x.k, x.sau) || '(trống)')))),
        giu.length ? h('button', { type: 'button', class: 'nho lien-ket', 'aria-expanded': 'false', onclick: (e) => { moRong.hidden = !moRong.hidden; e.target.setAttribute('aria-expanded', String(!moRong.hidden)); e.target.textContent = moRong.hidden ? `${giu.length} ô không đổi ▸` : `Ẩn ${giu.length} ô không đổi ▾`; } }, `${giu.length} ô không đổi ▸`) : null,
        moRong,
      ];
    }
    const hop = h('input', { type: 'checkbox', 'aria-label': 'Chọn hồ sơ này', onchange: (e) => { e.target.checked ? chon.add(d.id) : chon.delete(d.id); capNhatNut(); } });
    const lyDoMacDinh = d.loai === 'them' && /^Thêm vụ việc mới/.test(d.ly_do || '');
    return h('article', { class: `the de-nghi loai-${d.loai}`, 'data-id': d.id, tabindex: 0 },
      cb.length ? h('div', { class: 'hop cb canh-dau' }, h('ul', {}, cb.map((c) => h('li', {}, c)))) : null,
      h('header', {}, hop,
        h('span', { class: `chip-nho loai-dn ${d.loai}` }, d.loai === 'them' ? 'Hồ sơ mới' : NHAN_LOAI_DN[d.loai]),
        h('strong', {}, d.don_vi, kv ? ` · ${kv.ma_vu}` : ''),
        h('span', { class: 'nhat gian' }, `${d.nguoi_gui} · ${gioVN(d.gui_luc)}`),
        h('button', { class: 'nho', onclick: () => traLai(d), title: 'Phím R' }, 'Cần bổ sung'),
        h('button', { class: 'nho chinh', onclick: () => duyet([d.id]), title: 'Phím A' }, 'Duyệt')),
      than,
      d.ly_do && !lyDoMacDinh ? h('p', { class: 'ly-do nhat' }, h('strong', {}, 'Lý do: '), d.ly_do) : null);
  };

  nutNhieu.addEventListener('click', () => duyet([...chon]));
  const cacThe = ds.map(the);

  // ----- Phím tắt J/K/A/R (không bắt khi đang gõ chữ hoặc đang mở hộp thoại) -----
  let dang = -1;
  const chonThe = (i) => {
    if (!cacThe.length) return;
    dang = Math.max(0, Math.min(cacThe.length - 1, i));
    cacThe.forEach((t, j) => t.classList.toggle('dang-chon', j === dang));
    cacThe[dang].focus({ preventScroll: true });
    cacThe[dang].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  cacThe.forEach((t, i) => t.addEventListener('focus', () => { dang = i; cacThe.forEach((x, j) => x.classList.toggle('dang-chon', j === i)); }));
  const phim = (e) => {
    if (!document.body.contains(main)) { document.removeEventListener('keydown', phim); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.phu') || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (k === 'j') { e.preventDefault(); chonThe(dang + 1); }
    else if (k === 'k') { e.preventDefault(); chonThe(dang - 1); }
    else if (k === 'a' && dang >= 0) { e.preventDefault(); duyet([ds[dang].id]); }
    else if (k === 'r' && dang >= 0) { e.preventDefault(); traLai(ds[dang]); }
  };
  document.addEventListener('keydown', phim);

  main.append(
    h('div', { class: 'dau-man' },
      dauTrang('Kiểm soát dữ liệu', `Hồ sơ chờ duyệt (${ds.length})`, 'Hồ sơ mới đọc liền như một dòng sổ; hồ sơ sửa chỉ hiện các ô đổi. Phím tắt: J/K chuyển hồ sơ, A duyệt, R cần bổ sung.'),
      ds.length ? h('div', { class: 'thao-tac-dau' }, h('button', { onclick: () => { document.querySelectorAll('.de-nghi header input[type=checkbox]').forEach((c) => { c.checked = true; c.dispatchEvent(new Event('change')); }); } }, 'Chọn tất cả')) : null),
    ...(ds.length === 0 ? [h('div', { class: 'the' }, h('p', { class: 'trong-rong' }, 'Không có hồ sơ nào đang chờ.'))] : cacThe),
    ds.length ? h('div', { class: 'thanh-day' }, h('span', { class: 'nhat' }, 'Tích chọn các hồ sơ rồi duyệt một lần'), nutNhieu) : null);
}
