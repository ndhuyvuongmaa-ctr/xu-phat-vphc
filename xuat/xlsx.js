// XP-S4 — Xuất Excel toàn sổ (tạo thẳng tệp .xlsx tối giản bằng JSZip, không thư viện bảng tính nặng).
// Sheet 1 "So theo doi": mỗi vụ một dòng, giữ thứ tự cột của sổ mẫu (DATA1.xlsx) rồi thêm các cột của hệ.
// Sheet 2 "Lan nop": mỗi lần nộp tiền một dòng. Ngày ghi dạng dd/mm/yyyy; tiền ghi dạng SỐ để người dùng cộng được.
import { esc, taiJSZip } from './goi.js';
import { LOAI_DOI_TUONG, KET_QUA_VU, THI_HANH, LOAI_LAN_NOP } from '../truong.js';
import { ngayVN } from '../bao-cao/ky.js';

const nhanTu = (ds) => Object.fromEntries(ds);
const N_LOAI = nhanTu(LOAI_DOI_TUONG), N_KQ = nhanTu(KET_QUA_VU), N_TH = nhanTu(THI_HANH), N_LN = nhanTu(LOAI_LAN_NOP);
const GIOI_HAN_O = 32000;
const DAU_CAU = (v) => (v === null || v === undefined ? '' : v);

/** [tiêu đề, hàm lấy giá trị (v = vụ, i = số thứ tự)]. Số → ô số; còn lại → chữ. */
export const COT_SO = [
  ['TT', (v, i) => i + 1],
  ['Mã vụ', (v) => v.ma_vu],
  ['Đơn vị', (v) => v.don_vi],
  ['Số biên bản', (v) => v.so_bb],
  ['Ngày biên bản', (v) => ngayVN(v.ngay_bb)],
  ['Người lập biên bản (họ tên, chức vụ)', (v) => v.nguoi_lap_bb],
  ['Tên tổ chức, cá nhân vi phạm', (v) => v.ten_vi_pham],
  ['Quốc tịch', (v) => v.quoc_tich],
  ['Hành vi vi phạm', (v) => v.hanh_vi],
  ['Số quyết định xử phạt', (v) => v.so_qd],
  ['Ngày quyết định', (v) => ngayVN(v.ngay_qd)],
  ['Người ra quyết định (họ tên, chức vụ)', (v) => v.nguoi_ra_qd],
  ['Văn bản QPPL áp dụng', (v) => v.can_cu],
  ['Hình thức xử phạt', (v) => v.hinh_thuc],
  ['Số tiền phạt (đồng)', (v) => Number(v.so_tien) || 0],
  ['Phạt bổ sung (tước quyền sử dụng GP, CCHN…)', (v) => v.phat_bo_sung],
  ['Biện pháp khắc phục hậu quả', (v) => v.khac_phuc],
  ['Loại đối tượng', (v) => (v.loai_doi_tuong === 'khac' && v.loai_doi_tuong_khac ? `Khác: ${v.loai_doi_tuong_khac}` : N_LOAI[v.loai_doi_tuong] || '')],
  ['Kết quả vụ', (v) => (v.ket_qua_vu === 'khac' && v.ket_qua_khac ? `Khác: ${v.ket_qua_khac}` : N_KQ[v.ket_qua_vu] || '')],
  ['Tình trạng thi hành', (v) => N_TH[v.thi_hanh] || ''],
  ['Ngày thi hành xong', (v) => ngayVN(v.ngay_thi_hanh)],
  ['Hoãn/miễn/giảm (ngày)', (v) => (v.hoan_mien_giam ? `Có${v.ngay_hoan_mien_giam ? ' — ' + ngayVN(v.ngay_hoan_mien_giam) : ''}` : '')],
  ['Cưỡng chế (ngày)', (v) => (v.cuong_che ? `Có${v.ngay_cuong_che ? ' — ' + ngayVN(v.ngay_cuong_che) : ''}` : '')],
  ['Khiếu nại, khởi kiện (ngày)', (v) => (v.khieu_nai ? `Có${v.ngay_khieu_nai ? ' — ' + ngayVN(v.ngay_khieu_nai) : ''}` : '')],
  ['Ngày giao quyết định', (v) => ngayVN(v.ngay_giao_qd)],
  ['Đã nộp — tiền phạt (đồng)', (v) => (v.lan_nop || []).filter((l) => l.loai === 'tien_phat').reduce((t, l) => t + Number(l.so_tien), 0)],
  ['Trạng thái vụ', (v) => (v.trang_thai === 'da_huy' ? 'Đã huỷ' : 'Hiệu lực')],
  ['Ghi chú', (v) => v.ghi_chu],
];
const COT_NOP = [
  ['Mã vụ', (l) => l.ma_vu], ['Đơn vị', (l) => l.don_vi], ['Loại khoản', (l) => N_LN[l.loai] || l.loai],
  ['Số tiền (đồng)', (l) => Number(l.so_tien) || 0], ['Ngày nộp', (l) => ngayVN(l.ngay_nop)], ['Số biên lai', (l) => l.so_bien_lai],
];

const chuCot = (n) => { let s = ''; for (let i = n + 1; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };
const o = (c, r, gt, kieu) => {
  const ref = `${chuCot(c)}${r}`;
  if (typeof gt === 'number') return `<c r="${ref}"${kieu ? ` s="${kieu}"` : ''}><v>${gt}</v></c>`;
  const chu = String(DAU_CAU(gt));
  const gon = chu.length > GIOI_HAN_O ? `${chu.slice(0, GIOI_HAN_O - 1)}…` : chu;   // Excel không nhận ô dài hơn 32.767 ký tự
  return `<c r="${ref}" t="inlineStr"${kieu ? ` s="${kieu}"` : ''}><is><t xml:space="preserve">${esc(gon)}</t></is></c>`;
};
function sheetXml(tieuDe, hang) {
  const dong = [`<row r="1">${tieuDe.map((t, c) => o(c, 1, t, 1)).join('')}</row>`];
  hang.forEach((h, i) => dong.push(`<row r="${i + 2}">${h.map((g, c) => o(c, i + 2, g, 0)).join('')}</row>`));
  const rong = tieuDe.map((_, c) => `<col min="${c + 1}" max="${c + 1}" width="${c === 8 || c === 12 ? 40 : 18}" customWidth="1"/>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${rong}</cols><sheetData>${dong.join('')}</sheetData></worksheet>`;
}

/** @param {object[]} dsVu vụ (mỗi vụ có thể kèm lan_nop) @param {object[]} dsLanNop bảng lan_nop @returns {Promise<Uint8Array>} */
export async function taoExcelToanSo(dsVu, dsLanNop = []) {
  const JSZip = await taiJSZip();
  const maTheoId = Object.fromEntries(dsVu.map((v) => [v.id, v.ma_vu]));
  const vuLN = dsVu.map((v) => ({ ...v, lan_nop: v.lan_nop || dsLanNop.filter((l) => l.vu_id === v.id) }));
  const sapXep = [...vuLN].sort((a, b) => String(a.ngay_bb).localeCompare(String(b.ngay_bb)) || String(a.ma_vu).localeCompare(String(b.ma_vu)));
  const s1 = sheetXml(COT_SO.map((c) => c[0]), sapXep.map((v, i) => COT_SO.map((c) => c[1](v, i))));
  const nop = dsLanNop.map((l) => ({ ...l, ma_vu: maTheoId[l.vu_id] || '' })).sort((a, b) => String(a.ngay_nop).localeCompare(String(b.ngay_nop)));
  const s2 = sheetXml(COT_NOP.map((c) => c[0]), nop.map((l) => COT_NOP.map((c) => c[1](l))));

  const z = new JSZip();
  z.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`);
  z.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  z.file('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="So theo doi" sheetId="1" r:id="rId1"/><sheet name="Lan nop" sheetId="2" r:id="rId2"/></sheets></workbook>`);
  z.file('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
  z.file('xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
  z.file('xl/worksheets/sheet1.xml', s1);
  z.file('xl/worksheets/sheet2.xml', s2);
  return z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}
