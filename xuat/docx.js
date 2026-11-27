// XP-S4 — Xuất Word. Hai tệp:
//  (1) Biểu mẫu số 01: điền thẳng vào MẪU CHÍNH THỨC (web/mau/bieu-01.docx) nên giữ nguyên khung/ô gộp/chú thích.
//  (2) Báo cáo tháng gửi Cục: dựng theo khung "BAO CAO MAA THÁNG 10.docx" (công văn + Phụ lục 1, 2, 3 + đề cương tiếp dân).
// Ô còn thiếu (chưa nhập) được TÔ VÀNG để người soạn điền sau. Không có tên người thật nào trong mã: tên người ký để trống tô vàng.
import { esc, taiJSZip } from './goi.js';
import { SO_COT } from '../bao-cao/dem.js';
import { ngayVN } from '../bao-cao/ky.js';
import { tienVN } from '../dom.js';

const VANG = 'FFF3B0';

// ---------- Khối dựng WordprocessingML ----------
const run = (t, { b, hl, sz, i } = {}) =>
  `<w:r><w:rPr>${b ? '<w:b/>' : ''}${i ? '<w:i/>' : ''}${sz ? `<w:sz w:val="${sz}"/>` : ''}${hl ? '<w:highlight w:val="yellow"/>' : ''}</w:rPr><w:t xml:space="preserve">${esc(t)}</w:t></w:r>`;
const para = (runs, { jc, sau } = {}) => `<w:p><w:pPr>${sau !== undefined ? `<w:spacing w:after="${sau}"/>` : ''}${jc ? `<w:jc w:val="${jc}"/>` : ''}</w:pPr>${runs}</w:p>`;
const dong = (t, opt = {}) => para(run(t, opt), opt);
/** Chữ hoặc, nếu trống, ô tô vàng ghi "[…]" để người soạn điền. */
const chuHoacVang = (t, mau, opt = {}) => (String(t ?? '').trim() ? run(t, opt) : run(mau, { ...opt, hl: true }));
const BIEN = '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="000000"/><w:left w:val="single" w:sz="4" w:color="000000"/><w:bottom w:val="single" w:sz="4" w:color="000000"/><w:right w:val="single" w:sz="4" w:color="000000"/><w:insideH w:val="single" w:sz="4" w:color="000000"/><w:insideV w:val="single" w:sz="4" w:color="000000"/></w:tblBorders>';
const o = (t, { w = 1000, b, vang, span, jc } = {}) =>
  `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${span ? `<w:gridSpan w:val="${span}"/>` : ''}${vang ? `<w:shd w:val="clear" w:color="auto" w:fill="${VANG}"/>` : ''}</w:tcPr>${para(run(t, { b, sz: 20 }), { jc })}</w:tc>`;
const hang = (...cac) => `<w:tr>${cac.join('')}</w:tr>`;
const bang = (rongCot, hangs, vienDay = true) =>
  `<w:tbl><w:tblPr><w:tblW w:w="${rongCot.reduce((a, b) => a + b, 0)}" w:type="dxa"/>${vienDay ? BIEN : ''}<w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${rongCot.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${hangs.join('')}</w:tbl>`;

async function goiDocx(JSZip, thanBody) {
  const z = new JSZip();
  z.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`);
  z.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
  z.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${thanBody}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`);
  return z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

// =====================================================================================================
// (1) BIỂU MẪU SỐ 01 — điền vào mẫu chính thức
// =====================================================================================================
const NHAN_VANG_BAO_CAO = '(Kèm theo Báo cáo số: ..../BC-.... ngày ..../..../.... của Cảng vụ Hàng không miền Trung)';

/** Điền chữ vào ô thứ n (0-based) của một hàng <w:tr>: chèn 1 run vào đoạn đầu tiên của ô. */
function dienO(hangXml, chiSo, chu) {
  let k = -1;
  return hangXml.replace(/<w:tc>[\s\S]*?<\/w:tc>/g, (tc) => {
    k++;
    if (k !== chiSo) return tc;
    const r = `<w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:t xml:space="preserve">${esc(chu)}</w:t></w:r>`;
    return tc.replace(/<w:p([ >])([\s\S]*?)<\/w:p>/, (m, sp, rest) => (/<w:p\/>/.test(m) ? m : `<w:p${sp}${rest}${r}</w:p>`));
  });
}

/**
 * @param {Uint8Array|ArrayBuffer} mau  nội dung web/mau/bieu-01.docx
 * @param {{gui_di:{ten:string,cot:object}}} bieu  kết quả tinhBieu01
 * @returns {Promise<Uint8Array>}
 */
export async function taoBieu01Docx(mau, bieu) {
  const JSZip = await taiJSZip();
  const z = await JSZip.loadAsync(mau);
  let xml = await z.file('word/document.xml').async('string');

  // Dòng "Kèm theo Báo cáo số…" -> tô vàng để người soạn điền số/ngày
  xml = xml.replace(/<w:p[ >][\s\S]*?<\/w:p>/g, (p) => {
    const chu = p.replace(/<[^>]+>/g, '');
    if (!chu.includes('Kèm theo Báo cáo số')) return p;
    return para(run(NHAN_VANG_BAO_CAO, { i: true, hl: true }), { jc: 'center' });
  });

  const cac = [...xml.matchAll(/<w:tr[ >][\s\S]*?<\/w:tr>/g)].map((m) => m[0]);
  if (cac.length !== 8) throw new Error(`Mẫu Biểu 01 có ${cac.length} hàng (mong 8) — mẫu đã bị đổi?`);
  const [hangDuLieu, hangTong] = [cac[6], cac[7]];
  const cot = bieu.gui_di.cot;
  const dienHang = (h, ten) => {
    let kq = h;
    if (ten !== null) { kq = dienO(kq, 0, '1'); kq = dienO(kq, 1, ten); }
    for (const c of SO_COT) kq = dienO(kq, c - 1, c >= 22 ? tienVN(cot[c]) : String(cot[c]));   // ô 3 = cột (3) …
    return kq;
  };
  const moiDuLieu = dienHang(hangDuLieu, bieu.gui_di.ten);
  const moiTong = dienHang(hangTong, null);
  xml = xml.replace(hangDuLieu, () => moiDuLieu).replace(hangTong, () => moiTong);
  z.file('word/document.xml', xml);
  return z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

// =====================================================================================================
// (2) BÁO CÁO THÁNG GỬI CỤC
// =====================================================================================================
/**
 * @param {object} d
 *   ky {tu,den,nhan}; pl3 (kết quả tinhPhuLuc3); ngoai = { so_cuoc_kiem_tra:{so}, phu_luc_1:{hang}, phu_luc_2:{hang}, tiep_dan:{van_ban} } (từ bảng bao_cao_ngoai)
 */
export async function taoBaoCaoThangDocx(d) {
  const JSZip = await taiJSZip();
  const ky = d.ky;
  const ngoai = d.ngoai || {};
  const soKT = ngoai.so_cuoc_kiem_tra?.so;
  const tiepDan = ngoai.tiep_dan?.van_ban;
  const thang = ky.nhan || `${ngayVN(ky.tu)} – ${ngayVN(ky.den)}`;
  const B = [];

  // Đầu công văn (không viền)
  B.push(bang([4600, 5300], [hang(
    `<w:tc><w:tcPr><w:tcW w:w="4600" w:type="dxa"/></w:tcPr>${dong('CỤC HÀNG KHÔNG VIỆT NAM', { sz: 24, jc: 'center', sau: 0 })}${dong('CẢNG VỤ HÀNG KHÔNG MIỀN TRUNG', { b: true, sz: 24, jc: 'center', sau: 0 })}${para(run('Số: ......../CVMT-TCHC', { hl: true, sz: 24 }), { jc: 'center' })}</w:tc>`,
    `<w:tc><w:tcPr><w:tcW w:w="5300" w:type="dxa"/></w:tcPr>${dong('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', { b: true, sz: 24, jc: 'center', sau: 0 })}${dong('Độc lập - Tự do - Hạnh phúc', { b: true, sz: 24, jc: 'center', sau: 0 })}${para(run('Đà Nẵng, ngày ...... tháng ...... năm ......', { hl: true, i: true, sz: 24 }), { jc: 'center' })}</w:tc>`)], false));
  B.push(dong('V/v: Báo cáo về việc thực hiện kế hoạch kiểm tra', { sz: 26 }));
  B.push(dong('Kính gửi: Cục Hàng không Việt Nam', { b: true, sz: 26, jc: 'center' }));
  B.push(dong(`Cảng vụ Hàng không miền Trung báo cáo số liệu thống kê về số cuộc kiểm tra và số vụ xử phạt vi phạm hành chính trong kỳ ${thang} (từ ngày ${ngayVN(ky.tu)} đến ngày ${ngayVN(ky.den)}):`, { sz: 26 }));
  B.push(para(run('Số cuộc kiểm tra: ', { sz: 26 }) + chuHoacVang(soKT === undefined || soKT === null ? '' : String(soKT), '[chưa nhập]', { sz: 26, b: true }) + run(';', { sz: 26 })));
  B.push(para(run('Số vụ xử phạt VPHC: ', { sz: 26 }) + run(String(d.pl3.tong_so_qd), { sz: 26, b: true }) + run(';', { sz: 26 })));
  B.push(dong('Đồng thời, báo cáo về công tác tiếp công dân, giải quyết khiếu nại, tố cáo tại đơn vị trong kỳ báo cáo. (Có các phụ lục chi tiết đính kèm)', { sz: 26 }));
  B.push(dong('Trân trọng./.', { sz: 26 }));
  B.push(bang([5000, 4900], [hang(
    `<w:tc><w:tcPr><w:tcW w:w="5000" w:type="dxa"/></w:tcPr>${dong('Nơi nhận:', { b: true, i: true, sz: 22 })}${dong('- Thanh tra HKVN;', { sz: 22 })}${dong('- Giám đốc (để b/cáo);', { sz: 22 })}${dong('- Các Phó Giám đốc;', { sz: 22 })}${dong('- Lưu VT, TCHC.', { sz: 22 })}</w:tc>`,
    `<w:tc><w:tcPr><w:tcW w:w="4900" w:type="dxa"/></w:tcPr>${dong('KT. GIÁM ĐỐC', { b: true, sz: 26, jc: 'center', sau: 0 })}${dong('PHÓ GIÁM ĐỐC', { b: true, sz: 26, jc: 'center' })}${para(run('[Họ tên người ký]', { hl: true, b: true, sz: 26 }), { jc: 'center' })}</w:tc>`)], false));

  // Phụ lục 1 — kế hoạch kiểm tra
  const bangTuDo = (cot, rongs, dsHang) => {
    const dau = hang(o('TT', { w: 500, b: true, jc: 'center' }), ...cot.map((c, i) => o(c, { w: rongs[i], b: true, jc: 'center' })));
    const hangs = dsHang.length
      ? dsHang.map((r, i) => hang(o(String(i + 1), { w: 500, jc: 'center' }), ...cot.map((_, j) => o(r[j] ?? '', { w: rongs[j], vang: !String(r[j] ?? '').trim() && j < cot.length - 1 }))))
      : [hang(o('', { w: 500, vang: true }), ...cot.map((_, j) => o(j === 0 ? 'Chưa nhập' : '', { w: rongs[j], vang: true })))];
    return bang([500, ...rongs], [dau, ...hangs]);
  };
  B.push(`<w:p><w:r><w:br w:type="page"/></w:r></w:p>`);
  B.push(dong('Phụ lục 1', { b: true, sz: 26, jc: 'center', sau: 0 }));
  B.push(dong('KẾ HOẠCH KIỂM TRA', { b: true, sz: 26, jc: 'center' }));
  B.push(bangTuDo(['Nội dung kiểm tra', 'Đối tượng', 'Thời gian dự kiến thực hiện', 'Ghi chú'], [3400, 2200, 2200, 1600], ngoai.phu_luc_1?.hang || []));

  // Phụ lục 2 — thực hiện kế hoạch
  B.push(dong('', {}));
  B.push(dong('Phụ lục 2', { b: true, sz: 26, jc: 'center', sau: 0 }));
  B.push(dong(`BẢNG BÁO CÁO TÌNH HÌNH THỰC HIỆN KẾ HOẠCH KIỂM TRA — ${thang.toUpperCase()}`, { b: true, sz: 26, jc: 'center' }));
  B.push(bangTuDo(['Nội dung cuộc kiểm tra đã thực hiện', 'Đối tượng kiểm tra', 'Thời gian thực hiện', 'Thời gian theo kế hoạch được duyệt', 'Ghi chú'], [2700, 1800, 1500, 1800, 1100], ngoai.phu_luc_2?.hang || []));

  // Phụ lục 3 — số liệu xử phạt (hệ tự điền)
  B.push(`<w:p><w:r><w:br w:type="page"/></w:r></w:p>`);
  B.push(dong('Phụ lục 3', { b: true, sz: 26, jc: 'center', sau: 0 }));
  B.push(dong(`BẢNG THỐNG KÊ SỐ LIỆU VỀ XỬ PHẠT VI PHẠM HÀNH CHÍNH — ${thang.toUpperCase()}`, { b: true, sz: 26, jc: 'center' }));
  const w3 = [450, 1650, 1500, 1800, 1000, 950, 900, 900, 750];
  const dau3a = hang(o('TT', { w: w3[0], b: true, jc: 'center' }), o('Số, ngày tháng, năm của Quyết định xử phạt', { w: w3[1], b: true, jc: 'center' }), o('Đối tượng bị xử phạt', { w: w3[2], b: true, jc: 'center' }),
    o('Hành vi vi phạm hành chính', { w: w3[3], b: true, jc: 'center' }), o('Hình thức xử phạt chính', { w: w3[4] + w3[5], b: true, jc: 'center', span: 2 }), o('Hình thức xử phạt bổ sung', { w: w3[6], b: true, jc: 'center' }),
    o('Biện pháp khắc phục hậu quả', { w: w3[7], b: true, jc: 'center' }), o('Ghi chú', { w: w3[8], b: true, jc: 'center' }));
  const dau3b = hang(...[0, 1, 2, 3].map((i) => o('', { w: w3[i] })), o('Hình thức', { w: w3[4], b: true, jc: 'center' }), o('Số tiền', { w: w3[5], b: true, jc: 'center' }), ...[6, 7, 8].map((i) => o('', { w: w3[i] })));
  const dongPL3 = d.pl3.dong.map((r) => hang(o(String(r.tt), { w: w3[0], jc: 'center' }), o(r.so_ngay_qd, { w: w3[1] }), o(r.doi_tuong, { w: w3[2] }), o(r.hanh_vi, { w: w3[3] }),
    o(r.hinh_thuc, { w: w3[4] }), o(r.so_tien, { w: w3[5], jc: 'right' }), o(r.bo_sung, { w: w3[6] }), o(r.khac_phuc, { w: w3[7] }), o(r.ghi_chu, { w: w3[8] })));
  B.push(bang(w3, [dau3a, dau3b, ...(dongPL3.length ? dongPL3 : [hang(o('', { w: w3[0] }), o('Không có quyết định xử phạt trong kỳ', { w: 8450, span: 8 }))])]));

  // Đề cương tiếp công dân
  B.push(`<w:p><w:r><w:br w:type="page"/></w:r></w:p>`);
  B.push(dong('ĐỀ CƯƠNG', { b: true, sz: 26, jc: 'center', sau: 0 }));
  B.push(dong('VỀ CÔNG TÁC TIẾP CÔNG DÂN, GIẢI QUYẾT KHIẾU NẠI, TỐ CÁO', { b: true, sz: 26, jc: 'center' }));
  if (String(tiepDan ?? '').trim()) for (const l of String(tiepDan).split(/\r?\n/)) B.push(dong(l, { sz: 26 }));
  else B.push(para(run('[Chưa nhập nội dung đề cương tiếp công dân, giải quyết khiếu nại, tố cáo]', { hl: true, sz: 26 })));

  return goiDocx(JSZip, B.join(''));
}
