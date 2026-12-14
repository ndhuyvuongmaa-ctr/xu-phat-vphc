// XP-R2-2 — Đơn vị: tải file mẫu Excel / nhập nhiều vụ từ file / xuất hồ sơ của đơn vị ra Excel (cùng mẫu).
// Tệp đọc NGAY TRONG TRÌNH DUYỆT bằng JSZip (không gửi tệp đi đâu); chỉ dữ liệu từng dòng được gửi lên để kiểm
// (hàm kiem_nhap_nhieu — chính kiem_loi lúc gửi) và để gửi hồ sơ (gui_de_nghi, mỗi dòng = 1 hồ sơ chờ pháp chế duyệt).
import { layLinhVuc, timLinhVuc } from './linh-vuc.js';
import { h, xoa, ngayVN } from './dom.js';
import { taiJSZip, taiXuong, MIME_XLSX } from './xuat/goi.js';
import { sheetNhieuTang, dongGoiXlsx, giaTriO, COT_SO_EXCEL } from './xuat/xlsx.js';
import { LOAI_DOI_TUONG, KET_QUA_VU, hienGiaTri } from './truong.js';
import { MA_DON_VI_RA_QD, goiYDonViRaQD } from './don-vi-ra-qd.js';

export const GIOI_HAN_DONG = 500;
import { LY_DO_THEM } from './truong.js';
export { LY_DO_THEM };
const BO = new Set(['ma_vu', 'don_vi', 'trang_thai', 'da_nop', 'thi_hanh', 'hoan_mien_giam', 'cuong_che', 'khieu_nai']);
/** Cột của file mẫu = cột Sổ (R2-6) trừ các cột chỉ hệ mới có. */
export const COT_MAU = COT_SO_EXCEL.filter((c) => !BO.has(c.ma));

const VI_DU = {
  so_bb: '01/BB-VPHC', ngay_bb: '2026-11-20', nguoi_lap_bb: 'Nguyen Van Thu - Chuyen vien (gia)', ten_vi_pham: 'Nguyen Van Gia (vi du)',
  hanh_vi: 'Hanh vi vi du (gia)', so_qd: '999/QĐ-XPHC', ngay_qd: '2026-11-22', nguoi_ra_qd: 'Le Van Ky - Pho Giam doc (gia)', don_vi_ra_qd: 'DAD', can_cu: 'Dieu 999 Nghi dinh gia',
  so_tien: 1000000, quoc_tich: 'Viet Nam', hinh_thuc: 'Phạt tiền', loai_doi_tuong: 'ca_nhan_tu_18', ket_qua_vu: 'da_ra_qd', thi_hanh: 'chua_xong', lan_nop: [],
};
const GHI_CHU_MAU = [
  'Ghi chú cách điền: mỗi vụ một dòng, bắt đầu từ dòng ngay dưới dòng ví dụ; XOÁ dòng "Ví dụ" trước khi nhập (hoặc để nguyên — hệ tự bỏ qua).',
  'Cột "Số; ngày": ghi số rồi chữ "ngày" rồi ngày dạng dd/mm/yyyy, vd: 01/BB-VPHC ngày 20/11/2026. Ngày ở cột riêng cũng ghi dd/mm/yyyy.',
  'Số tiền: chỉ gõ số (vd 1000000), không dấu chấm, không chữ "đ". Cột "Phạt tiền" (theo dõi): ghi x nếu đã thi hành xong, có thể kèm (dd/mm/yyyy).',
  `Loại đối tượng: ${LOAI_DOI_TUONG.map((x) => x[1]).join(' / ')}. Kết quả vụ: ${KET_QUA_VU.map((x) => x[1]).join(' / ')}.`,
  `Mỗi lần nhập tối đa ${GIOI_HAN_DONG} dòng. Dữ liệu chỉ vào sổ sau khi pháp chế nhận hồ sơ.`,
];

/** Tải file mẫu: tiêu đề như Sổ + 1 dòng ví dụ GIẢ + ghi chú định dạng. */
export async function taoFileMau() {
  const viDu = { ...VI_DU, linh_vuc: layLinhVuc().find((l) => l.dang_dung)?.id ?? null };
  const dong = [COT_MAU.map((c, i) => (c.ma === 'tt' ? 'Ví dụ' : giaTriO(c, viDu, i)))];
  const ghiChuLV = layLinhVuc().some((l) => l.dang_dung) ? [`Cột "Lĩnh vực" (bắt buộc): ghi đúng một trong các tên sau — ${layLinhVuc().filter((l) => l.dang_dung).map((l) => l.ten).join('; ')}.`] : [];
  return dongGoiXlsx([{ ten: 'Ho so vu viec', xml: sheetNhieuTang(COT_MAU, dong, { ghiChu: [...GHI_CHU_MAU, ...ghiChuLV] }) }]);
}
export async function taiMau() {
  taiXuong('Mau-nhap-ho-so-vu-viec.xlsx', await taoFileMau(), MIME_XLSX);
}

/** Xuất hồ sơ của đơn vị (cùng mẫu, đọc lại được bằng "Nhập từ file"). */
export async function xuatDonVi(ctx, dsVu) {
  const ds = dsVu.filter((v) => v.trang_thai === 'hieu_luc').sort((a, b) => String(a.ngay_bb).localeCompare(String(b.ngay_bb)));
  const cot = [...COT_MAU, COT_SO_EXCEL.find((c) => c.ma === 'ma_vu')];
  const byte = await dongGoiXlsx([{ ten: 'Ho so vu viec', xml: sheetNhieuTang(cot, ds.map((v, i) => cot.map((c) => giaTriO(c, v, i)))) }]);
  taiXuong(`Ho-so-vu-viec-${ctx.nguoi.don_vi}-${new Date().toISOString().slice(0, 10)}.xlsx`, byte, MIME_XLSX);
}

// ---------------- Đọc .xlsx ----------------
const chiSoCot = (ref) => { const m = /^([A-Z]+)/.exec(ref); let n = 0; for (const ch of m[1]) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };
const giaiXml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d))).replace(/&#x([0-9a-f]+);/gi, (_, d) => String.fromCodePoint(parseInt(d, 16))).replace(/&amp;/g, '&');
const chuTrongThe = (x) => [...x.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => giaiXml(m[1])).join('');

/** Một sheet XML + bảng chuỗi chung → mảng hàng (mỗi hàng là mảng giá trị chữ/số). */
function hangTuSheet(sheet, chung) {
  const hang = [];
  for (const r of sheet.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)) {
    const so = Number((/\br="(\d+)"/.exec(r[1]) || [])[1]) || hang.length + 1;
    const dong = [];
    for (const c of r[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = (/\br="([A-Z]+\d+)"/.exec(c[1]) || [])[1];
      if (!ref) continue;
      const t = (/\bt="(\w+)"/.exec(c[1]) || [])[1];
      const ben = c[2] || '';
      const v = (/<v>([\s\S]*?)<\/v>/.exec(ben) || [])[1];
      let gt = null;
      if (t === 's') gt = chung[Number(v)] ?? '';
      else if (t === 'inlineStr') gt = chuTrongThe(ben);
      else if (t === 'str' || t === 'e') gt = v !== undefined ? giaiXml(v) : '';
      else if (t === 'b') gt = v === '1';
      else if (v !== undefined) gt = Number(v);
      dong[chiSoCot(ref)] = gt;
    }
    hang[so - 1] = dong;
  }
  return Array.from(hang, (x) => x || []);
}

/** Mở .xlsx: trả { z, danhSach: [{ten, duong}], chung } (duong = đường dẫn trong gói). */
async function moXlsx(byte) {
  const JSZip = await taiJSZip();
  const z = await JSZip.loadAsync(byte);
  const wb = await z.file('xl/workbook.xml')?.async('string');
  if (!wb) throw new Error('Không phải tệp Excel (.xlsx) hợp lệ');
  const rels = await z.file('xl/_rels/workbook.xml.rels')?.async('string') || '';
  const ss = await z.file('xl/sharedStrings.xml')?.async('string');
  const chung = ss ? [...ss.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => chuTrongThe(m[1])) : [];
  const danhSach = [...wb.matchAll(/<sheet\b[^>]*>/g)].map((m, k) => {
    const rid = (/r:id="([^"]+)"/.exec(m[0]) || [])[1];
    const ten = giaiXml((/\bname="([^"]*)"/.exec(m[0]) || [])[1] || `Sheet${k + 1}`);
    let dich = (new RegExp(`<Relationship\\b[^>]*Id="${rid}"[^>]*Target="([^"]+)"`).exec(rels) || new RegExp(`<Relationship\\b[^>]*Target="([^"]+)"[^>]*Id="${rid}"`).exec(rels) || [])[1] || `worksheets/sheet${k + 1}.xml`;
    return { ten, duong: `xl/${dich.replace(/^\/?xl\//, '').replace(/^\//, '')}` };
  });
  return { z, danhSach, chung };
}

/** Đọc sheet đầu tiên thành mảng hàng. */
export async function docXlsx(byte) {
  const { z, danhSach, chung } = await moXlsx(byte);
  const sheet = danhSach[0] && await z.file(danhSach[0].duong)?.async('string');
  if (!sheet) throw new Error('Không đọc được trang tính đầu tiên');
  return hangTuSheet(sheet, chung);
}

/** Đọc MỌI sheet: [{ten, hang}] (sheet lỗi/không có dữ liệu → hang rỗng). */
export async function docXlsxCacSheet(byte) {
  const { z, danhSach, chung } = await moXlsx(byte);
  const kq = [];
  for (const sh of danhSach) { const x = await z.file(sh.duong)?.async('string'); kq.push({ ten: sh.ten, hang: x ? hangTuSheet(x, chung) : [] }); }
  return kq;
}

// ---------------- Chuyển hàng → dữ liệu vụ ----------------
const ngayTuSo = (n) => { const d = new Date(Date.UTC(1899, 11, 30) + Math.round(n) * 86400000); return d.toISOString().slice(0, 10); };
/** Ngày dd/mm/yyyy (hoặc số ngày kiểu Excel, hoặc yyyy-mm-dd) → 'YYYY-MM-DD'; sai → undefined. */
export function docNgay(x) {
  if (x === null || x === undefined || x === '') return null;
  if (typeof x === 'number') return x > 20000 && x < 80000 ? ngayTuSo(x) : undefined;
  const s = String(x).trim();
  let m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
  if (m) { const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])]; const t = new Date(Date.UTC(y, mo - 1, d)); return t.getUTCDate() === d && t.getUTCMonth() === mo - 1 ? t.toISOString().slice(0, 10) : undefined; }
  m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return m ? s : undefined;
}
const chu = (x) => { const s = x === null || x === undefined ? '' : String(x).trim(); return s === '' ? null : s; };
const timNhan = (ds, x) => { const s = String(x ?? '').trim().toLowerCase(); if (!s) return null; const f = ds.find(([g, n]) => g === s || n.toLowerCase() === s || n.toLowerCase().startsWith(s)); return f ? f[0] : undefined; };

/** Tách "01/BB ngày 20/11/2026" → [số, ngày]. */
function tachSoNgay(x) {
  if (typeof x === 'number') return [String(x), null];
  const s = chu(x);
  if (!s) return [null, null];
  const m = /^(.*?)[\s;,]*ngày\s*(\S+)\s*$/i.exec(s);
  if (!m) return [s, null];
  return [chu(m[1]), docNgay(m[2])];
}

/** Tìm vị trí cột theo chữ tiêu đề (3 tầng đầu). Trả Map(ma cột → chỉ số) và số dòng tiêu đề. */
function banDoCot(hang) {
  const vt = new Map();
  let soTieuDe = 0;
  for (let r = 0; r < Math.min(hang.length, 6); r++) {
    (hang[r] || []).forEach((g, i) => {
      const s = String(g ?? '').trim().toLowerCase();
      const c = COT_MAU.find((x) => x.nhan.toLowerCase() === s) || (s === 'mã vụ' ? { ma: 'ma_vu' } : null);
      if (c && !vt.has(c.ma)) { vt.set(c.ma, i); soTieuDe = r + 1; }
    });
  }
  return { vt, soTieuDe };
}

/** Hàng Excel → { duLieu, loiDoc[] }. */
function hangThanhVu(r, vt, donViNhap) {
  const lay = (ma) => (vt.has(ma) ? r[vt.get(ma)] : undefined);
  const d = {};
  const loi = [];
  const datNgay = (k, x, ten) => { const v = docNgay(x); if (v === undefined) loi.push(`${ten}: "${x}" không phải ngày dd/mm/yyyy`); else if (v) d[k] = v; };
  const [sbb, nbb] = tachSoNgay(lay('so_ngay_bb'));
  if (sbb) d.so_bb = sbb;
  if (nbb === undefined) loi.push('Số; ngày biên bản: ngày sai dạng dd/mm/yyyy'); else if (nbb) d.ngay_bb = nbb;
  const [sqd, nqd] = tachSoNgay(lay('so_ngay_qd'));
  if (sqd) d.so_qd = sqd;
  if (nqd === undefined) loi.push('Số; ngày quyết định: ngày sai dạng dd/mm/yyyy'); else if (nqd) d.ngay_qd = nqd;
  for (const k of ['nguoi_lap_bb', 'ten_vi_pham', 'hanh_vi', 'nguoi_ra_qd', 'can_cu', 'phat_bo_sung', 'khac_phuc', 'ghi_chu', 'quoc_tich', 'hinh_thuc']) { const v = chu(lay(k)); if (v) d[k] = v; }
  // XP-LV3: Lĩnh vực — ghi đúng TÊN trong danh mục đang dùng; không khớp thì báo lỗi dòng (để trống: máy chủ báo "Chưa chọn lĩnh vực")
  const lv = chu(lay('linh_vuc'));
  if (lv) { const ma = timLinhVuc(lv); if (ma) d.linh_vuc = ma; else loi.push(`Lĩnh vực "${lv}" không có trong danh mục (${layLinhVuc().filter((l) => l.dang_dung).map((l) => l.ten).join('; ')})`); }
  // XP-R5-1: Đơn vị ban hành quyết định — ghi mã (DAD, CXR…); để trống thì hệ gợi ý từ chức vụ người ra quyết định
  const dvq = chu(lay('don_vi_ra_qd'));
  if (dvq) { const ma = dvq.toUpperCase(); if (MA_DON_VI_RA_QD.includes(ma)) d.don_vi_ra_qd = ma; else loi.push(`Đơn vị ban hành quyết định "${dvq}" không có trong danh sách (${MA_DON_VI_RA_QD.join(', ')})`); }
  else { const g = goiYDonViRaQD(d.nguoi_ra_qd, donViNhap); if (g) d.don_vi_ra_qd = g; }
  const tien = lay('so_tien');
  if (tien !== undefined && tien !== null && tien !== '') {
    const n = typeof tien === 'number' ? tien : Number(String(tien).replace(/[.\s,đ]/gi, ''));
    if (!Number.isFinite(n) || n < 0) loi.push(`Số tiền "${tien}" không phải số`); else d.so_tien = Math.round(n);
  }
  const loai = lay('loai_doi_tuong');
  if (chu(loai)) { const g = timNhan(LOAI_DOI_TUONG, loai); if (g === undefined) { d.loai_doi_tuong = 'khac'; d.loai_doi_tuong_khac = chu(String(loai).replace(/^khác:\s*/i, '')); } else d.loai_doi_tuong = g; }
  const kq = lay('ket_qua_vu');
  if (chu(kq)) { const g = timNhan(KET_QUA_VU, kq); if (g === undefined) loi.push(`Kết quả vụ "${kq}" không có trong danh sách`); else d.ket_qua_vu = g; }
  if (vt.has('ngay_giao_qd')) datNgay('ngay_giao_qd', lay('ngay_giao_qd'), 'Ngày giao quyết định');
  const td = chu(lay('td_tien'));
  if (td && /^x\b/i.test(td)) { d.thi_hanh = 'da_xong'; const m = /(\d{1,2}\/\d{1,2}\/\d{4})/.exec(td); if (m) d.ngay_thi_hanh = docNgay(m[1]) || undefined; }
  if (!d.ket_qua_vu && d.so_qd) d.ket_qua_vu = 'da_ra_qd';
  return { duLieu: d, loiDoc: loi };
}

/** Đọc tệp → danh sách dòng { so (số dòng Excel), duLieu, loiDoc }. */
export async function docFileHoSo(byte, donViNhap) {
  const hang = await docXlsx(byte);
  const { vt, soTieuDe } = banDoCot(hang);
  if (!vt.has('so_ngay_bb') || !vt.has('ten_vi_pham')) throw new Error('Không nhận ra tiêu đề cột — hãy dùng đúng "File mẫu" (tải ở nút bên cạnh)');
  const ds = [];
  for (let i = soTieuDe; i < hang.length; i++) {
    const r = hang[i] || [];
    const dau = r[0];
    if (typeof dau === 'string' && dau.trim() && !/^\d+$/.test(dau.trim())) continue;   // dòng "Ví dụ", dòng ghi chú
    if (!r.some((x, j) => j > 0 && x !== null && x !== undefined && String(x).trim() !== '')) continue;   // dòng trống
    ds.push({ so: i + 1, ...hangThanhVu(r, vt, donViNhap) });
  }
  return ds;
}

/** Khoá trùng hồ sơ thêm, chuẩn hoá như máy chủ (migration 018): số BB bỏ mọi khoảng trắng / ký tự vô hình, không phân biệt hoa thường; kèm ngày BB. */
export const khoaBienBan = (d) => `${String(d.so_bb ?? '').normalize('NFC').replace(/[\s\u00a0\u00ad\u180e\u2000-\u200f\u2028-\u202f\u205f-\u2064\u3000\ufeff]/g, '').toLowerCase()}|${d.ngay_bb ?? ''}`;

/**
 * Trạng thái nút gửi theo số dòng CÒN gửi được (dòng đã gửi đã rời danh sách; dòng lỗi / bị từ chối mang `loi`).
 * `xong` chỉ có chữ khi đã gửi ít nhất một lượt và không còn dòng nào gửi được.
 */
export function trangThaiGui(ds, daGui = 0) {
  const chon = ds.filter((x) => x.chon && !x.loi.length).length;
  const tuChoi = ds.filter((x) => x.tuChoi).length;
  const het = (daGui > 0 || tuChoi > 0) && !ds.some((x) => !x.loi.length);
  return { chon, xong: het ? `Đã gửi xong — ${daGui} hồ sơ đã gửi, ${tuChoi} bị từ chối (xem lý do ở từng dòng)` : '' };
}

// ---------------- Hộp nhập từ file ----------------
export function moNhapFile(ctx) {
  // xoá giá trị khi bấm để chọn lại ĐÚNG tệp vừa sửa trong Excel vẫn đọc lại
  const chonTep = h('input', { type: 'file', accept: '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'aria-label': 'Chọn tệp Excel', onclick: (e) => { e.target.value = ''; } });
  const khung = h('div', {});
  const tomTat = h('p', { class: 'nhat' });
  let ds = [], daGui = 0;
  const nutGui = h('button', { class: 'chinh', type: 'button', disabled: true }, 'Gửi hồ sơ');
  const capNhatNut = () => {
    const { chon, xong } = trangThaiGui(ds, daGui);
    nutGui.disabled = !chon;
    nutGui.textContent = chon ? `Gửi ${chon} hồ sơ` : 'Gửi hồ sơ';
    if (xong) tomTat.textContent = xong;
  };

  const ve = () => {
    const tot = ds.filter((x) => !x.loi.length).length;
    const tuChoi = ds.filter((x) => x.tuChoi).length;
    tomTat.textContent = daGui || tuChoi
      ? `Đã gửi ${daGui} hồ sơ. Còn ${ds.length} dòng: ${tot} dòng gửi được, ${ds.length - tot} dòng lỗi hoặc bị từ chối (tô đỏ — sửa trong Excel rồi nhập lại).`
      : `Đọc được ${ds.length} dòng: ${tot} dòng hợp lệ, ${ds.length - tot} dòng lỗi (tô đỏ — sửa trong Excel rồi nhập lại).`;
    dat2(khung, h('div', { class: 'cuon' }, h('table', { class: 'bang-nhap giu' },
      h('thead', {}, h('tr', {}, ['', 'Dòng', 'Số; ngày BB', 'Tên tổ chức, cá nhân', 'Hành vi', 'Số; ngày QĐ', 'Số tiền', 'Kiểm tra'].map((t) => h('th', {}, t)))),
      h('tbody', {}, ds.map((x) => h('tr', { class: x.loi.length ? 'loi' : null },
        h('td', {}, h('input', { type: 'checkbox', 'aria-label': `Chọn dòng ${x.so}`, checked: x.chon, disabled: !!x.loi.length, onchange: (e) => { x.chon = e.target.checked; capNhatNut(); } })),
        h('td', { class: 'so' }, x.so),
        h('td', {}, [x.duLieu.so_bb, x.duLieu.ngay_bb && ngayVN(x.duLieu.ngay_bb)].filter(Boolean).join(' ngày ')),
        h('td', {}, x.duLieu.ten_vi_pham || ''),
        h('td', { class: 'dai' }, x.duLieu.hanh_vi || ''),
        h('td', {}, [x.duLieu.so_qd, x.duLieu.ngay_qd && ngayVN(x.duLieu.ngay_qd)].filter(Boolean).join(' ngày ')),
        h('td', { class: 'so' }, x.duLieu.so_tien ? hienGiaTri('so_tien', x.duLieu.so_tien) : ''),
        h('td', { class: 'dai' }, x.loi.length ? h('ul', { class: 'ds-loi' }, x.loi.map((l) => h('li', {}, l))) : h('span', { class: 'nhan tot' }, 'Hợp lệ'),
          x.canhBao?.length ? h('div', { class: 'nhat' }, `Lưu ý: ${x.canhBao.join('; ')}`) : null)))))));
    capNhatNut();
  };
  const dat2 = (el, ...k) => { xoa(el); el.append(...k); };

  chonTep.addEventListener('change', async () => {
    const tep = chonTep.files?.[0];
    if (!tep) return;
    dat2(khung, h('p', { class: 'dang-tai' }, 'Đang đọc tệp…'));
    try {
      if (tep.size > 10 * 1024 * 1024) throw new Error('Tệp lớn quá 10 MB');
      const doc = await docFileHoSo(new Uint8Array(await tep.arrayBuffer()), ctx.nguoi.don_vi);
      if (!doc.length) throw new Error('Không có dòng dữ liệu nào (dưới dòng tiêu đề)');
      if (doc.length > GIOI_HAN_DONG) throw new Error(`Tệp có ${doc.length} dòng — mỗi lần nhập tối đa ${GIOI_HAN_DONG} dòng, hãy tách tệp`);
      const kt = await ctx.api.rpc('kiem_nhap_nhieu', { p_dong: doc.map((x) => x.duLieu) });
      // Trùng số + ngày biên bản ngay trong tệp
      const daThay = new Map();
      ds = doc.map((x, i) => {
        const khoa = khoaBienBan(x.duLieu);
        const loiTrung = x.duLieu.so_bb && x.duLieu.ngay_bb && daThay.has(khoa) ? [`Trùng số + ngày biên bản với dòng ${daThay.get(khoa)} trong tệp`] : [];
        if (x.duLieu.so_bb) daThay.set(khoa, x.so);
        const loi = [...x.loiDoc, ...loiTrung, ...(kt[i]?.loi || [])];
        return { ...x, loi, canhBao: kt[i]?.canh_bao || [], chon: !loi.length };
      });
      daGui = 0;
      ve();
    } catch (e) {
      dat2(khung, h('div', { class: 'hop loi' }, e.message || String(e)));
      ds = []; daGui = 0; capNhatNut(); tomTat.textContent = '';
    }
  });

  nutGui.addEventListener('click', async () => {
    const chon = ds.filter((x) => x.chon && !x.loi.length);
    if (!chon.length) return;
    nutGui.disabled = true;   // chặn bấm 2 lần trong lúc hỏi xác nhận
    if (!(await ctx.xacNhan('Gửi hồ sơ', `Gửi ${chon.length} hồ sơ cho pháp chế? Mỗi dòng là một hồ sơ riêng, vào sổ sau khi pháp chế nhận.`, `Gửi ${chon.length} hồ sơ`))) { capNhatNut(); return; }
    let tot = 0;
    for (const x of chon) {
      nutGui.textContent = `Đang gửi ${chon.indexOf(x) + 1}/${chon.length}…`;
      try {
        const kq = await ctx.api.rpc('gui_de_nghi', { p_loai: 'them', p_vu_id: null, p_du_lieu: x.duLieu, p_ly_do: `${LY_DO_THEM} (nhập từ file, dòng ${x.so})` });
        if (kq?.ok) { tot++; x.chon = false; x.daGui = true; } else Object.assign(x, { loi: kq?.loi || ['Không gửi được'], chon: false, tuChoi: true });
      } catch (e) { Object.assign(x, { loi: [e.message || String(e)], chon: false, tuChoi: true }); }
    }
    ds = ds.filter((x) => !x.daGui);
    daGui += tot;
    ve();
    ctx.thongBao(`Đã gửi ${tot}/${chon.length} hồ sơ.${tot < chon.length ? ' Các dòng còn lại xem lỗi trong bảng.' : ''}`, tot === chon.length ? 'ok' : 'cb');
    if (tot === chon.length) { ht.dong(); ctx.diDen('de_nghi'); }
  });

  const ht = ctx.hopThoai({
    tieuDe: 'Nhập nhiều vụ việc từ file Excel', lop: 'rong',
    than: [
      h('p', {}, 'Dùng đúng file mẫu (nút "Tải file mẫu"). Tệp chỉ được đọc ngay trên máy này, không gửi đi đâu; hệ kiểm từng dòng như khi thêm bằng tay. ',
        h('strong', {}, `Tối đa ${GIOI_HAN_DONG} dòng mỗi lần.`)),
      h('div', { class: 'hang' }, chonTep, h('button', { type: 'button', onclick: taiMau }, 'Tải file mẫu')),
      tomTat, khung],
    nut: [h('button', { type: 'button', onclick: () => ht.dong() }, 'Đóng'), nutGui],
  });
}

