// XP-R3 — "Báo cáo theo yêu cầu": bảng tự dựng ngay trong trình duyệt.
// Cột trái (điện thoại: ngăn kéo): 01 Kỳ & cơ sở ngày · 02 Cột (tích chọn, kéo thả / ↑↓ đổi thứ tự) · 03 Bộ lọc từng cột (ghép VÀ)
// · 04 Gom nhóm & sắp xếp · Mẫu báo cáo (lưu trên máy, xuất/nhập JSON). Bên phải: chip bộ lọc đang bật, "x vụ khớp", bảng
// (bấm tiêu đề để sắp xếp) hoặc xem trước trang in (dùng lại khung thu phóng). Xuất Excel đúng cột + lọc + nhóm đang xem.
// Dữ liệu lấy qua API sẵn có (ctx.api.lay) — đơn vị chỉ nhận vụ của mình do RLS; không thêm hàm SQL.
import { h, xoa, dat, ngayVN, tienVN, dauTrang, bieuTuong } from '../dom.js';
import { gopLanNop, kyThang, kyQuy, kyNam, taoKy } from '../bao-cao/index.js';
import { COT_YC, COT_THEO_MA, COT_MAC_DINH, TOAN_TU, THEO, NHOM_THEO, KHOA_MAU, chayBaoCao, hienO, moTaDieuKien, lamSachMau } from '../bao-cao/yeu-cau.js';
import { taoKhungXem } from '../xem-truoc.js';

const LOC_MAC_DINH = () => [{ cot: 'trang_thai', tt: 'trong_ds', gt: ['hieu_luc'] }];
const HIEN_TOI_DA = 1500;   // bảng trên màn hình; xuất Excel luôn đủ
const layMau = () => { try { const x = JSON.parse(localStorage.getItem(KHOA_MAU) || '[]'); return Array.isArray(x) ? x.map((m) => { try { return lamSachMau(m); } catch { return null; } }).filter(Boolean) : []; } catch { return []; } };
const ghiMau = (ds) => localStorage.setItem(KHOA_MAU, JSON.stringify(ds));

export async function hien(ctx, main) {
  const dsVu = gopLanNop(await ctx.api.lay('vu'), await ctx.api.lay('lan_nop'));
  const laDonVi = ctx.nguoi.vai === 'nguoi_nhap';
  const st = { cot: [...COT_MAC_DINH], loc: LOC_MAC_DINH(), nhom: '', sap: null, theo: 'ngay_qd' };
  let cheDo = 'bang';   // 'bang' | 'xem'

  // ---------------- 01 Kỳ & cơ sở ngày ----------------
  const homNay = new Date();
  const thangMac = homNay.getDate() >= 10 ? homNay.getMonth() + 2 > 12 ? 1 : homNay.getMonth() + 2 : homNay.getMonth() + 1;
  const namMac = homNay.getDate() >= 10 && homNay.getMonth() === 11 ? homNay.getFullYear() + 1 : homNay.getFullYear();
  const loaiO = h('select', { 'aria-label': 'Kiểu kỳ' }, [['thang', 'Theo tháng'], ['quy', 'Theo quý'], ['nam', 'Theo năm'], ['tu_chon', 'Từ ngày – đến ngày']].map(([g, n]) => h('option', { value: g, selected: g === 'nam' }, n)));
  const namO = h('input', { type: 'number', value: namMac, min: 2020, max: 2100, 'aria-label': 'Năm', class: 'o-ngan' });
  const thangO = h('select', { 'aria-label': 'Tháng' }, Array.from({ length: 12 }, (_, i) => h('option', { value: i + 1, selected: i + 1 === thangMac }, `Tháng ${i + 1}`)));
  const quyO = h('select', { 'aria-label': 'Quý' }, [1, 2, 3, 4].map((q) => h('option', { value: q }, `Quý ${q}`)));
  const dauKyO = h('input', { type: 'number', value: 10, min: 1, max: 28, 'aria-label': 'Ngày đầu kỳ', class: 'o-ngan' });
  const tuO = h('input', { type: 'date', 'aria-label': 'Từ ngày' });
  const denO = h('input', { type: 'date', 'aria-label': 'Đến ngày' });
  const theoO = h('select', { 'aria-label': 'Tính theo' }, THEO.map(([g, n]) => h('option', { value: g, selected: g === st.theo }, n)));
  const khungKy = h('div', { class: 'luoi-o' });
  const tinhKy = () => {
    if (st.theo === 'tat_ca') return null;
    const opt = { ngayDauKy: Number(dauKyO.value) || 10 };
    const nam = Number(namO.value);
    if (loaiO.value === 'thang') return kyThang(nam, Number(thangO.value), opt);
    if (loaiO.value === 'quy') return kyQuy(nam, Number(quyO.value), opt);
    if (loaiO.value === 'nam') return kyNam(nam, opt);
    return taoKy(tuO.value, denO.value);
  };
  const veKhungKy = () => {
    const l = loaiO.value;
    dat(khungKy,
      h('label', { class: 'o' }, h('span', {}, 'Tính vụ vào kỳ theo'), theoO),
      st.theo === 'tat_ca' ? null : [
        h('label', { class: 'o' }, h('span', {}, 'Kiểu kỳ'), loaiO),
        l !== 'tu_chon' ? h('label', { class: 'o' }, h('span', {}, 'Năm'), namO) : null,
        l === 'thang' ? h('label', { class: 'o' }, h('span', {}, 'Tháng'), thangO) : null,
        l === 'quy' ? h('label', { class: 'o' }, h('span', {}, 'Quý'), quyO) : null,
        l !== 'tu_chon' ? h('label', { class: 'o' }, h('span', {}, 'Kỳ bắt đầu ngày'), dauKyO) : null,
        l === 'tu_chon' ? [h('label', { class: 'o' }, h('span', {}, 'Từ ngày'), tuO), h('label', { class: 'o' }, h('span', {}, 'Đến ngày'), denO)] : null]);
  };
  [loaiO, theoO].forEach((o) => o.addEventListener('change', () => { st.theo = theoO.value; veKhungKy(); ve(); }));
  [namO, thangO, quyO, dauKyO, tuO, denO].forEach((o) => o.addEventListener('change', () => ve()));

  // ---------------- 02 Cột ----------------
  const dsCotUl = h('ul', { class: 'ds-cot', 'aria-label': 'Cột hiển thị — kéo thả hoặc dùng ↑↓ để đổi thứ tự' });
  let keo = null;
  const veCot = () => {
    const thuTu = [...st.cot, ...COT_YC.map((c) => c.ma).filter((m) => !st.cot.includes(m))];
    dat(dsCotUl, thuTu.map((m) => {
      const c = COT_THEO_MA[m];
      const chon = st.cot.includes(m);
      const i = st.cot.indexOf(m);
      const li = h('li', { class: chon ? 'chon' : '', draggable: chon ? 'true' : null, 'data-ma': m },
        h('label', {}, h('input', { type: 'checkbox', checked: chon, onchange: (e) => { if (e.target.checked) st.cot.push(m); else st.cot = st.cot.filter((x) => x !== m); veCot(); ve(); } }),
          c.nhan, c.tinh ? h('span', { class: 'chip-nho' }, 'tính') : null),
        chon ? h('span', { class: 'nut-xep' },
          h('button', { type: 'button', class: 'nho', 'aria-label': `Đưa "${c.nhan}" lên`, disabled: i === 0, onclick: () => { [st.cot[i - 1], st.cot[i]] = [st.cot[i], st.cot[i - 1]]; veCot(); ve(); } }, '↑'),
          h('button', { type: 'button', class: 'nho', 'aria-label': `Đưa "${c.nhan}" xuống`, disabled: i === st.cot.length - 1, onclick: () => { [st.cot[i + 1], st.cot[i]] = [st.cot[i], st.cot[i + 1]]; veCot(); ve(); } }, '↓')) : null);
      if (chon) {
        li.addEventListener('dragstart', (e) => { keo = m; e.dataTransfer.effectAllowed = 'move'; li.classList.add('dang-keo'); });
        li.addEventListener('dragend', () => { keo = null; li.classList.remove('dang-keo'); });
        li.addEventListener('dragover', (e) => { if (keo && keo !== m) { e.preventDefault(); li.classList.add('tha-vao'); } });
        li.addEventListener('dragleave', () => li.classList.remove('tha-vao'));
        li.addEventListener('drop', (e) => { e.preventDefault(); li.classList.remove('tha-vao'); if (!keo || keo === m) return; const a = st.cot.indexOf(keo); st.cot.splice(a, 1); st.cot.splice(st.cot.indexOf(m), 0, keo); veCot(); ve(); });
      }
      return li;
    }));
  };

  // ---------------- 03 Bộ lọc ----------------
  const khungLoc = h('div', { class: 'ds-loc' });
  const dsDanhMuc = (c) => (c.ma === 'don_vi' ? ctx.donVi.map((d) => [d.ma, `${d.ma} — ${d.ten}`]) : c.ds || []);
  const giaTriO = (dk, c) => {
    const capNhat = () => ve();
    if (c.kieu === 'danh_muc') {
      return h('div', { class: 'chon-nhieu', role: 'group', 'aria-label': `Giá trị ${c.nhan}` }, dsDanhMuc(c).map(([g, n]) => h('label', {},
        h('input', { type: 'checkbox', checked: (dk.gt || []).includes(g), onchange: (e) => { const s = new Set(dk.gt || []); e.target.checked ? s.add(g) : s.delete(g); dk.gt = [...s]; capNhat(); } }), n)));
    }
    if (['trong', 'khong_trong'].includes(dk.tt)) return null;
    const o = (k, nhan) => {
      const kieu = c.kieu === 'ngay' ? 'date' : 'text';
      const el = h('input', { type: kieu, 'aria-label': nhan, inputmode: c.kieu === 'tien' || c.kieu === 'so' ? 'numeric' : null, value: c.kieu === 'tien' && dk[k] !== '' && dk[k] != null ? tienVN(dk[k]) : (dk[k] ?? ''), placeholder: c.kieu === 'chu' ? 'Gõ chữ…' : c.kieu === 'tien' ? 'số tiền' : '' });
      el.addEventListener(kieu === 'date' ? 'change' : 'input', () => {
        if (c.kieu === 'tien' || c.kieu === 'so') { const d = el.value.replace(/\D/g, ''); dk[k] = d === '' ? '' : Number(d); if (c.kieu === 'tien') el.value = d ? tienVN(d) : ''; }
        else dk[k] = el.value;
        capNhat();
      });
      return el;
    };
    if (dk.tt === 'khoang') return h('div', { class: 'hang-khoang' }, o('gt', `${c.nhan} từ`), h('span', { class: 'nhat' }, 'đến'), o('gt2', `${c.nhan} đến`));
    return o('gt', `Giá trị ${c.nhan}`);
  };
  const veLoc = () => {
    dat(khungLoc,
      st.loc.length ? null : h('p', { class: 'nhat' }, 'Chưa có điều kiện — đang lấy mọi vụ (kể cả đã huỷ).'),
      st.loc.map((dk, i) => {
        const c = COT_THEO_MA[dk.cot];
        const chonCot = h('select', { 'aria-label': 'Cột lọc', onchange: (e) => { const m = COT_THEO_MA[e.target.value]; st.loc[i] = { cot: m.ma, tt: TOAN_TU[m.kieu][0][0], gt: m.kieu === 'danh_muc' ? [] : '', gt2: '' }; veLoc(); ve(); } },
          COT_YC.map((x) => h('option', { value: x.ma, selected: x.ma === dk.cot }, x.nhan)));
        const chonTT = h('select', { 'aria-label': 'Cách so', onchange: (e) => { dk.tt = e.target.value; veLoc(); ve(); } },
          TOAN_TU[c.kieu].map(([g, n]) => h('option', { value: g, selected: g === dk.tt }, n)));
        return h('div', { class: 'dk-loc' },
          h('div', { class: 'hang-dk' }, chonCot, TOAN_TU[c.kieu].length > 1 ? chonTT : null,
            h('button', { type: 'button', class: 'nho nguy', 'aria-label': `Bỏ điều kiện ${c.nhan}`, onclick: () => { st.loc.splice(i, 1); veLoc(); ve(); } }, '✕')),
          giaTriO(dk, c));
      }),
      h('div', { class: 'hang' },
        h('button', { type: 'button', onclick: () => { st.loc.push({ cot: 'hanh_vi', tt: 'chua', gt: '', gt2: '' }); veLoc(); } }, '+ Thêm điều kiện'),
        h('button', { type: 'button', class: 'nho', onclick: () => { st.loc = LOC_MAC_DINH(); veLoc(); ve(); } }, 'Về mặc định')),
      h('p', { class: 'nhat' }, 'Các điều kiện được ghép bằng VÀ (vụ phải khớp tất cả). Chữ so không phân biệt hoa thường, có dấu hay không.'));
  };

  // ---------------- 04 Gom nhóm & sắp xếp ----------------
  const nhomO = h('select', { 'aria-label': 'Gom nhóm', onchange: (e) => { st.nhom = e.target.value; ve(); } }, NHOM_THEO.map(([g, n]) => h('option', { value: g }, n)));
  const sapO = h('select', { 'aria-label': 'Sắp xếp theo', onchange: () => { st.sap = sapO.value ? { cot: sapO.value, giam: giamO.checked } : null; ve(); } },
    h('option', { value: '' }, 'Thứ tự trong sổ'), COT_YC.map((c) => h('option', { value: c.ma }, c.nhan)));
  const giamO = h('input', { type: 'checkbox', onchange: () => { if (st.sap) st.sap.giam = giamO.checked; ve(); } });
  const dongBoSap = () => { sapO.value = st.sap?.cot || ''; giamO.checked = !!st.sap?.giam; nhomO.value = st.nhom; };

  // ---------------- Mẫu báo cáo ----------------
  const mauO = h('select', { 'aria-label': 'Mẫu báo cáo đã lưu' });
  const veMau = (chonTen) => dat(mauO, h('option', { value: '' }, '— Mẫu đã lưu —'), layMau().map((m) => h('option', { value: m.ten, selected: m.ten === chonTen }, m.ten)));
  const apMau = (m) => {
    st.cot = [...m.cot]; st.loc = m.loc.map((d) => ({ ...d })); st.nhom = m.nhom; st.sap = m.sap; st.theo = m.theo;
    theoO.value = st.theo; dongBoSap(); veKhungKy(); veCot(); veLoc(); ve();
  };
  mauO.addEventListener('change', () => { const m = layMau().find((x) => x.ten === mauO.value); if (m) { apMau(m); ctx.thongBao(`Đã áp mẫu "${m.ten}".`); } });
  const luuMau = () => {
    const ten = h('input', { type: 'text', maxlength: 120, value: mauO.value || '', 'aria-label': 'Tên mẫu', placeholder: 'vd: Vụ chưa nộp đủ tiền theo đơn vị' });
    const ht = ctx.hopThoai({ tieuDe: 'Lưu thành mẫu báo cáo', than: [h('label', { class: 'o' }, h('span', {}, 'Tên mẫu'), ten), h('p', { class: 'nhat' }, 'Lưu cột, bộ lọc, gom nhóm, sắp xếp, cách tính kỳ — trên máy này. Trùng tên thì ghi đè.')],
      nut: [h('button', { type: 'button', onclick: () => ht.dong() }, 'Huỷ'), h('button', { type: 'button', class: 'chinh', onclick: () => {
        try {
          const m = lamSachMau({ ten: ten.value, ...st });
          ghiMau([...layMau().filter((x) => x.ten !== m.ten), m]); veMau(m.ten); ht.dong(); ctx.thongBao(`Đã lưu mẫu "${m.ten}".`);
        } catch (e) { ctx.thongBao(e.message, 'loi'); }
      } }, 'Lưu mẫu')] });
    ten.focus();
  };
  const xoaMau = async () => {
    if (!mauO.value) { ctx.thongBao('Chọn mẫu cần xoá trước.', 'cb'); return; }
    if (!(await ctx.xacNhan('Xoá mẫu báo cáo', `Xoá mẫu "${mauO.value}" khỏi máy này?`, 'Xoá mẫu'))) return;
    ghiMau(layMau().filter((x) => x.ten !== mauO.value)); veMau(); ctx.thongBao('Đã xoá mẫu.');
  };
  const xuatJSON = async () => {
    const ds = layMau();
    if (!ds.length) { ctx.thongBao('Chưa có mẫu nào để xuất.', 'cb'); return; }
    const { taiXuong } = await import('../xuat/goi.js');
    taiXuong(`mau-bao-cao-${new Date().toISOString().slice(0, 10)}.json`, new TextEncoder().encode(JSON.stringify({ loai: 'xp_bc_yc_mau', phien_ban: 1, mau: ds }, null, 2)), 'application/json');
  };
  const chonJSON = h('input', { type: 'file', accept: '.json,application/json', hidden: true, 'aria-label': 'Chọn tệp mẫu JSON' });
  chonJSON.addEventListener('change', async () => {
    const tep = chonJSON.files?.[0]; chonJSON.value = '';
    if (!tep) return;
    try {
      if (tep.size > 512 * 1024) throw new Error('Tệp mẫu lớn quá 512 KB');
      const d = JSON.parse(await tep.text());
      const ds = (Array.isArray(d) ? d : d?.mau || []).slice(0, 200).map(lamSachMau);
      if (!ds.length) throw new Error('Tệp không có mẫu nào hợp lệ');
      const ten = new Set(ds.map((m) => m.ten));
      ghiMau([...layMau().filter((x) => !ten.has(x.ten)), ...ds]); veMau(ds[0].ten); apMau(ds[0]);
      ctx.thongBao(`Đã nhập ${ds.length} mẫu.`);
    } catch (e) { ctx.thongBao(`Không nhập được mẫu: ${e.message}`, 'loi'); }
  });

  // ---------------- Kết quả ----------------
  const chips = h('div', { class: 'chips-loc', 'aria-label': 'Bộ lọc đang bật' });
  const demO = h('strong', { class: 'dem-khop', 'aria-live': 'polite' });
  const khungBang = h('div', { class: 'cuon khong-in' });
  const xemTruoc = taoKhungXem({ tieuDe: 'Xem trước trang in' });
  const khungXem = h('div', { class: 'yc-xem', hidden: true }, xemTruoc.phanTu);
  const nutBang = h('button', { type: 'button', class: 'dang', 'aria-pressed': 'true' }, 'Bảng');
  const nutXem = h('button', { type: 'button', 'aria-pressed': 'false' }, 'Xem trước trang in');
  const doiCheDo = (cd) => { cheDo = cd; nutBang.classList.toggle('dang', cd === 'bang'); nutXem.classList.toggle('dang', cd === 'xem'); nutBang.setAttribute('aria-pressed', String(cd === 'bang')); nutXem.setAttribute('aria-pressed', String(cd === 'xem')); khungBang.hidden = cd !== 'bang'; khungXem.hidden = cd !== 'xem'; ve(); };
  nutBang.addEventListener('click', () => doiCheDo('bang'));
  nutXem.addEventListener('click', () => doiCheDo('xem'));
  const demLocNut = h('span', { class: 'dem' });

  let kqCuoi = null, kyCuoi = null;
  const moTaKy = (ky) => (st.theo === 'tat_ca' ? 'Không lọc theo kỳ' : `${ky.nhan} (${ngayVN(ky.tu)} – ${ngayVN(ky.den)}), tính theo ${THEO.find(([g]) => g === st.theo)[1].toLowerCase()}`);

  const dongBang = (cot, kq, { giay = false } = {}) => {
    const rows = [];
    let tt = 0;
    const dongVu = (v) => { tt++; return h('tr', {}, h('td', { class: 'so', 'data-nhan': '' }, tt), cot.map((c) => h('td', { class: [c.kieu === 'tien' || c.kieu === 'so' ? (giay ? 'phai' : 'so') : '', c.dai ? 'dai' : '', c.ma === 'ma_vu' ? 'ma' : ''].join(' ').trim() || null, 'data-nhan': c.nhan }, hienO(c, v, kq.ctx) || null))); };
    // Dòng tổng: cộng MỌI cột tiền đang hiện; nhãn gộp các cột đứng trước cột tiền đầu tiên
    const laTien = (c) => c.kieu === 'tien';
    const dau = Math.max(0, cot.findIndex(laTien)) || (cot.some(laTien) ? 0 : cot.length);
    const cong = (ds, c) => ds.reduce((s, v) => s + (Number(c.gt(v, kq.ctx)) || 0), 0);
    const dongTong = (nhan, t, lop) => h('tr', { class: lop }, h('td', { colspan: dau + 1, 'data-nhan': '' }, `${nhan} — ${t.dem} vụ`),
      cot.slice(dau).map((c) => h('td', { class: giay ? 'phai' : 'so', 'data-nhan': laTien(c) ? c.nhan : '' }, laTien(c) ? tienVN(cong(t.dong || kq.dong, c)) : null)));
    let gioiHan = giay ? Infinity : HIEN_TOI_DA;
    const them = (ds) => { for (const v of ds) { if (gioiHan-- <= 0) return; rows.push(dongVu(v)); } };
    if (kq.nhom.length) {
      for (const g of kq.nhom) { rows.push(h('tr', { class: 'nhom-dau' }, h('td', { colspan: cot.length + 1, 'data-nhan': '' }, `${g.nhan} · ${g.dem} vụ`))); them(g.dong); rows.push(dongTong('Cộng nhóm', g, 'tong-phu')); }
    } else them(kq.dong);
    rows.push(dongTong('TỔNG CỘNG', kq.tong, 'tong'));
    return rows;
  };

  const ve = () => {
    let ky;
    try { ky = tinhKy(); } catch (e) { dat(khungBang, h('div', { class: 'hop loi' }, e.message)); demO.textContent = ''; return; }
    const kq = chayBaoCao(dsVu, { ky, theo: st.theo, loc: st.loc, nhom: st.nhom, sap: st.sap, ngayDauKy: Number(dauKyO.value) || 10 });
    kqCuoi = kq; kyCuoi = ky;
    const cot = st.cot.map((m) => COT_THEO_MA[m]).filter(Boolean);
    demO.textContent = `${kq.so_khop} vụ khớp`;
    demLocNut.textContent = String(st.loc.length);
    // chip bộ lọc đang bật
    dat(chips, st.loc.filter((dk) => { const c = COT_THEO_MA[dk.cot]; return c.kieu === 'danh_muc' ? (dk.gt || []).length : ['trong', 'khong_trong'].includes(dk.tt) || (dk.gt !== '' && dk.gt != null) || (dk.gt2 !== '' && dk.gt2 != null); })
      .map((dk) => h('span', { class: 'chip-loc' }, moTaDieuKien(dk), h('button', { type: 'button', class: 'bo-chip', 'aria-label': `Bỏ bộ lọc: ${moTaDieuKien(dk)}`, onclick: () => { st.loc.splice(st.loc.indexOf(dk), 1); veLoc(); ve(); } }, '✕'))));
    if (!cot.length) { dat(khungBang, h('p', { class: 'trong-rong' }, 'Chọn ít nhất một cột ở mục 02.')); return; }
    if (cheDo === 'bang') {
      const tieuDe = h('tr', {}, h('th', {}, 'TT'), cot.map((c) => {
        const dang = st.sap?.cot === c.ma;
        return h('th', { class: c.kieu === 'tien' || c.kieu === 'so' ? 'so' : null, 'aria-sort': dang ? (st.sap.giam ? 'descending' : 'ascending') : 'none' },
          h('button', { type: 'button', class: 'nut-sap', title: 'Bấm để sắp xếp theo cột này', onclick: () => { st.sap = dang && !st.sap.giam ? { cot: c.ma, giam: true } : dang ? null : { cot: c.ma, giam: false }; dongBoSap(); ve(); } },
            c.nhan, dang ? (st.sap.giam ? ' ▼' : ' ▲') : ''));
      }));
      dat(khungBang,
        kq.so_khop === 0 ? h('p', { class: 'trong-rong' }, 'Không có vụ nào khớp. Thử nới bộ lọc hoặc đổi kỳ.') : null,
        kq.so_khop > HIEN_TOI_DA ? h('div', { class: 'hop cb' }, `Màn hình hiện ${HIEN_TOI_DA} vụ đầu; xuất Excel để có đủ ${kq.so_khop} vụ.`) : null,
        kq.so_khop ? h('table', { class: 'bang-yc' }, h('thead', {}, tieuDe), h('tbody', {}, dongBang(cot, kq))) : null);
    } else {
      xemTruoc.dat([h('section', { class: 'trang-giay ngang' },
        h('p', { class: 'giua dam' }, 'BÁO CÁO SỐ LIỆU XỬ PHẠT VI PHẠM HÀNH CHÍNH'),
        h('p', { class: 'giua nghieng' }, moTaKy(ky)),
        st.loc.length ? h('p', { class: 'nho' }, `Điều kiện: ${st.loc.map(moTaDieuKien).join('; ')}`) : null,
        h('table', { class: 'bang-giay' }, h('thead', {}, h('tr', {}, h('th', {}, 'TT'), cot.map((c) => h('th', {}, c.nhan)))), h('tbody', {}, dongBang(cot, kq, { giay: true }))),
        h('p', { class: 'nho nghieng cach-tren' }, `${kq.so_khop} vụ · lập lúc ${new Date().toLocaleString('vi-VN')}`))], `Báo cáo theo yêu cầu · ${kq.so_khop} vụ`);
    }
  };

  const xuatExcel = async () => {
    if (!kqCuoi) return;
    const cot = st.cot.map((m) => COT_THEO_MA[m]).filter(Boolean);
    if (!cot.length) { ctx.thongBao('Chọn ít nhất một cột.', 'cb'); return; }
    const [{ taoExcelYeuCau }, { taiXuong, MIME_XLSX }] = await Promise.all([import('../xuat/xlsx.js'), import('../xuat/goi.js')]);
    const byte = await ctx.thucHien(() => taoExcelYeuCau(kqCuoi, cot, { tieuDe: 'BÁO CÁO SỐ LIỆU XỬ PHẠT VI PHẠM HÀNH CHÍNH', hienO,
      dongMoTa: [moTaKy(kyCuoi), st.loc.length ? `Điều kiện: ${st.loc.map(moTaDieuKien).join('; ')}` : 'Không có điều kiện lọc', st.nhom ? `Gom nhóm: ${NHOM_THEO.find(([g]) => g === st.nhom)[1]}` : ''].filter(Boolean) }));
    if (byte) taiXuong(`Bao-cao-theo-yeu-cau-${new Date().toISOString().slice(0, 10)}.xlsx`, byte, MIME_XLSX);
  };

  // ---------------- Bố cục ----------------
  const ngan = h('aside', { class: 'bc-cau-hinh yc-ngan', id: 'yc-ngan', 'aria-label': 'Cấu hình báo cáo' },
    h('div', { class: 'dau-ngan' }, h('strong', {}, 'Cột & bộ lọc'), h('button', { type: 'button', class: 'nho', 'aria-label': 'Đóng ngăn cấu hình', onclick: () => dongNgan() }, '✕')),
    h('div', { class: 'the' }, h('h3', {}, h('span', { class: 'so-muc' }, '01'), 'Kỳ & cơ sở ngày'), khungKy),
    h('div', { class: 'the' }, h('h3', {}, h('span', { class: 'so-muc' }, '02'), 'Cột hiển thị'), h('p', { class: 'nhat' }, 'Tích chọn cột; kéo thả hoặc ↑↓ để đổi thứ tự.'), dsCotUl),
    h('div', { class: 'the' }, h('h3', {}, h('span', { class: 'so-muc' }, '03'), 'Bộ lọc'), khungLoc),
    h('div', { class: 'the' }, h('h3', {}, h('span', { class: 'so-muc' }, '04'), 'Gom nhóm & sắp xếp'),
      h('label', { class: 'o' }, h('span', {}, 'Gom nhóm'), nhomO),
      h('label', { class: 'o' }, h('span', {}, 'Sắp xếp theo'), sapO),
      h('label', { class: 'chon-hang' }, giamO, 'Giảm dần')),
    h('div', { class: 'the' }, h('h3', {}, 'Mẫu báo cáo'), mauO,
      h('div', { class: 'hang' },
        h('button', { type: 'button', class: 'chinh', onclick: luuMau }, 'Lưu thành mẫu'),
        h('button', { type: 'button', onclick: xoaMau }, 'Xoá mẫu')),
      h('div', { class: 'hang' },
        h('button', { type: 'button', class: 'nho', onclick: xuatJSON }, 'Xuất JSON'),
        h('button', { type: 'button', class: 'nho', onclick: () => chonJSON.click() }, 'Nhập JSON'), chonJSON),
      h('p', { class: 'nhat' }, 'Mẫu lưu trên máy này; xuất JSON để chuyển sang máy khác.')),
    h('div', { class: 'chan-ngan' }, h('button', { type: 'button', class: 'chinh rong-het', onclick: () => dongNgan() }, 'Xem kết quả')));
  const nutNgan = h('button', { type: 'button', class: 'nut-ngan', 'aria-controls': 'yc-ngan', 'aria-expanded': 'false', onclick: () => moNgan() }, bieuTuong('loc', 16), 'Cột & bộ lọc ', demLocNut);
  const moNgan = () => { ngan.classList.add('mo'); nutNgan.setAttribute('aria-expanded', 'true'); document.body.classList.add('khoa-cuon'); ngan.querySelector('select, input, button')?.focus(); };
  const dongNgan = () => { ngan.classList.remove('mo'); nutNgan.setAttribute('aria-expanded', 'false'); document.body.classList.remove('khoa-cuon'); nutNgan.focus(); };
  ngan.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ngan.classList.contains('mo')) dongNgan(); });

  main.append(
    h('div', { class: 'dau-man' },
      dauTrang('Báo cáo · Tự dựng', 'Báo cáo theo yêu cầu', laDonVi ? `Bảng số liệu vụ việc của đơn vị ${ctx.nguoi.don_vi}: chọn kỳ, cột, bộ lọc, gom nhóm rồi xuất Excel.` : 'Chọn kỳ, cột, bộ lọc, gom nhóm — xem ngay, xuất Excel hoặc in. Lưu thành mẫu để dùng lại.'),
      h('div', { class: 'thao-tac-dau' },
        h('button', { type: 'button', onclick: xuatExcel }, bieuTuong('tai', 16), 'Xuất Excel'),
        h('button', { type: 'button', onclick: () => { doiCheDo('xem'); setTimeout(() => window.print(), 50); } }, bieuTuong('in', 16), 'In'))),
    h('div', { class: 'bc-luoi yc-luoi' },
      ngan,
      h('div', { class: 'yc-ket-qua' },
        h('div', { class: 'thanh-kq khong-in' }, nutNgan, demO, h('div', { class: 'phan-doan', role: 'group', 'aria-label': 'Cách xem' }, nutBang, nutXem)),
        h('div', { class: 'khong-in' }, chips),
        khungBang, khungXem)));
  veKhungKy(); veCot(); veLoc(); veMau(); ve();
}
