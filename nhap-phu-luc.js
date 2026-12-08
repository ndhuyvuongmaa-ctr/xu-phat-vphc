// XP-R5-4 — Phụ lục tháng: Tải file mẫu · Nhập từ file · Xuất Excel (GỘP 1 bộ: PL1 + PL2 + đề cương = 1 file .xlsx, 3 sheet).
// Tệp được đọc NGAY TRONG TRÌNH DUYỆT; chỉ dữ liệu từng dòng gửi lên hàm nhap_phu_luc (kiểm thử rồi ghi TẤT CẢ HOẶC KHÔNG,
// dùng chung luật của luu_kh_kiem_tra / luu_cuoc_kiem_tra / luu_phu_luc_ky). File xuất nhập lại được.
import { h, xoa } from './dom.js';
import { taiXuong, MIME_XLSX } from './xuat/goi.js';
import { sheetPhang, sheetBieuMau, dongGoiXlsx } from './xuat/xlsx.js';
import { docXlsxCacSheet, docNgay, GIOI_HAN_DONG } from './nhap-excel.js';
import { mucKy, mucKyCacDonVi } from './bao-cao/ngoai-bang.js';
import { kyThang } from './bao-cao/ky.js';
import { thuTuDonVi } from './don-vi-ra-qd.js';

export const TEN_SHEET = { pl1: 'PL1 Ke hoach', pl2: 'PL2 Cuoc kiem tra', dc: 'De cuong' };
export const COT_PL1 = ['Năm', 'Nội dung kiểm tra', 'Đối tượng', 'Thời gian dự kiến', 'Ghi chú'];
export const COT_PL2 = ['Nội dung', 'Đối tượng', 'Ngày bắt đầu', 'Ngày kết thúc', 'Thời gian theo kế hoạch', 'Ghi chú'];
export const COT_DC = ['Mục', 'Số', 'Nội dung'];
export const MUC_DC = ['1. Công tác tiếp công dân', '2. Tiếp nhận, phân loại và xử lý đơn'];
const VI_DU_NOTE = 'Ví dụ (xoá dòng này)';

const bo = (x) => String(x ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim().replace(/\s+/g, ' ');
const chu = (x) => { const s = x === null || x === undefined ? '' : String(x).trim(); return s === '' ? null : s; };
const dmy = (s) => { const t = String(s ?? '').slice(0, 10); return t ? `${t.slice(8, 10)}/${t.slice(5, 7)}/${t.slice(0, 4)}` : ''; };
const iso10 = (s) => String(s ?? '').slice(0, 10);

// ---------------- File mẫu ----------------
// XP-R6-M — File mẫu trình bày GIỐNG bản Word gửi Cục (Phụ lục 1, Phụ lục 2, Đề cương): tiêu đề, cột TT, tên cột như Word,
// "Thời gian thực hiện" chia Từ ngày / Đến ngày, dòng ghi chú cách điền, dòng ví dụ in nghiêng "xoá dòng này", dòng trống kẻ sẵn.
// Không cột đơn vị (lấy từ tài khoản); năm kế hoạch lấy theo kỳ khi nhập. File cũ (dạng bảng phẳng) vẫn nhập được.
export const MAU_PL1 = ['TT', 'Nội dung kiểm tra', 'Đối tượng', 'Thời gian dự kiến thực hiện', 'Ghi chú'];
export const MAU_PL2 = [
  ['TT', 'Nội dung cuộc kiểm tra đã thực hiện', 'Đối tượng kiểm tra', 'Thời gian thực hiện', null, 'Thời gian theo kế hoạch được phê duyệt', 'Ghi chú'],
  [null, null, null, 'Từ ngày', 'Đến ngày', null, null],
];
export const MAU_DC = ['Mục', 'Số đơn', 'Nội dung'];
const nhanKy = (k) => (k ? ` ${k.nhan.replace(/^Tháng\s*/i, 'THÁNG ')}` : ' THÁNG ...../20...');
const tuDen = (k) => (k ? `từ ngày ${dmy(k.tu)} đến ngày ${dmy(k.den)}` : 'từ ngày ..../..../20... đến ngày ..../..../20...');

/** File mẫu: 3 sheet trình bày như Phụ lục 1, Phụ lục 2, Đề cương của văn bản Word. k (tuỳ chọn) = kỳ đang chọn để ghi sẵn tháng. */
export async function taoFileMauPhuLuc(k = null) {
  const pl1 = sheetBieuMau({
    dau: [{ chu: 'Phụ lục 1', kieu: 'dam' }, { chu: `DỰ THẢO KẾ HOẠCH KIỂM TRA NĂM ${k ? String(k.den).slice(0, 4) : '20...'}`, kieu: 'dam' },
      { chu: '(Mỗi việc kiểm tra dự kiến ghi một dòng. Không có thì để trống bảng. Năm kế hoạch lấy theo kỳ đang chọn khi nhập.)', kieu: 'nghieng', cao: 30 }],
    tieuDe: [MAU_PL1],
    hang: [{ o: [1, VI_DU_NOTE + ': Kiểm tra công tác bảo đảm an ninh hàng không', 'Các doanh nghiệp tại cảng (giả)', 'Quý III/2026', ''], nghieng: true }],
    rong: [6, 48, 30, 22, 20], soDongTrong: 10,
  });
  const pl2 = sheetBieuMau({
    dau: [{ chu: 'Phụ lục 2', kieu: 'dam' }, { chu: `BẢNG BÁO CÁO TÌNH HÌNH THỰC HIỆN KẾ HOẠCH KIỂM TRA${nhanKy(k)}`, kieu: 'dam' },
      { chu: `(Kỳ báo cáo ${tuDen(k)}. Mỗi cuộc kiểm tra đã thực hiện ghi một dòng; ngày ghi dạng ngày/tháng/năm, vd 25/09/2026.)`, kieu: 'nghieng', cao: 30 }],
    tieuDe: MAU_PL2,
    gop: ['A1:A2', 'B1:B2', 'C1:C2', 'D1:E1', 'F1:F2', 'G1:G2'],
    hang: [{ o: [1, VI_DU_NOTE + ': Kiểm tra an ninh khu vực nhà ga', 'Đơn vị khai thác nhà ga (giả)', '25/09/2026', '27/09/2026', 'Quý III/2026', ''], nghieng: true }],
    rong: [6, 44, 28, 13, 13, 24, 18], soDongTrong: 10,
  });
  const dc = sheetBieuMau({
    dau: [{ chu: 'ĐỀ CƯƠNG', kieu: 'dam' }, { chu: 'VỀ CÔNG TÁC TIẾP CÔNG DÂN, GIẢI QUYẾT KHIẾU NẠI, TỐ CÁO', kieu: 'dam' },
      { chu: `(Kỳ báo cáo ${tuDen(k)}. Ghi nội dung vào cột "Nội dung"; mục 2 ghi thêm số đơn nhận được trong kỳ. Không có thì ghi "Không.")`, kieu: 'nghieng', cao: 30 }],
    tieuDe: [MAU_DC],
    hang: [{ o: [MUC_DC[0], '', ''] }, { o: [MUC_DC[1], '', ''] },
      { o: [VI_DU_NOTE, 2, 'Trong kỳ, đơn vị tiếp nhận 2 đơn phản ánh; đã chuyển bộ phận liên quan xử lý (giả).'], nghieng: true }],
    rong: [36, 10, 70],
  });
  return dongGoiXlsx([{ ten: TEN_SHEET.pl1, xml: pl1 }, { ten: TEN_SHEET.pl2, xml: pl2 }, { ten: TEN_SHEET.dc, xml: dc }]);
}
export async function taiMauPhuLuc(k = null) { taiXuong('Mau-nhap-phu-luc-thang.xlsx', await taoFileMauPhuLuc(k), MIME_XLSX); }

// ---------------- Xuất ----------------
/**
 * Dựng file xuất cho kỳ k. d = { kh, cuoc, phuLucKy } (đã đọc, đơn vị chỉ có dòng của mình nhờ RLS).
 * Người duyệt: thêm cột Đơn vị (+ Trạng thái ở PL1/PL2); tuỳ chọn donViChon lọc một đơn vị.
 */
export async function taoFileXuatPhuLuc(d, k, { laDuyet = false, donViChon = '' } = {}) {
  const nam = Number(String(k.den).slice(0, 4));
  const loc = (r) => !laDuyet || !donViChon || r.don_vi === donViChon;
  const sx = (a, b) => thuTuDonVi(a.don_vi) - thuTuDonVi(b.don_vi) || (a.thu_tu ?? 0) - (b.thu_tu ?? 0);
  const kh = (d.kh || []).filter((r) => loc(r) && r.trang_thai !== 'huy' && Number(r.nam) === nam).sort(sx);
  const cuoc = (d.cuoc || []).filter((r) => loc(r) && r.trang_thai !== 'huy' && iso10(r.ngay_bat_dau) >= k.tu && iso10(r.ngay_bat_dau) <= k.den).sort(sx);
  const TT_KH = { du_thao: 'Dự thảo', da_phe_duyet: 'Đã phê duyệt' };
  const hdv = laDuyet ? ['Đơn vị'] : [];
  const cot1 = [...COT_PL1, ...hdv, ...(laDuyet ? ['Trạng thái'] : [])];
  const cot2 = [...COT_PL2, ...hdv];
  const cot3 = [...COT_DC, ...hdv];
  const h1 = kh.map((r) => [String(r.nam), r.noi_dung, r.doi_tuong ?? '', r.thoi_gian_du_kien ?? '', r.ghi_chu ?? '', ...(laDuyet ? [r.don_vi ?? '', TT_KH[r.trang_thai] || ''] : [])]);
  const h2 = cuoc.map((r) => [r.noi_dung, r.doi_tuong ?? '', dmy(r.ngay_bat_dau), dmy(r.ngay_ket_thuc), r.thoi_gian_ke_hoach ?? '', r.ghi_chu ?? '', ...(laDuyet ? [r.don_vi ?? ''] : [])]);
  // Đề cương: người duyệt = mọi dòng kỳ (tổng hợp có Đơn vị trống); đơn vị = của mình
  const cacDV = [...new Set((d.phuLucKy || []).map((r) => r.don_vi).filter(Boolean))].sort((a, b) => thuTuDonVi(a) - thuTuDonVi(b));
  const dsDV = laDuyet ? (donViChon ? [donViChon] : [null, ...cacDV]) : [d.donViMinh ?? null];
  const h3 = [];
  for (const u of dsDV) {
    const m1 = mucKy(d.phuLucKy, k, 'tiep_cong_dan', u), m2 = mucKy(d.phuLucKy, k, 'tiep_nhan_don', u);
    if (!m1 && !m2 && laDuyet && u !== null) continue;
    h3.push([MUC_DC[0], '', m1?.noi_dung ?? '', ...(laDuyet ? [u ?? ''] : [])]);
    h3.push([MUC_DC[1], m2?.so === null || m2?.so === undefined ? '' : String(m2.so), m2?.noi_dung ?? '', ...(laDuyet ? [u ?? ''] : [])]);
  }
  return dongGoiXlsx([
    { ten: TEN_SHEET.pl1, xml: sheetPhang(cot1, h1) },
    { ten: TEN_SHEET.pl2, xml: sheetPhang(cot2, h2) },
    { ten: TEN_SHEET.dc, xml: sheetPhang(cot3, h3) },
  ]);
}
export async function xuatPhuLuc(ctx, k, { laDuyet, donViChon }) {
  const d = { kh: await ctx.api.lay('kh_kiem_tra'), cuoc: await ctx.api.lay('cuoc_kiem_tra'), phuLucKy: (await ctx.api.lay('phu_luc_ky')).filter((r) => iso10(r.ky_tu) === k.tu && iso10(r.ky_den) === k.den), donViMinh: ctx.nguoi.don_vi };
  d.phuLucKy = d.phuLucKy.map((r) => ({ ...r, ky_tu: iso10(r.ky_tu), ky_den: iso10(r.ky_den) }));
  const ten = `Phu-luc-thang-${laDuyet ? (donViChon || 'tat-ca') : ctx.nguoi.don_vi}-${k.den}.xlsx`;
  taiXuong(ten, await taoFileXuatPhuLuc(d, k, { laDuyet, donViChon }), MIME_XLSX);
}

// ---------------- Đọc file ----------------
const NHAN = {
  pl1: { nam: ['nam'], noi_dung: ['noi dung'], doi_tuong: ['doi tuong'], thoi_gian_du_kien: ['thoi gian'], ghi_chu: ['ghi chu'], don_vi: ['don vi'] },
  pl2: { noi_dung: ['noi dung'], doi_tuong: ['doi tuong'], ngay_bat_dau: ['ngay bat dau', 'tu ngay'], ngay_ket_thuc: ['ngay ket thuc', 'den ngay'], thoi_gian_ke_hoach: ['thoi gian theo ke hoach', 'thoi gian ke hoach'], ghi_chu: ['ghi chu'], don_vi: ['don vi'] },
  dc: { muc: ['muc'], so: ['so', 'so don'], noi_dung: ['noi dung'], don_vi: ['don vi'] },
};
const CHI_KHOP_CHINH_XAC = new Set(['so', 'muc', 'nam']);
/** Tìm hàng tiêu đề (trong 10 hàng đầu; bỏ qua dòng tên phụ lục/ghi chú) → { vt: Map(khoá → chỉ số cột), soTieuDe }.
 *  Tiêu đề 2 tầng (vd "Thời gian thực hiện" → "Từ ngày" / "Đến ngày"): gộp thêm hàng dưới nếu MỌI ô có chữ của hàng đó đều là nhãn cột. */
function banDo(hang, loai) {
  const mau = NHAN[loai];
  const docHang = (r, vt) => {
    let khongKhop = 0;
    (hang[r] || []).forEach((g, i) => {
      const s = bo(g);
      if (!s) return;
      let trung = false;
      for (const [khoa, ds] of Object.entries(mau)) {
        if (!ds.some((a) => s === a || (!CHI_KHOP_CHINH_XAC.has(khoa) && s.startsWith(a)))) continue;
        trung = true;
        if (!vt.has(khoa) && ![...vt.values()].includes(i)) vt.set(khoa, i);
        break;
      }
      if (!trung && s !== 'tt' && s !== 'stt') khongKhop++;
    });
    return khongKhop;
  };
  let tot = { vt: new Map(), soTieuDe: 0 };
  for (let r = 0; r < Math.min(hang.length, 10); r++) {
    const vt = new Map();
    docHang(r, vt);
    if (!vt.size) continue;
    let so = r + 1;
    if (r + 1 < hang.length && !rong(hang[r + 1] || [])) {
      const thu = new Map(vt);
      if (docHang(r + 1, thu) === 0 && thu.size > vt.size) { for (const [k2, v] of thu) vt.set(k2, v); so = r + 2; }
    }
    if (vt.size > tot.vt.size) tot = { vt, soTieuDe: so };
  }
  return tot;
}
const rong = (r) => !r.some((x) => x !== null && x !== undefined && String(x).trim() !== '');
const laViDu = (r) => r.some((x) => bo(x).includes('xoa dong nay'));

/**
 * Đọc tệp → { kh:[{so,duLieu,loiDoc}], cuoc:[...], deCuong:{tiep_cong_dan,tiep_nhan_don,so,loiDoc[]}|null, boQua, thieu:[]}.
 * donViMucTieu: đơn vị đang nhập (null = chung). Dòng có cột "Đơn vị" khác mục tiêu bị bỏ qua (đếm ở boQua) — để nhập lại file người duyệt xuất ra không lẫn đơn vị.
 */
export async function docFilePhuLuc(byte, { donViMucTieu = null } = {}) {
  const cac = await docXlsxCacSheet(byte);
  const tim = (tienTo) => cac.find((s) => bo(s.ten).startsWith(tienTo));
  const kq = { kh: [], cuoc: [], deCuong: null, boQua: 0, thieu: [] };
  const khac = (vt, r) => { const i = vt.get('don_vi'); const u = i === undefined ? null : chu(r[i]); return u !== null && u !== (donViMucTieu || null); };

  const s1 = tim('pl1');
  if (!s1) kq.thieu.push('PL1');
  else {
    const { vt, soTieuDe } = banDo(s1.hang, 'pl1');
    if (!vt.has('noi_dung')) kq.thieu.push('PL1 (không thấy cột "Nội dung kiểm tra")');
    else for (let i = soTieuDe; i < s1.hang.length; i++) {
      const r = s1.hang[i] || [];
      if (rong(r) || laViDu(r)) continue;
      if (khac(vt, r)) { kq.boQua++; continue; }
      const loiDoc = [], g = (k2) => (vt.has(k2) ? chu(r[vt.get(k2)]) : null);
      const namTho = g('nam');
      let nam = null;
      if (namTho !== null) { if (/^\d{4}$/.test(namTho)) nam = Number(namTho); else loiDoc.push(`Năm "${namTho}" không hợp lệ (ghi 4 chữ số, vd 2026)`); }
      const duLieu = { nam, noi_dung: g('noi_dung'), doi_tuong: g('doi_tuong'), thoi_gian_du_kien: g('thoi_gian_du_kien'), ghi_chu: g('ghi_chu') };
      if (!duLieu.noi_dung) loiDoc.push('Thiếu nội dung kiểm tra');
      kq.kh.push({ so: i + 1, duLieu, loiDoc });
    }
  }
  const s2 = tim('pl2');
  if (!s2) kq.thieu.push('PL2');
  else {
    const { vt, soTieuDe } = banDo(s2.hang, 'pl2');
    if (!vt.has('noi_dung')) kq.thieu.push('PL2 (không thấy cột "Nội dung")');
    else for (let i = soTieuDe; i < s2.hang.length; i++) {
      const r = s2.hang[i] || [];
      if (rong(r) || laViDu(r)) continue;
      if (khac(vt, r)) { kq.boQua++; continue; }
      const loiDoc = [], g = (k2) => (vt.has(k2) ? r[vt.get(k2)] : null);
      const bd = docNgay(g('ngay_bat_dau')), kt = docNgay(g('ngay_ket_thuc'));
      if (bd === undefined) loiDoc.push('Ngày bắt đầu không đọc được (ghi dd/mm/yyyy)');
      if (kt === undefined) loiDoc.push('Ngày kết thúc không đọc được (ghi dd/mm/yyyy)');
      if (bd === null) loiDoc.push('Thiếu ngày bắt đầu');
      const duLieu = { noi_dung: chu(g('noi_dung')), doi_tuong: chu(g('doi_tuong')), ngay_bat_dau: bd || null, ngay_ket_thuc: kt || null, thoi_gian_ke_hoach: chu(g('thoi_gian_ke_hoach')), ghi_chu: chu(g('ghi_chu')) };
      if (!duLieu.noi_dung) loiDoc.push('Thiếu nội dung cuộc kiểm tra');
      kq.cuoc.push({ so: i + 1, duLieu, loiDoc });
    }
  }
  const s3 = tim('de cuong');
  if (!s3) kq.thieu.push('Đề cương');
  else {
    const { vt, soTieuDe } = banDo(s3.hang, 'dc');
    const dc = { tiep_cong_dan: null, tiep_nhan_don: null, so: null, loiDoc: [] };
    if (!vt.has('muc') || !vt.has('noi_dung')) kq.thieu.push('Đề cương (không thấy cột "Mục" / "Nội dung")');
    else {
      for (let i = soTieuDe; i < s3.hang.length; i++) {
        const r = s3.hang[i] || [];
        if (rong(r) || laViDu(r)) continue;
        if (khac(vt, r)) { kq.boQua++; continue; }
        const muc = bo(r[vt.get('muc')]);
        const nd = chu(r[vt.get('noi_dung')]);
        const soTho = vt.has('so') ? chu(r[vt.get('so')]) : null;
        if (muc.includes('tiep cong dan') || muc.startsWith('1')) { if (nd !== null) dc.tiep_cong_dan = nd; }
        else if (muc.includes('tiep nhan') || muc.startsWith('2')) {
          if (nd !== null) dc.tiep_nhan_don = nd;
          if (soTho !== null) { if (/^\d{1,9}$/.test(soTho)) dc.so = Number(soTho); else dc.loiDoc.push(`Dòng ${i + 1}: số đơn "${soTho}" phải là số nguyên không âm`); }
        } else dc.loiDoc.push(`Dòng ${i + 1}: không nhận ra mục "${chu(r[vt.get('muc')])}" (dùng đúng 2 mục của file mẫu)`);
      }
    }
    if (dc.tiep_cong_dan !== null || dc.tiep_nhan_don !== null || dc.so !== null || dc.loiDoc.length) kq.deCuong = dc;
  }
  if (kq.kh.length > GIOI_HAN_DONG || kq.cuoc.length > GIOI_HAN_DONG) throw new Error(`Mỗi sheet tối đa ${GIOI_HAN_DONG} dòng — hãy tách tệp`);
  return kq;
}

/** Tệp đã đọc → tải trọng gửi hàm nhap_phu_luc (năm trống → năm của kỳ). */
export function duLieuNhap(doc, nam) {
  const bor = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== ''));
  return {
    kh: doc.kh.map((x) => ({ dong: String(x.so), ...bor({ ...x.duLieu, nam: x.duLieu.nam ?? nam }) })),
    cuoc: doc.cuoc.map((x) => ({ dong: String(x.so), ...bor(x.duLieu) })),
    de_cuong: doc.deCuong ? bor({ tiep_cong_dan: doc.deCuong.tiep_cong_dan, tiep_nhan_don: doc.deCuong.tiep_nhan_don, so: doc.deCuong.so }) : {},
  };
}

/** Lỗi trả về từ hàm máy chủ → { loi:[{sheet,dong,loi}] } | { ok:{kh,cuoc,de_cuong} } | { chung: 'chữ' }. */
export function phanTichLoiMayChu(e) {
  const m = String(e?.message ?? e ?? '');
  let i = m.indexOf('NHAP_LOI|');
  if (i >= 0) { try { return { loi: JSON.parse(m.slice(i + 9)) }; } catch { /* rơi xuống chung */ } }
  i = m.indexOf('NHAP_KIEM_OK|');
  if (i >= 0) { try { return { ok: JSON.parse(m.slice(i + 13)) }; } catch { /* rơi xuống chung */ } }
  return { chung: m };
}

// ---------------- Hộp nhập từ file ----------------
export function moNhapPhuLuc(ctx, { nam, thang, laDuyet, donViChon, donVi, sauNhap }) {
  let n = nam, t = thang, dv = laDuyet ? (donViChon || '') : ctx.nguoi.don_vi;
  let doc = null, ketQua = null, choPhepChot = false, dangKiem = false;
  const chonTep = h('input', { type: 'file', accept: '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'aria-label': 'Chọn tệp Excel' });
  const khung = h('div', {});
  const tomTat = h('p', { class: 'nhat' });
  const nutNhap = h('button', { class: 'chinh', type: 'button', disabled: true }, 'Nhập vào hệ');
  const kyHienTai = () => kyThang(n, t);

  const namO = h('input', { type: 'number', value: n, min: 2020, max: 2100, style: 'width:90px', 'aria-label': 'Năm', onchange: (e) => { n = Number(e.target.value) || n; kiem(); } });
  const thangO = h('select', { 'aria-label': 'Tháng', onchange: (e) => { t = Number(e.target.value); kiem(); } }, Array.from({ length: 12 }, (_, i) => h('option', { value: i + 1, selected: i + 1 === t }, `Tháng ${i + 1}`)));
  const dvO = laDuyet ? h('select', { 'aria-label': 'Nhập cho đơn vị', onchange: (e) => { dv = e.target.value; kiem(); } },
    h('option', { value: '' }, 'Chung (không gắn đơn vị / bản tổng hợp)'), (donVi || []).slice().sort((a, b) => thuTuDonVi(a.ma) - thuTuDonVi(b.ma)).map((x) => h('option', { value: x.ma, selected: x.ma === dv }, `${x.ma} — nhập hộ`))) : null;

  const loiTheo = (sheet) => { const m = new Map(); for (const l of ketQua?.loi || []) if (l.sheet === sheet) m.set(String(l.dong), [...(m.get(String(l.dong)) || []), l.loi]); return m; };
  const ve = () => {
    if (!doc) { xoa(khung); return; }
    const tong = doc.kh.length + doc.cuoc.length + (doc.deCuong ? 1 : 0);
    const loiDocN = [...doc.kh, ...doc.cuoc].filter((x) => x.loiDoc.length).length + (doc.deCuong?.loiDoc.length || 0);
    const loiMc = ketQua?.loi?.length || 0;
    tomTat.textContent = `Đọc được ${doc.kh.length} dòng kế hoạch, ${doc.cuoc.length} cuộc kiểm tra${doc.deCuong ? ', đề cương' : ''}.` + (doc.boQua ? ` Bỏ qua ${doc.boQua} dòng của đơn vị khác.` : '')
      + (() => { const k = kyHienTai(); const ng = doc.cuoc.filter((x) => x.duLieu.ngay_bat_dau && (x.duLieu.ngay_bat_dau < k.tu || x.duLieu.ngay_bat_dau > k.den)).length; return ng ? ` Lưu ý: ${ng} cuộc có ngày bắt đầu NGOÀI ${k.nhan} nên chưa vào báo cáo kỳ này (chọn đúng kỳ ở trên nếu cần).` : ''; })() + (doc.thieu.length ? ` Sheet thiếu/không đọc được: ${doc.thieu.join('; ')}.` : '')
      + (loiDocN || loiMc ? ' Có lỗi — sửa trong Excel rồi chọn lại tệp (nhập tất cả hoặc không dòng nào).' : (ketQua?.ok ? ' Hợp lệ — bấm "Nhập vào hệ".' : ''));
    const bang = (ten, cot, ds, loi, hang) => (ds.length ? h('details', { open: true }, h('summary', {}, h('strong', {}, `${ten} (${ds.length} dòng)`)),
      h('div', { class: 'cuon' }, h('table', { class: 'bang-nhap giu' }, h('thead', {}, h('tr', {}, ['Dòng', ...cot, 'Kiểm tra'].map((x) => h('th', {}, x)))),
        h('tbody', {}, ds.map((x) => { const ls = [...x.loiDoc, ...(loi.get(String(x.so)) || [])]; return h('tr', { class: ls.length ? 'loi' : null }, h('td', { class: 'so' }, x.so), ...hang(x).map((c) => h('td', {}, c ?? '')),
          h('td', { class: 'dai' }, ls.length ? h('ul', { class: 'ds-loi' }, ls.map((l) => h('li', {}, l))) : h('span', { class: 'nhan tot' }, ketQua?.ok ? 'Hợp lệ' : '…'))); }))))) : null);
    const loiDC = [...(doc.deCuong?.loiDoc || []), ...(ketQua?.loi || []).filter((l) => l.sheet === 'De cuong').map((l) => l.loi)];
    xoa(khung).append(
      bang('Phụ lục 1 — Kế hoạch kiểm tra', ['Năm', 'Nội dung kiểm tra', 'Đối tượng', 'Thời gian dự kiến'], doc.kh, loiTheo('PL1'), (x) => [x.duLieu.nam ?? n, x.duLieu.noi_dung, x.duLieu.doi_tuong, x.duLieu.thoi_gian_du_kien]),
      bang('Phụ lục 2 — Cuộc kiểm tra đã thực hiện', ['Nội dung', 'Đối tượng', 'Bắt đầu', 'Kết thúc', 'Theo kế hoạch'], doc.cuoc, loiTheo('PL2'), (x) => [x.duLieu.noi_dung, x.duLieu.doi_tuong, dmy(x.duLieu.ngay_bat_dau), dmy(x.duLieu.ngay_ket_thuc), x.duLieu.thoi_gian_ke_hoach]),
      doc.deCuong ? h('details', { open: true }, h('summary', {}, h('strong', {}, `Đề cương tiếp công dân — ${kyHienTai().nhan}`)),
        h('p', {}, `1. Công tác tiếp công dân: ${doc.deCuong.tiep_cong_dan ?? '(giữ nguyên)'}`), h('p', {}, `2. Số đơn: ${doc.deCuong.so ?? '(giữ nguyên)'} — ${doc.deCuong.tiep_nhan_don ?? '(giữ nguyên)'}`),
        loiDC.length ? h('ul', { class: 'ds-loi' }, loiDC.map((l) => h('li', {}, l))) : null) : null,
      laDuyet && (ketQua?.loi || []).some((l) => /đã khoá/.test(l.loi)) ? h('label', { class: 'o' }, h('input', { type: 'checkbox', checked: choPhepChot, onchange: (e) => { choPhepChot = e.target.checked; kiem(); } }), ' Kỳ đã khoá: xác nhận SỬA KỲ ĐÃ CHỐT (số đã báo cáo sẽ đổi, ghi vào nhật ký)') : null,
      ketQua?.chung ? h('div', { class: 'hop loi' }, ketQua.chung) : null);
    nutNhap.disabled = !(ketQua?.ok && !loiDocN && tong > 0);
    nutNhap.textContent = ketQua?.ok ? `Nhập ${ketQua.ok.kh + ketQua.ok.cuoc + ketQua.ok.de_cuong} mục vào hệ` : 'Nhập vào hệ';
  };

  const goi = (chiKiem) => ctx.api.rpc('nhap_phu_luc', { p_ky_tu: kyHienTai().tu, p_ky_den: kyHienTai().den, p_du_lieu: duLieuNhap(doc, n), p_don_vi: laDuyet ? (dv || null) : null, p_chi_kiem: chiKiem, p_cho_ky_chot: choPhepChot });
  const kiem = async () => {
    if (!doc || dangKiem) return;
    dangKiem = true; ketQua = null;
    const coLoiDoc = [...doc.kh, ...doc.cuoc].some((x) => x.loiDoc.length) || doc.deCuong?.loiDoc.length;
    try {
      if (coLoiDoc) { ketQua = { loi: [] }; }   // lỗi đọc đã hiển thị; không gọi máy chủ
      else if (!doc.kh.length && !doc.cuoc.length && !doc.deCuong) throw new Error('Không có dòng dữ liệu nào (dưới dòng tiêu đề / ngoài dòng ví dụ)');
      else { try { await goi(true); ketQua = { chung: 'Máy chủ không trả kết quả kiểm' }; } catch (e) { ketQua = phanTichLoiMayChu(e); } }
    } catch (e) { ketQua = { chung: e.message || String(e) }; }
    dangKiem = false; ve();
  };

  chonTep.addEventListener('change', async () => {
    const tep = chonTep.files?.[0];
    if (!tep) return;
    xoa(khung).append(h('p', { class: 'dang-tai' }, 'Đang đọc tệp…'));
    try {
      if (tep.size > 10 * 1024 * 1024) throw new Error('Tệp lớn quá 10 MB');
      doc = await docFilePhuLuc(new Uint8Array(await tep.arrayBuffer()), { donViMucTieu: laDuyet ? (dv || null) : ctx.nguoi.don_vi });
      choPhepChot = false;
      await kiem();
    } catch (e) { doc = null; ketQua = null; nutNhap.disabled = true; xoa(khung).append(h('div', { class: 'hop loi' }, e.message || String(e))); tomTat.textContent = ''; }
  });

  nutNhap.addEventListener('click', async () => {
    if (!doc || !ketQua?.ok) return;
    nutNhap.disabled = true;
    const so = ketQua.ok.kh + ketQua.ok.cuoc + ketQua.ok.de_cuong;
    if (!(await ctx.xacNhan('Nhập phụ lục từ file', `Nhập ${ketQua.ok.kh} dòng kế hoạch, ${ketQua.ok.cuoc} cuộc kiểm tra${ketQua.ok.de_cuong ? ', đề cương' : ''} (${kyHienTai().nhan}) ${laDuyet ? (dv ? `cho ${dv}` : 'ở mức chung') : `cho đơn vị ${ctx.nguoi.don_vi}`}? Các dòng được THÊM mới (không ghi đè dòng đang có).`, `Nhập ${so} mục`))) { ve(); return; }
    try {
      const kq = await goi(false);
      ht.dong();
      ctx.thongBao(`Đã nhập ${kq?.kh ?? ketQua.ok.kh} dòng kế hoạch, ${kq?.cuoc ?? ketQua.ok.cuoc} cuộc kiểm tra${ketQua.ok.de_cuong ? ', đề cương' : ''}.`);
      if (sauNhap) sauNhap();
    } catch (e) { ketQua = phanTichLoiMayChu(e); if (ketQua.ok) ketQua = { chung: 'Không nhập được' }; ve(); }
  });

  const ht = ctx.hopThoai({
    tieuDe: 'Nhập phụ lục tháng từ file Excel', lop: 'rong',
    than: [
      h('p', {}, 'Dùng file mẫu (nút "Tải file mẫu"): 3 sheet trình bày như Phụ lục 1, Phụ lục 2, Đề cương của báo cáo Word — điền vào bảng, xoá dòng ví dụ. Tệp chỉ được đọc trên máy này; hệ kiểm từng dòng như khi nhập tay. ', h('strong', {}, 'Nhập tất cả hoặc không dòng nào.')),
      h('div', { class: 'hang' }, h('label', { class: 'o' }, 'Năm', namO), h('label', { class: 'o' }, 'Kỳ báo cáo (cho đề cương, Phụ lục 2)', thangO), dvO ? h('label', { class: 'o' }, 'Nhập cho', dvO) : null),
      h('div', { class: 'hang' }, chonTep, h('button', { type: 'button', onclick: () => taiMauPhuLuc(kyHienTai()) }, 'Tải file mẫu')),
      tomTat, khung],
    nut: [h('button', { type: 'button', onclick: () => ht.dong() }, 'Đóng'), nutNhap],
  });
}
