// Sổ theo dõi xử phạt VPHC (XP-R2-6): đủ cột, đúng thứ tự + tiêu đề nhiều tầng như sổ chị Quỳnh (DATA1.xlsx),
// cột TT + Mã vụ dính trái khi cuộn ngang, chọn ẩn/hiện cột (lưu trên máy). Điện thoại: mỗi hàng thành 1 thẻ.
// XP-R2-1: người duyệt / quản trị bấm "Sửa" trên hàng → bấm ô nào sửa ô đó → "Lưu" ghi thẳng (hàm sua_truc_tiep,
// bản cũ tự sao lưu thành "Đã huỷ (bản cũ)"). Đơn vị vẫn đi đường gửi hồ sơ → pháp chế duyệt (XP-R2-2: chữ trung tính).
import { layLinhVuc, luaChonLinhVuc, coLinhVucDangDung, GOI_Y_TRONG, CHUA_PHAN } from '../linh-vuc.js';
import { h, xoa, tienVN, ngayVN, dauTrang, bieuTuong } from '../dom.js';
import { TAT_CA_O, NHAN, hienGiaTri } from '../truong.js';
import { moFormDeNghi, moFormHuy, moLichSu, chuan, chuanLanNop, dungLanNop, gan_tien } from '../form-de-nghi.js';
import { gopLanNop } from '../bao-cao/index.js';
import { COT, AN_MAC_DINH, tieuDe2Tang, nhanTrangThai } from '../so-cot.js';

const KHOA_AN = 'xp_so_cot_an';
const layAn = () => { try { const x = JSON.parse(localStorage.getItem(KHOA_AN)); return new Set(Array.isArray(x) ? x : AN_MAC_DINH); } catch { return new Set(AN_MAC_DINH); } };
const O_THEO_K = Object.fromEntries(TAT_CA_O.map((t) => [t.k, t]));

/** Ô sửa đúng kiểu cho 1 trường của vụ. Trả { el, lay }. */
function oSua(k, gt) {
  const t = O_THEO_K[k];
  const nhan = NHAN[k] || k;
  if (!t) return null;
  let el, lay;
  if (t.kieu === 'linh_vuc') {
    el = h('select', { 'aria-label': nhan }, h('option', { value: '' }, '—'), luaChonLinhVuc(gt).map(([g, n]) => h('option', { value: g, selected: String(gt ?? '') === String(g) }, n)));
    lay = () => (el.value === '' ? null : Number(el.value));
  } else if (t.kieu === 'chon' || t.kieu === 'cot_khac' || t.kieu === 'don_vi_ra_qd') {
    el = h('select', { 'aria-label': nhan }, h('option', { value: '' }, '—'), t.chon.map(([g, n]) => h('option', { value: g, selected: String(gt ?? '') === String(g) }, n)));
    lay = () => (el.value === '' ? null : t.kieu === 'cot_khac' ? Number(el.value) : el.value);
  } else if (t.kieu === 'bool') {
    el = h('input', { type: 'checkbox', 'aria-label': nhan, checked: !!gt });
    lay = () => el.checked;
  } else if (t.kieu === 'ngay') {
    el = h('input', { type: 'date', 'aria-label': nhan, value: gt ? String(gt).slice(0, 10) : '' });
    lay = () => el.value || null;
  } else if (t.kieu === 'so') {
    el = gan_tien(h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', 'aria-label': nhan, value: tienVN(gt ?? 0) }));
    lay = () => Number(String(el.value).replace(/\D/g, '')) || 0;
  } else if (t.kieu === 'chu_dai') {
    el = h('textarea', { 'aria-label': nhan, rows: 3, maxlength: 5000, value: gt ?? '' });
    lay = () => { const s = el.value.trim(); return s === '' ? null : s; };
  } else {
    el = h('input', { type: 'text', 'aria-label': nhan, maxlength: 2000, value: gt ?? '' });
    lay = () => { const s = el.value.trim(); return s === '' ? null : s; };
  }
  return { el: h('label', { class: 'o-nho' }, h('span', {}, nhan), el), dau: el, lay, kieu: t.kieu };
}

export async function hien(ctx, main) {
  const [dsVuTho, dsDN, dsLanNop, dsKhoa] = await Promise.all([ctx.api.lay('vu', { sapXep: 'ngay_bb', giamDan: true }), ctx.api.lay('de_nghi'), ctx.api.lay('lan_nop'), ctx.api.lay('moc_khoa')]);
  // XP-R6-B: huy hiệu "hạn gần nhất" cạnh mã vụ (hạn tính runtime; chưa cài loại hạn thì không có huy hiệu)
  let hanCuaVu = {};
  try {
    const [loaiHan, ngayNghi] = await Promise.all([ctx.api.lay('loai_han'), ctx.api.lay('ngay_nghi')]);
    const { danhSachHan, homNayISO } = await import('../bao-cao/han.js');
    for (const x of danhSachHan(dsVuTho.filter((v) => v.trang_thai === 'hieu_luc'), loaiHan.filter((l) => l.dang_dung), ngayNghi.map((n) => String(n.ngay).slice(0, 10)), homNayISO())) if (!hanCuaVu[x.vu_id]) hanCuaVu[x.vu_id] = x;
  } catch (e) { hanCuaVu = {}; }
  const chot = dsKhoa.filter((m) => m.dang_khoa).reduce((a, m) => (m.den_ngay > a ? m.den_ngay : a), '') || null;
  const biChot = (v) => !!(chot && v.ngay_qd && v.ngay_qd <= chot);
  const dsVu = gopLanNop(dsVuTho, dsLanNop);
  const theoId = Object.fromEntries(dsVu.map((v) => [v.id, v]));
  const dangCho = new Set(dsDN.filter((d) => d.trang_thai === 'cho' && d.vu_id).map((d) => d.vu_id));
  const laNguoiNhap = ctx.nguoi.vai === 'nguoi_nhap';
  const suaThang = ['nguoi_duyet', 'quan_tri'].includes(ctx.nguoi.vai);
  let an = layAn();

  const timO = h('input', { type: 'search', placeholder: 'Tìm theo mã vụ, tên, số biên bản, số QĐ…', 'aria-label': 'Tìm vụ', class: 'o-tim' });
  // UI-R6-3: mở từ "Sắp đến hạn" (#/vu?ma=…) → điền sẵn ô tìm, tô và cuộn tới đúng vụ đó
  const maMo = (() => { try { return decodeURIComponent((location.hash.match(/[?&]ma=([^&]+)/) || [])[1] || ''); } catch { return ''; } })();
  if (maMo) timO.value = maMo;
  const dvO = h('select', { 'aria-label': 'Lọc theo đơn vị' }, h('option', { value: '' }, 'Tất cả đơn vị'), ctx.donVi.map((d) => h('option', { value: d.ma }, d.ma)));
  const lvO = h('select', { 'aria-label': 'Lọc theo lĩnh vực' }, h('option', { value: '' }, 'Tất cả lĩnh vực'), layLinhVuc().map((l) => h('option', { value: l.id }, l.ten)), h('option', { value: 'chua' }, CHUA_PHAN));
  const ttO = h('select', { 'aria-label': 'Lọc theo trạng thái' },
    h('option', { value: 'hieu_luc' }, 'Đang hiệu lực'), h('option', { value: 'da_huy' }, 'Đã huỷ (kể cả bản cũ)'), h('option', { value: '' }, 'Tất cả'));
  const bang = h('div', { class: 'cuon so-cuon' });
  const dem = h('span', { class: 'nhat' });

  // ----- Trạng thái sửa trực tiếp (1 hàng một lúc) -----
  let sua = null;   // { id, giaTri: Map(k -> lay()), lanNop: [...]|undefined }
  const batSua = (v) => { sua = { id: v.id, giaTri: new Map(), lanNop: undefined }; ve(); };
  const huySua = () => { sua = null; ve(); };

  const moO = (td, c, v) => {
    if (!sua || sua.id !== v.id || td.classList.contains('dang-mo')) return;
    td.classList.add('dang-mo');
    xoa(td);
    const khung = h('div', { class: 'o-sua-khung' });
    let dauTien = null;
    for (const k of c.o) {
      if (k === 'lan_nop') {
        khung.append(h('button', { type: 'button', class: 'nho', onclick: (e) => { e.stopPropagation(); moLanNop(v); } }, 'Các lần nộp…'));
        continue;
      }
      if (sua.giaTri.has(k)) continue;
      const o = oSua(k, v[k]);
      if (!o) continue;
      sua.giaTri.set(k, o.lay);
      khung.append(o.el);
      dauTien = dauTien || o.dau;
    }
    td.append(khung);
    td.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); huySua(); } if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); luu(v); } });
    dauTien?.focus();
  };

  const moLanNop = (v) => {
    const ln = dungLanNop(sua.lanNop ?? v.lan_nop, null);
    const ht = ctx.hopThoai({ tieuDe: `Các lần nộp tiền — ${v.ma_vu}`, than: ln.phanTu,
      nut: [h('button', { type: 'button', onclick: () => ht.dong() }, 'Đóng'), h('button', { type: 'button', class: 'chinh', onclick: () => { sua.lanNop = ln.lay(); ht.dong(); ctx.thongBao('Đã ghi tạm các lần nộp — bấm Lưu trên hàng để ghi vào sổ.', 'cb'); } }, 'Dùng danh sách này')] });
  };

  const thayDoi = (v) => {
    const kq = {};
    for (const [k, lay] of sua.giaTri) {
      const kieu = O_THEO_K[k]?.kieu || 'chu';
      const moi = lay();
      if (JSON.stringify(chuan(k, moi, kieu)) !== JSON.stringify(chuan(k, v[k], kieu))) kq[k] = moi;
    }
    if (sua.lanNop !== undefined && JSON.stringify(chuanLanNop(sua.lanNop)) !== JSON.stringify(chuanLanNop(v.lan_nop))) kq.lan_nop = sua.lanNop;
    return kq;
  };

  const luu = async (v) => {
    const doi = thayDoi(v);
    if (!Object.keys(doi).length) { ctx.thongBao('Chưa có ô nào thay đổi.', 'cb'); return; }
    const lyDo = h('textarea', { maxlength: 2000, rows: 2, placeholder: 'Ghi chú lý do sửa (không bắt buộc, lưu vào nhật ký)', 'aria-label': 'Lý do sửa' });
    const khungLoi = h('div', {});
    const ht = ctx.hopThoai({
      tieuDe: `Lưu thay đổi — ${v.ma_vu}`,
      than: [
        biChot(v) ? h('div', { class: 'hop cb' }, `Kỳ đã chốt — sửa sẽ làm đổi số đã báo cáo (chốt đến hết ngày ${ngayVN(chot)}). Nhật ký sẽ đánh dấu "sửa kỳ đã chốt".`) : null,
        h('ul', { class: 'ds-doi' }, Object.entries(doi).map(([k, moi]) => h('li', {}, h('span', { class: 'nhan-o' }, `${NHAN[k] || k}: `),
          h('del', {}, hienGiaTri(k, v[k]) || '(trống)'), ' → ', h('ins', {}, hienGiaTri(k, moi) || '(trống)')))),
        h('p', { class: 'nhat' }, 'Bản hiện tại sẽ được sao lưu thành một dòng "Đã huỷ (bản cũ)" — không tính vào báo cáo, xem lại được trong Lịch sử và bộ lọc "Đã huỷ".'),
        lyDo, khungLoi],
      nut: [h('button', { type: 'button', onclick: () => ht.dong() }, 'Quay lại'), h('button', { type: 'button', class: 'chinh', onclick: async () => {
        xoa(khungLoi);
        const kq = await ctx.thucHien(() => ctx.api.rpc('sua_truc_tiep', { p_vu_id: v.id, p_du_lieu: doi, p_ly_do: lyDo.value.trim() || null }));
        if (!kq) return;
        if (!kq.ok) { khungLoi.append(h('div', { class: 'hop loi' }, 'Chưa lưu được — sửa các lỗi sau:', h('ul', {}, kq.loi.map((l) => h('li', {}, l))))); return; }
        ht.dong();
        ctx.thongBao(kq.canh_bao?.length ? [`Đã lưu ${kq.ma_vu} (bản cũ: ${kq.ban_cu}). Lưu ý: `, kq.canh_bao.join('; ')] : `Đã lưu ${kq.ma_vu}. Bản cũ sao lưu thành ${kq.ban_cu}.`, kq.canh_bao?.length ? 'cb' : 'ok');
        sua = null;
        ctx.lamMoi();
      } }, 'Lưu vào sổ')],
    });
  };

  // ----- Chọn cột hiển thị -----
  const chonCot = h('details', { class: 'chon-cot' }, h('summary', {}, bieuTuong('loc', 16), 'Cột hiển thị'),
    h('div', { class: 'ds-chon-cot' }, COT.filter((c) => !c.co_dinh).map((c) => h('label', {},
      h('input', { type: 'checkbox', checked: !an.has(c.ma), onchange: (e) => { e.target.checked ? an.delete(c.ma) : an.add(c.ma); localStorage.setItem(KHOA_AN, JSON.stringify([...an])); ve(); } }),
      c.nhom2 ? `${c.nhom2}: ${c.nhan}` : c.nhan))));
  // Mở menu về phía còn chỗ: nút nằm nửa phải màn hình thì menu canh phải (đo cùng hệ toạ độ, đúng cả khi trang phóng 125%)
  chonCot.addEventListener('toggle', () => { if (!chonCot.open) return; const r = chonCot.getBoundingClientRect(); const rong = document.documentElement.getBoundingClientRect().width; chonCot.classList.toggle('ben-phai', r.left + r.width / 2 > rong / 2); });

  const nhanTT = (v) => {
    if (v.trang_thai === 'da_huy') return h('span', { class: 'nhan xau', title: v.ban_goc_id ? `Bản sao lưu của ${theoId[v.ban_goc_id]?.ma_vu || 'vụ gốc'}` : '' }, nhanTrangThai(v));
    if (dangCho.has(v.id)) return h('span', { class: 'nhan cho' }, laNguoiNhap ? 'Đã gửi — chờ nhận' : 'Có hồ sơ chờ duyệt');
    if (biChot(v)) return h('span', { class: 'nhan', title: 'Thuộc kỳ đã chốt số liệu' }, 'Đã chốt kỳ');
    return h('span', { class: 'nhan tot' }, 'Hiệu lực');
  };

  const ve = () => {
    const tu = timO.value.trim().toLowerCase();
    const ds = dsVu.filter((v) =>
      (!dvO.value || v.don_vi === dvO.value) && (!ttO.value || v.trang_thai === ttO.value) &&
      (!lvO.value || (lvO.value === 'chua' ? !v.linh_vuc : v.linh_vuc === Number(lvO.value))) &&
      (!tu || [v.ma_vu, v.ten_vi_pham, v.so_bb, v.so_qd, v.hanh_vi].some((x) => String(x || '').toLowerCase().includes(tu))));
    dem.textContent = `${ds.length} vụ`;
    const cot = COT.filter((c) => c.co_dinh || !an.has(c.ma));
    const tang = tieuDe2Tang(cot);
    const thead = h('thead', {}, tang.map((dong, t) => h('tr', { class: `tang-${t + 1}` },
      dong.map((o) => h('th', { colspan: o.cot > 1 ? o.cot : null, rowspan: o.hang > 1 ? o.hang : null, class: [o.c?.ma === 'tt' ? 'dinh-1' : '', o.c?.ma === 'don_vi_ra_qd' ? 'dinh-2' : '', o.c ? '' : 'nhom'].join(' ').trim() || null }, o.nhan)),
      t === 0 ? h('th', { rowspan: tang.length, class: 'cot-thao-tac' }, 'Thao tác') : null)));
    const hang = ds.map((v, i) => {
      const dangSua = sua?.id === v.id;
      const td = cot.map((c) => {
        const coTheSua = dangSua && c.o && c.ma !== 'tt';
        const huyHieuHan = c.ma === 'ma_vu' && hanCuaVu[v.id] ? h('span', { class: `nhan ${hanCuaVu[v.id].con < 0 ? 'xau' : 'cho'}`, title: `${hanCuaVu[v.id].loai}: hạn ${ngayVN(hanCuaVu[v.id].han)}`, style: 'margin-left:6px' }, hanCuaVu[v.id].con < 0 ? `Quá ${-hanCuaVu[v.id].con} ngày` : hanCuaVu[v.id].con === 0 ? 'Hạn hôm nay' : `Còn ${hanCuaVu[v.id].con} ngày`) : null;
        const noiDung = c.ma === 'ma_vu' && huyHieuHan ? h('span', {}, c.hien(v), huyHieuHan) : c.ma === 'tt' ? String(i + 1) : c.ma === 'trang_thai' ? nhanTT(v) : (c.hien(v) || (coTheSua ? h('span', { class: 'o-trong-sua' }, '(trống — bấm để nhập)') : null));   // ô trống vẫn hiện khi đang sửa (điện thoại ẩn ô trống)
        const o = h('td', {
          class: [c.ma === 'tt' ? 'dinh-1 so' : '', c.ma === 'don_vi_ra_qd' ? 'dinh-2' : '', c.ma === 'ma_vu' ? 'ma' : '', c.dai ? 'dai' : '', c.laSo ? 'so' : '', c.ma === 'trang_thai' ? 'tt' : '', coTheSua ? 'co-the-sua' : ''].join(' ').trim() || null,
          'data-nhan': c.ma === 'tt' ? '' : (c.nhom2 ? `${c.nhom2} — ${c.nhan}` : c.nhan),
          tabindex: coTheSua ? 0 : null,
          title: coTheSua ? 'Bấm để sửa ô này' : null,
        }, noiDung);
        if (coTheSua) {
          o.addEventListener('click', () => moO(o, c, v));
          o.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !o.classList.contains('dang-mo')) { e.preventDefault(); moO(o, c, v); } });
        }
        return o;
      });
      const thaoTac = h('td', { class: 'thao-tac', 'data-nhan': '' },
        dangSua ? [
          h('button', { class: 'nho chinh', onclick: () => luu(v) }, 'Lưu'), ' ',
          h('button', { class: 'nho', onclick: huySua }, 'Huỷ'),
        ] : [
          h('button', { class: 'nho', onclick: () => moLichSu(ctx, v) }, 'Lịch sử'), ' ',
          suaThang && v.trang_thai === 'hieu_luc' ? h('button', { class: 'nho', disabled: !!sua, title: biChot(v) ? 'Kỳ đã chốt — vẫn sửa được nhưng sẽ đổi số đã báo cáo' : 'Bấm rồi bấm vào ô cần sửa', onclick: () => batSua(v) }, 'Sửa') : null,
          laNguoiNhap && v.trang_thai === 'hieu_luc' ? [
            h('button', { class: 'nho', disabled: dangCho.has(v.id), title: dangCho.has(v.id) ? 'Hồ sơ đã gửi, đang chờ pháp chế — rút hồ sơ cũ trước' : (biChot(v) ? 'Vụ thuộc kỳ đã chốt: chỉ thêm lần nộp / cập nhật thi hành' : ''), onclick: () => moFormDeNghi(ctx, { loai: 'sua', vu: v, chot: biChot(v) ? chot : null }) }, 'Sửa'), ' ',
            h('button', { class: 'nho nguy', disabled: dangCho.has(v.id) || biChot(v), title: biChot(v) ? 'Vụ thuộc kỳ đã chốt, không huỷ được' : '', onclick: () => moFormHuy(ctx, v) }, 'Huỷ'),
          ] : null,
        ]);
      return h('tr', { class: [dangSua ? 'dang-sua' : (v.trang_thai === 'da_huy' ? 'mo' : ''), maMo && v.ma_vu === maMo ? 'dang-chon' : ''].join(' ').trim() || null }, td, thaoTac);
    });
    xoa(bang).append(
      sua ? h('div', { class: 'hop cb thanh-sua' }, `Đang sửa ${theoId[sua.id]?.ma_vu}: bấm vào ô cần sửa (ô có viền chấm), xong bấm "Lưu". Esc hoặc "Huỷ" để bỏ thay đổi.`,
        biChot(theoId[sua.id]) ? h('strong', {}, ' Kỳ đã chốt — sửa sẽ làm đổi số đã báo cáo.') : null) : '',
      h('table', { class: 'so-bang' }, thead, h('tbody', {}, hang)));
  };
  [timO, dvO, ttO, lvO].forEach((o) => o.addEventListener('input', () => { if (!sua) ve(); }));

  const nutDonVi = laNguoiNhap ? h('div', { class: 'thao-tac-dau' },
    h('button', { type: 'button', onclick: async () => (await import('../nhap-excel.js')).taiMau(ctx) }, bieuTuong('tai', 16), 'Tải file mẫu'),
    h('button', { type: 'button', onclick: async () => (await import('../nhap-excel.js')).moNhapFile(ctx) }, bieuTuong('nhap', 16), 'Nhập từ file'),
    h('button', { type: 'button', onclick: async () => (await import('../nhap-excel.js')).xuatDonVi(ctx, dsVu) }, bieuTuong('tai', 16), 'Xuất Excel'),
    h('button', { class: 'chinh', onclick: () => moFormDeNghi(ctx, { loai: 'them' }) }, '+ Thêm vụ việc')) : null;

  main.append(h('div', { class: 'the' },
    h('div', { class: 'dau-man' },
      dauTrang('Sổ theo dõi', laNguoiNhap ? `Hồ sơ vụ việc của đơn vị ${ctx.nguoi.don_vi}` : 'Sổ theo dõi xử phạt vi phạm hành chính',
        laNguoiNhap ? 'Thêm vụ việc hoặc nhập nhiều vụ từ file Excel, rồi gửi hồ sơ để pháp chế nhận vào sổ.' : 'Đúng cột của sổ theo dõi. Bấm "Sửa" trên một hàng rồi bấm vào ô cần sửa; bấm "Lưu" là ghi thẳng vào sổ.'),
      nutDonVi),
    h('div', { class: 'hang' }, timO, laNguoiNhap ? null : dvO, lvO, ttO, chonCot, dem),
    coLinhVucDangDung() ? null : h('p', { class: 'nhat' }, GOI_Y_TRONG),
    bang,
    laNguoiNhap ? h('p', { class: 'nhat' }, 'Hồ sơ gửi đi sẽ ở trạng thái "Đã gửi" cho tới khi pháp chế nhận vào sổ.') : null));
  ve();
  if (maMo) requestAnimationFrame(() => main.querySelector('tr.dang-chon')?.scrollIntoView({ block: 'center' }));
}
