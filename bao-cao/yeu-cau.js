// XP-R3 — "Báo cáo theo yêu cầu": bảng tự dựng (chọn kỳ + cơ sở ngày, chọn/xếp cột, lọc từng cột, gom nhóm, sắp xếp).
// Module THUẦN (không DOM, không mạng) — chạy được ở trình duyệt và Node (dev/kiem-r3.mjs). Dữ liệu vào là danh sách vụ
// đã gắn lần nộp (gopLanNop); quyền thấy vụ nào do RLS của máy chủ quyết định, module này không lọc theo đơn vị.
import { tenLinhVuc } from '../linh-vuc.js';
import { ngayISO, ngayVN, trongKy, kyThang } from './ky.js';
import { LOAI_DOI_TUONG, KET_QUA_VU, THI_HANH, LOAI_LAN_NOP } from '../truong.js';
import { DON_VI_RA_QD } from '../don-vi-ra-qd.js';

const N_LOAI = Object.fromEntries(LOAI_DOI_TUONG), N_KQ = Object.fromEntries(KET_QUA_VU), N_TH = Object.fromEntries(THI_HANH);
const tienVN = (n) => Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const tongNop = (v, loc = () => true) => (v.lan_nop || []).filter(loc).reduce((t, l) => t + (Number(l.so_tien) || 0), 0);
const coKhong = (b) => (b ? 'Có' : 'Không');
const soNgay = (so, ngay) => [so, ngay ? `ngày ${ngayVN(ngay)}` : ''].filter(Boolean).join(' ');

export const TRANG_THAI = [['hieu_luc', 'Hiệu lực'], ['da_huy', 'Đã huỷ'], ['ban_cu', 'Đã huỷ (bản cũ)']];
const trangThaiCua = (v) => (v.trang_thai === 'da_huy' ? (v.ban_goc_id ? 'ban_cu' : 'da_huy') : 'hieu_luc');
const CO_KHONG = [['co', 'Có'], ['khong', 'Không']];

/**
 * Danh mục cột. kieu: 'chu' | 'tien' | 'ngay' | 'so' | 'danh_muc'.
 * gt(v, ctx) = giá trị thô để lọc/sắp xếp (tiền/số = Number, ngày = 'YYYY-MM-DD', danh mục = mã); hien(v, ctx) = chữ hiển thị.
 * ctx = { ky } để các cột "trong kỳ" tính được.
 */
export const COT_YC = [
  { ma: 'ma_vu', nhan: 'Mã vụ', kieu: 'chu', gt: (v) => v.ma_vu },
  { ma: 'don_vi', nhan: 'Đơn vị', kieu: 'danh_muc', gt: (v) => v.don_vi },
  { ma: 'so_ngay_bb', nhan: 'Số; ngày biên bản', kieu: 'chu', gt: (v) => soNgay(v.so_bb, v.ngay_bb) },
  { ma: 'so_bb', nhan: 'Số biên bản', kieu: 'chu', gt: (v) => v.so_bb },
  { ma: 'ngay_bb', nhan: 'Ngày biên bản', kieu: 'ngay', gt: (v) => ngayISO(v.ngay_bb) },
  { ma: 'nguoi_lap_bb', nhan: 'Người lập biên bản', kieu: 'chu', gt: (v) => v.nguoi_lap_bb },
  { ma: 'ten_vi_pham', nhan: 'Tên tổ chức, cá nhân vi phạm', kieu: 'chu', gt: (v) => v.ten_vi_pham },
  { ma: 'quoc_tich', nhan: 'Quốc tịch', kieu: 'chu', gt: (v) => v.quoc_tich },
  { ma: 'hanh_vi', nhan: 'Hành vi vi phạm', kieu: 'chu', dai: true, gt: (v) => v.hanh_vi },
  { ma: 'linh_vuc', nhan: 'Lĩnh vực', kieu: 'chu', gt: (v) => tenLinhVuc(v.linh_vuc) },
  { ma: 'loai_doi_tuong', nhan: 'Loại đối tượng', kieu: 'danh_muc', ds: LOAI_DOI_TUONG, gt: (v) => v.loai_doi_tuong, hien: (v) => (v.loai_doi_tuong === 'khac' && v.loai_doi_tuong_khac ? `Khác: ${v.loai_doi_tuong_khac}` : N_LOAI[v.loai_doi_tuong] || '') },
  { ma: 'so_ngay_qd', nhan: 'Số; ngày quyết định', kieu: 'chu', gt: (v) => soNgay(v.so_qd, v.ngay_qd) },
  { ma: 'so_qd', nhan: 'Số quyết định', kieu: 'chu', gt: (v) => v.so_qd },
  { ma: 'ngay_qd', nhan: 'Ngày quyết định', kieu: 'ngay', gt: (v) => ngayISO(v.ngay_qd) },
  { ma: 'nguoi_ra_qd', nhan: 'Người ra quyết định', kieu: 'chu', gt: (v) => v.nguoi_ra_qd },
  { ma: 'don_vi_ra_qd', nhan: 'Đơn vị ban hành quyết định', kieu: 'danh_muc', ds: DON_VI_RA_QD, gt: (v) => v.don_vi_ra_qd || '', hien: (v) => v.don_vi_ra_qd || '' },
  { ma: 'can_cu', nhan: 'Văn bản QPPL áp dụng', kieu: 'chu', dai: true, gt: (v) => v.can_cu },
  { ma: 'hinh_thuc', nhan: 'Hình thức xử phạt chính', kieu: 'chu', gt: (v) => v.hinh_thuc },
  { ma: 'so_tien', nhan: 'Số tiền phạt', kieu: 'tien', gt: (v) => Number(v.so_tien) || 0 },
  { ma: 'phat_bo_sung', nhan: 'Phạt bổ sung', kieu: 'chu', gt: (v) => v.phat_bo_sung },
  { ma: 'khac_phuc', nhan: 'Biện pháp khắc phục', kieu: 'chu', gt: (v) => v.khac_phuc },
  { ma: 'ket_qua_vu', nhan: 'Kết quả vụ', kieu: 'danh_muc', ds: KET_QUA_VU, gt: (v) => v.ket_qua_vu, hien: (v) => (v.ket_qua_vu === 'khac' && v.ket_qua_khac ? `Khác: ${v.ket_qua_khac}` : N_KQ[v.ket_qua_vu] || '') },
  { ma: 'ngay_giao_qd', nhan: 'Ngày giao quyết định', kieu: 'ngay', gt: (v) => ngayISO(v.ngay_giao_qd) },
  { ma: 'thi_hanh', nhan: 'Tình trạng thi hành', kieu: 'danh_muc', ds: THI_HANH, gt: (v) => v.thi_hanh || 'chua_xong', hien: (v) => N_TH[v.thi_hanh || 'chua_xong'] || '' },
  { ma: 'ngay_thi_hanh', nhan: 'Ngày thi hành xong', kieu: 'ngay', gt: (v) => ngayISO(v.ngay_thi_hanh) },
  { ma: 'hoan_mien_giam', nhan: 'Hoãn/miễn/giảm', kieu: 'danh_muc', ds: CO_KHONG, gt: (v) => (v.hoan_mien_giam ? 'co' : 'khong'), hien: (v) => coKhong(v.hoan_mien_giam) },
  { ma: 'cuong_che', nhan: 'Cưỡng chế', kieu: 'danh_muc', ds: CO_KHONG, gt: (v) => (v.cuong_che ? 'co' : 'khong'), hien: (v) => coKhong(v.cuong_che) },
  { ma: 'khieu_nai', nhan: 'Khiếu nại, khởi kiện', kieu: 'danh_muc', ds: CO_KHONG, gt: (v) => (v.khieu_nai ? 'co' : 'khong'), hien: (v) => coKhong(v.khieu_nai) },
  { ma: 'ghi_chu', nhan: 'Ghi chú', kieu: 'chu', gt: (v) => v.ghi_chu },
  { ma: 'trang_thai', nhan: 'Trạng thái', kieu: 'danh_muc', ds: TRANG_THAI, gt: trangThaiCua, hien: (v) => Object.fromEntries(TRANG_THAI)[trangThaiCua(v)] },
  // ----- Cột tính -----
  { ma: 'tong_da_nop', nhan: 'Tổng đã nộp (mọi khoản)', kieu: 'tien', tinh: true, gt: (v) => tongNop(v) },
  { ma: 'da_nop_phat', nhan: 'Đã nộp tiền phạt', kieu: 'tien', tinh: true, gt: (v) => tongNop(v, (l) => l.loai === 'tien_phat') },
  { ma: 'con_phai_nop', nhan: 'Tiền phạt còn phải nộp', kieu: 'tien', tinh: true, gt: (v) => Math.max(0, (Number(v.so_tien) || 0) - tongNop(v, (l) => l.loai === 'tien_phat')) },
  { ma: 'nop_trong_ky', nhan: 'Đã nộp trong kỳ', kieu: 'tien', tinh: true, gt: (v, c) => (c?.ky ? tongNop(v, (l) => trongKy(l.ngay_nop, c.ky)) : tongNop(v)) },
  { ma: 'so_lan_nop', nhan: 'Số lần nộp', kieu: 'so', tinh: true, gt: (v) => (v.lan_nop || []).length },
  { ma: 'ngay_nop_cuoi', nhan: 'Ngày nộp gần nhất', kieu: 'ngay', tinh: true, gt: (v) => (v.lan_nop || []).map((l) => ngayISO(l.ngay_nop)).filter(Boolean).sort().pop() || null },
  { ma: 'cac_lan_nop', nhan: 'Các lần nộp', kieu: 'chu', tinh: true, dai: true, gt: (v) => (v.lan_nop || []).map((l) => `${Object.fromEntries(LOAI_LAN_NOP)[l.loai] || l.loai} ${tienVN(l.so_tien)} đ — ${ngayVN(l.ngay_nop)}`).join('; ') },
];
export const COT_THEO_MA = Object.fromEntries(COT_YC.map((c) => [c.ma, c]));
export const COT_MAC_DINH = ['ma_vu', 'don_vi', 'so_ngay_bb', 'ten_vi_pham', 'hanh_vi', 'so_ngay_qd', 'so_tien', 'da_nop_phat', 'thi_hanh'];

/** Chữ hiển thị của một ô. */
export function hienO(c, v, ctx) {
  if (c.hien) return c.hien(v, ctx) ?? '';
  const g = c.gt(v, ctx);
  if (g === null || g === undefined || g === '') return '';
  if (c.kieu === 'tien') return tienVN(g);
  if (c.kieu === 'ngay') return ngayVN(g);
  return String(g);
}

// ---------------- Kỳ + cơ sở ngày ----------------
export const THEO = [['ngay_qd', 'Ngày quyết định'], ['ngay_bb', 'Ngày lập biên bản'], ['ngay_nop', 'Ngày nộp tiền'], ['tat_ca', 'Không lọc theo kỳ']];
/** Vụ có thuộc kỳ theo cơ sở ngày đã chọn không. Theo ngày nộp: có ít nhất 1 lần nộp trong kỳ. */
export function thuocKy(v, ky, theo) {
  if (!ky || theo === 'tat_ca') return true;
  if (theo === 'ngay_nop') return (v.lan_nop || []).some((l) => trongKy(l.ngay_nop, ky));
  return trongKy(v[theo === 'ngay_bb' ? 'ngay_bb' : 'ngay_qd'], ky);
}

// ---------------- Bộ lọc ----------------
/** So sánh chữ không phân biệt hoa thường và dấu tiếng Việt. */
export const chuanChu = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();
export const TOAN_TU = {
  chu: [['chua', 'chứa'], ['khong_chua', 'không chứa'], ['bang', 'bằng'], ['trong', 'trống'], ['khong_trong', 'không trống']],
  tien: [['eq', '='], ['ne', '≠'], ['gt', '>'], ['lt', '<'], ['khoang', 'trong khoảng']],
  so: [['eq', '='], ['ne', '≠'], ['gt', '>'], ['lt', '<'], ['khoang', 'trong khoảng']],
  ngay: [['khoang', 'trong khoảng'], ['truoc', 'trước ngày'], ['sau', 'sau ngày'], ['trong', 'trống'], ['khong_trong', 'không trống']],
  danh_muc: [['trong_ds', 'là một trong']],
};
const rong = (x) => x === null || x === undefined || String(x).trim() === '';

/** Một điều kiện lọc { cot, tt (toán tử), gt, gt2 } có đúng với vụ v không. Điều kiện thiếu giá trị thì bỏ qua (đúng). */
export function khopDieuKien(dk, v, ctx) {
  const c = COT_THEO_MA[dk.cot];
  if (!c) return true;
  const x = c.gt(v, ctx);
  switch (c.kieu) {
    case 'chu': {
      if (dk.tt === 'trong') return rong(x);
      if (dk.tt === 'khong_trong') return !rong(x);
      if (rong(dk.gt)) return true;
      const a = chuanChu(x), b = chuanChu(dk.gt);
      if (dk.tt === 'bang') return a === b;
      if (dk.tt === 'khong_chua') return !a.includes(b);
      return a.includes(b);
    }
    case 'tien': case 'so': {
      const n = Number(x) || 0;
      const a = dk.gt === '' || dk.gt === null || dk.gt === undefined ? null : Number(dk.gt);
      const b = dk.gt2 === '' || dk.gt2 === null || dk.gt2 === undefined ? null : Number(dk.gt2);
      if (dk.tt === 'khoang') return (a === null || n >= a) && (b === null || n <= b);
      if (a === null || Number.isNaN(a)) return true;
      if (dk.tt === 'ne') return n !== a;
      if (dk.tt === 'gt') return n > a;
      if (dk.tt === 'lt') return n < a;
      return n === a;
    }
    case 'ngay': {
      if (dk.tt === 'trong') return rong(x);
      if (dk.tt === 'khong_trong') return !rong(x);
      if (dk.tt === 'truoc') return rong(dk.gt) ? true : !rong(x) && x < dk.gt;
      if (dk.tt === 'sau') return rong(dk.gt) ? true : !rong(x) && x > dk.gt;
      if (rong(dk.gt) && rong(dk.gt2)) return true;
      return !rong(x) && (rong(dk.gt) || x >= dk.gt) && (rong(dk.gt2) || x <= dk.gt2);
    }
    case 'danh_muc': {
      const ds = Array.isArray(dk.gt) ? dk.gt : [];
      return ds.length === 0 ? true : ds.includes(x);
    }
    default: return true;
  }
}

/** Mô tả ngắn của điều kiện (cho chip "bộ lọc đang bật"). */
export function moTaDieuKien(dk) {
  const c = COT_THEO_MA[dk.cot];
  if (!c) return '';
  const tt = (TOAN_TU[c.kieu] || []).find(([m]) => m === dk.tt)?.[1] || dk.tt;
  const fmt = (g) => (c.kieu === 'ngay' ? ngayVN(g) : c.kieu === 'tien' ? `${tienVN(g)} đ` : String(g));
  if (c.kieu === 'danh_muc') {
    const nhanDs = Object.fromEntries(c.ds || []);
    return `${c.nhan}: ${(dk.gt || []).map((g) => nhanDs[g] || g).join(', ')}`;
  }
  if (['trong', 'khong_trong'].includes(dk.tt)) return `${c.nhan} ${tt}`;
  if (dk.tt === 'khoang') return `${c.nhan}: ${rong(dk.gt) ? '…' : fmt(dk.gt)} – ${rong(dk.gt2) ? '…' : fmt(dk.gt2)}`;
  return `${c.nhan} ${tt} "${fmt(dk.gt)}"`;
}

// ---------------- Gom nhóm + sắp xếp ----------------
export const NHOM_THEO = [['', 'Không gom nhóm'], ['don_vi', 'Theo đơn vị'], ['thang', 'Theo tháng (kỳ 10 → 9)'], ['hanh_vi', 'Theo hành vi'], ['ket_qua_vu', 'Theo kết quả vụ']];
/** Tháng báo cáo chứa ngày d (mốc ngày đầu kỳ, mặc định 10: 10/9–09/10 = tháng 10). */
export function thangCua(d, ngayDauKy = 10) {
  const s = ngayISO(d);
  if (!s) return null;
  let n = Number(s.slice(0, 4)), t = Number(s.slice(5, 7));
  if (ngayDauKy > 1 && Number(s.slice(8, 10)) >= ngayDauKy) { t += 1; if (t > 12) { t = 1; n += 1; } }
  return { khoa: `${n}-${String(t).padStart(2, '0')}`, nhan: `Tháng ${t}/${n}` };
}
function khoaNhom(v, theo, ctx) {
  if (theo === 'don_vi') return { khoa: v.don_vi || '', nhan: v.don_vi || '(không rõ)' };
  if (theo === 'ket_qua_vu') { const c = COT_THEO_MA.ket_qua_vu; return { khoa: v.ket_qua_vu || '', nhan: hienO(c, v) || '(trống)' }; }
  if (theo === 'hanh_vi') { const k = chuanChu(v.hanh_vi); return { khoa: k, nhan: String(v.hanh_vi || '').trim() || '(trống)' }; }
  if (theo === 'thang') {
    const co = ctx.theo === 'ngay_bb' ? v.ngay_bb : ctx.theo === 'ngay_nop' ? COT_THEO_MA.ngay_nop_cuoi.gt(v) : (v.ngay_qd || v.ngay_bb);
    return thangCua(co, ctx.ngayDauKy || 10) || { khoa: '~', nhan: '(chưa có ngày)' };
  }
  return { khoa: '', nhan: '' };
}

/** So sánh 2 giá trị; ô trống luôn xuống cuối (cả khi xếp giảm dần). */
function soSanh(a, b, giam = false) {
  const ra = a === null || a === undefined || a === '', rb = b === null || b === undefined || b === '';
  if (ra || rb) return ra && rb ? 0 : ra ? 1 : -1;
  const kq = typeof a === 'number' && typeof b === 'number' ? a - b : chuanChu(a).localeCompare(chuanChu(b), 'vi', { numeric: true });
  return giam ? -kq : kq;
}

/**
 * Chạy báo cáo. cauHinh = { ky?, theo, loc: [dk], nhom, sap: { cot, giam }, ngayDauKy }.
 * Trả { dong: [vụ], nhom: [{ khoa, nhan, dong, dem, tong_tien, tong_nop }], tong: { dem, tong_tien, tong_nop }, so_khop }.
 */
export function chayBaoCao(dsVu, cauHinh = {}) {
  const ctx = { ky: cauHinh.ky || null, theo: cauHinh.theo || 'ngay_qd', ngayDauKy: cauHinh.ngayDauKy || 10 };
  const loc = cauHinh.loc || [];
  let ds = (dsVu || []).filter((v) => thuocKy(v, ctx.ky, ctx.theo) && loc.every((dk) => khopDieuKien(dk, v, ctx)));
  const sap = cauHinh.sap;
  if (sap?.cot && COT_THEO_MA[sap.cot]) {
    const c = COT_THEO_MA[sap.cot];
    ds = ds.map((v, i) => [v, c.gt(v, ctx), i]).sort(([, a, i], [, b, j]) => soSanh(a, b, sap.giam) || i - j).map(([v]) => v);
  }
  const tinhTong = (dong) => ({ dem: dong.length, tong_tien: dong.reduce((t, v) => t + (Number(v.so_tien) || 0), 0), tong_nop: dong.reduce((t, v) => t + tongNop(v), 0) });
  let nhom = [];
  if (cauHinh.nhom) {
    const m = new Map();
    for (const v of ds) {
      const k = khoaNhom(v, cauHinh.nhom, ctx);
      if (!m.has(k.khoa)) m.set(k.khoa, { khoa: k.khoa, nhan: k.nhan, dong: [] });
      m.get(k.khoa).dong.push(v);
    }
    nhom = [...m.values()].sort((a, b) => soSanh(a.khoa, b.khoa)).map((g) => ({ ...g, ...tinhTong(g.dong) }));
  }
  return { dong: ds, nhom, tong: tinhTong(ds), so_khop: ds.length, ctx };
}

// ---------------- Mẫu báo cáo (lưu/đọc JSON) ----------------
export const KHOA_MAU = 'xp_bc_yc_mau';
/** Kiểm + làm sạch một mẫu (từ localStorage hoặc tệp JSON người dùng nhập) — chỉ giữ khoá biết trước, cột/toán tử hợp lệ. */
export function lamSachMau(m) {
  if (!m || typeof m !== 'object') throw new Error('Mẫu không hợp lệ');
  const ten = String(m.ten ?? '').trim().slice(0, 120);
  if (!ten) throw new Error('Mẫu thiếu tên');
  const cot = (Array.isArray(m.cot) ? m.cot : []).filter((x) => typeof x === 'string' && COT_THEO_MA[x]);
  const loc = (Array.isArray(m.loc) ? m.loc : []).filter((d) => d && COT_THEO_MA[d.cot] && (TOAN_TU[COT_THEO_MA[d.cot].kieu] || []).some(([t]) => t === d.tt))
    .map((d) => ({ cot: d.cot, tt: d.tt, gt: Array.isArray(d.gt) ? d.gt.map(String).slice(0, 50) : d.gt == null ? '' : String(d.gt).slice(0, 500), gt2: d.gt2 == null ? '' : String(d.gt2).slice(0, 500) }));
  const nhom = NHOM_THEO.some(([k]) => k === m.nhom) ? m.nhom : '';
  const theo = THEO.some(([k]) => k === m.theo) ? m.theo : 'ngay_qd';
  const sap = m.sap && COT_THEO_MA[m.sap.cot] ? { cot: m.sap.cot, giam: !!m.sap.giam } : null;
  return { ten, cot: cot.length ? cot : [...COT_MAC_DINH], loc, nhom, theo, sap };
}
