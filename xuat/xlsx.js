// XP-S4 / XP-R2-6 — Xuất Excel "Sổ theo dõi" (tạo thẳng tệp .xlsx tối giản bằng JSZip, không thư viện bảng tính nặng).
// Sheet 1 "So theo doi": ĐÚNG bố cục sổ của chị Quỳnh (work/Q XPVPHC/DATA1.xlsx) — tiêu đề nhiều tầng, ô gộp —
// rồi các cột của hệ ở cuối. Sheet 2 "Lan nop": mỗi lần nộp tiền một dòng. Ngày dd/mm/yyyy; tiền ghi dạng SỐ.
// Mọi ô dữ liệu là CHỮ hoặc SỐ (không bao giờ là công thức — BM-12).
import { esc, taiJSZip } from './goi.js';
import { LOAI_LAN_NOP } from '../truong.js';
import { ngayVN } from '../bao-cao/ky.js';
import { COT, tieuDe2Tang } from '../so-cot.js';

const N_LN = Object.fromEntries(LOAI_LAN_NOP);
const GIOI_HAN_O = 32000;

/** Cột của sheet Sổ: như màn hình, nhưng Mã vụ chuyển về nhóm cột của hệ ở cuối và các cột của hệ đứng riêng
 *  (mỗi cột một tiêu đề gộp dọc) để đọc/lọc trong Excel dễ. */
export const COT_SO_EXCEL = [
  COT.find((c) => c.ma === 'tt'),
  ...COT.filter((c) => c.ma !== 'tt' && c.ma !== 'ma_vu' && c.nhom !== 'THÔNG TIN CỦA HỆ THỐNG'),
  { ...COT.find((c) => c.ma === 'ma_vu'), co_dinh: false },
  ...COT.filter((c) => c.nhom === 'THÔNG TIN CỦA HỆ THỐNG').map((c) => ({ ...c, nhom: undefined })),
];
const COT_NOP = [
  ['Mã vụ', (l) => l.ma_vu], ['Đơn vị', (l) => l.don_vi], ['Loại khoản', (l) => N_LN[l.loai] || l.loai],
  ['Số tiền (đồng)', (l) => Number(l.so_tien) || 0], ['Ngày nộp', (l) => ngayVN(l.ngay_nop)], ['Số biên lai', (l) => l.so_bien_lai],
];

export const chuCot = (n) => { let s = ''; for (let i = n + 1; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };
export const oXml = (c, r, gt, kieu) => {
  const ref = `${chuCot(c)}${r}`;
  const s = kieu ? ` s="${kieu}"` : '';
  if (typeof gt === 'number') return `<c r="${ref}"${s}><v>${gt}</v></c>`;
  if (gt === null || gt === undefined || gt === '') return `<c r="${ref}"${s}/>`;
  const chu = String(gt);
  const gon = chu.length > GIOI_HAN_O ? `${chu.slice(0, GIOI_HAN_O - 1)}…` : chu;   // Excel không nhận ô dài hơn 32.767 ký tự
  return `<c r="${ref}" t="inlineStr"${s}><is><t xml:space="preserve">${esc(gon)}</t></is></c>`;
};

/** Sheet có tiêu đề nhiều tầng (ô gộp). dsCot: cột so-cot; hang: mảng mảng giá trị. ghiChu: dòng chú thích cuối (tuỳ chọn). */
export function sheetNhieuTang(dsCot, hang, { ghiChu = [] } = {}) {
  const tang = tieuDe2Tang(dsCot);
  const viTri = new Map(dsCot.map((c, i) => [c.ma, i]));
  const luoi = tang.map(() => Array(dsCot.length).fill(null));
  const gop = [];
  tang.forEach((dong, t) => {
    let cot = 0;
    for (const o of dong) {
      // ô có cột riêng đặt đúng cột đó; ô nhóm đặt vào cột trống đầu tiên (cột bị ô gộp dọc tầng trên chiếm thì bỏ qua)
      if (o.c) cot = viTri.get(o.c.ma);
      else while (cot < dsCot.length && luoi[t][cot] !== null) cot++;
      luoi[t][cot] = o.nhan;
      for (let k = 0; k < o.cot; k++) for (let m = 0; m < o.hang; m++) if (k || m) luoi[t + m][cot + k] = '__gop__';
      if (o.cot > 1 || o.hang > 1) gop.push(`${chuCot(cot)}${t + 1}:${chuCot(cot + o.cot - 1)}${t + o.hang}`);
      cot += o.cot;
    }
  });
  const n = tang.length;
  const dong = luoi.map((r, t) => `<row r="${t + 1}">${r.map((g, c) => oXml(c, t + 1, g === '__gop__' ? '' : g, 1)).join('')}</row>`);
  hang.forEach((hg, i) => dong.push(`<row r="${i + n + 1}">${hg.map((g, c) => oXml(c, i + n + 1, g, 2)).join('')}</row>`));
  ghiChu.forEach((g, i) => dong.push(`<row r="${hang.length + n + 2 + i}">${oXml(0, hang.length + n + 2 + i, g, 0)}</row>`));
  const rong = dsCot.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.ma === 'tt' ? 6 : c.dai ? 42 : c.laSo ? 14 : 22}" customWidth="1"/>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane xSplit="1" ySplit="${n}" topLeftCell="B${n + 1}" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols>${rong}</cols><sheetData>${dong.join('')}</sheetData>${gop.length ? `<mergeCells count="${gop.length}">${gop.map((g) => `<mergeCell ref="${g}"/>`).join('')}</mergeCells>` : ''}</worksheet>`;
}

function sheetPhang(tieuDe, hang) {
  const dong = [`<row r="1">${tieuDe.map((t, c) => oXml(c, 1, t, 1)).join('')}</row>`];
  hang.forEach((h, i) => dong.push(`<row r="${i + 2}">${h.map((g, c) => oXml(c, i + 2, g, 2)).join('')}</row>`));
  const rong = tieuDe.map((_, c) => `<col min="${c + 1}" max="${c + 1}" width="18" customWidth="1"/>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${rong}</cols><sheetData>${dong.join('')}</sheetData></worksheet>`;
}

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Times New Roman"/></font><font><b/><sz val="11"/><name val="Times New Roman"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="3" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

/** Đóng gói các sheet [{ten, xml}] thành .xlsx. */
export async function dongGoiXlsx(sheets) {
  const JSZip = await taiJSZip();
  const z = new JSZip();
  z.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`);
  z.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  z.file('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.ten)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`);
  z.file('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
  z.file('xl/styles.xml', STYLES);
  sheets.forEach((s, i) => z.file(`xl/worksheets/sheet${i + 1}.xml`, s.xml));
  return z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

/** Giá trị một ô của sổ: cột số → số; còn lại → chữ. */
export const giaTriO = (c, v, i) => (c.ma === 'tt' ? i + 1 : c.so ? c.so(v) : (c.hien ? c.hien(v) : '') ?? '');

/** @param {object[]} dsVu vụ (mỗi vụ có thể kèm lan_nop) @param {object[]} dsLanNop bảng lan_nop @returns {Promise<Uint8Array>} */
export async function taoExcelToanSo(dsVu, dsLanNop = []) {
  const maTheoId = Object.fromEntries(dsVu.map((v) => [v.id, v.ma_vu]));
  const vuLN = dsVu.map((v) => ({ ...v, lan_nop: v.lan_nop || dsLanNop.filter((l) => l.vu_id === v.id) }));
  const sapXep = [...vuLN].sort((a, b) => String(a.ngay_bb).localeCompare(String(b.ngay_bb)) || String(a.ma_vu).localeCompare(String(b.ma_vu)));
  const s1 = sheetNhieuTang(COT_SO_EXCEL, sapXep.map((v, i) => COT_SO_EXCEL.map((c) => giaTriO(c, v, i))));
  const nop = dsLanNop.map((l) => ({ ...l, ma_vu: maTheoId[l.vu_id] || '' })).sort((a, b) => String(a.ngay_nop).localeCompare(String(b.ngay_nop)));
  const s2 = sheetPhang(COT_NOP.map((c) => c[0]), nop.map((l) => COT_NOP.map((c) => c[1](l))));
  return dongGoiXlsx([{ ten: 'So theo doi', xml: s1 }, { ten: 'Lan nop', xml: s2 }]);
}
