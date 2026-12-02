// XP-S4 — Xuất Word. Hai tệp:
//  (1) Biểu mẫu số 01: điền thẳng vào MẪU CHÍNH THỨC (web/mau/bieu-01.docx) nên giữ nguyên khung/ô gộp/chú thích.
//  (2) Báo cáo tháng gửi Cục: điền vào MẪU CHÍNH (web/mau/bao-cao-thang.docx, làm từ báo cáo gốc bằng dev/lam-mau-bao-cao.py)
//      nên giữ nguyên lề/font/bảng/hướng trang từng phần của file chị Quỳnh.
// Ô hệ KHÔNG có dữ liệu (số công văn, ngày ký, người ký, số cuộc kiểm tra/phụ lục chưa nhập…) được TÔ VÀNG để người soạn điền sau.
// Không có tên người thật nào trong mã lẫn mẫu: tên người ký là ô vàng.
import { esc, taiJSZip } from './goi.js';
import { SO_COT } from '../bao-cao/dem.js';
import { ngayVN } from '../bao-cao/ky.js';
import { tienVN } from '../dom.js';

const VANG = 'FFF3B0';

// ---------- Khối dựng WordprocessingML ----------
const run = (t, { b, hl, sz, i } = {}) =>
  `<w:r><w:rPr>${b ? '<w:b/>' : ''}${i ? '<w:i/>' : ''}${sz ? `<w:sz w:val="${sz}"/>` : ''}${hl ? '<w:highlight w:val="yellow"/>' : ''}</w:rPr><w:t xml:space="preserve">${esc(t)}</w:t></w:r>`;
const para = (runs, { jc, sau } = {}) => `<w:p><w:pPr>${sau !== undefined ? `<w:spacing w:after="${sau}"/>` : ''}${jc ? `<w:jc w:val="${jc}"/>` : ''}</w:pPr>${runs}</w:p>`;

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
    // giữ nguyên định dạng đoạn + chữ của mẫu (Arial 9 nghiêng…), chỉ đổi chữ và tô vàng
    const pPr = p.match(/<w:pPr>[\s\S]*?<\/w:pPr>/)?.[0] || '<w:pPr><w:jc w:val="center"/></w:pPr>';
    const rPr = toVang(p.match(/<w:r>(<w:rPr>[\s\S]*?<\/w:rPr>)/)?.[1] || '<w:rPr><w:i/></w:rPr>');
    return `<w:p>${pPr}<w:r>${rPr}<w:t xml:space="preserve">${esc(NHAN_VANG_BAO_CAO)}</w:t></w:r></w:p>`;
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
  // XP-R5-1: mỗi đơn vị BAN HÀNH quyết định một dòng (nhân dòng mẫu, giữ định dạng ô), rồi dòng Tổng cộng. Không có số liệu → 1 dòng tên cơ quan như trước.
  const dsDong = bieu.theo_ban_hanh && bieu.theo_ban_hanh.length ? bieu.theo_ban_hanh : [{ stt: 1, don_vi: bieu.gui_di.ten, cot: bieu.gui_di.cot }];
  const dienDong = (h2, d) => {
    let kq = dienO(h2, 0, String(d.stt)); kq = dienO(kq, 1, d.don_vi);
    for (const c of SO_COT) kq = dienO(kq, c - 1, c >= 22 ? tienVN(d.cot[c]) : String(d.cot[c]));
    return kq;
  };
  const cacDong = dsDong.map((d) => dienDong(hangDuLieu, d)).join('');
  const moiTong = dienHang(hangTong, null);
  xml = xml.replace(hangDuLieu, () => cacDong).replace(hangTong, () => moiTong);
  z.file('word/document.xml', xml);
  return z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

// =====================================================================================================
// (2) BÁO CÁO THÁNG GỬI CỤC — điền vào mẫu web/mau/bao-cao-thang.docx
// =====================================================================================================
const pad2 = (n) => String(n).padStart(2, '0');
/** Một đoạn chữ có thể gồm nhiều dòng -> các dòng nối bằng <w:br/>. */
const chuXml = (v) => String(v ?? '').split(/\r?\n/).map((l) => esc(l)).join('</w:t><w:br/><w:t xml:space="preserve">');

/** Đọc mẫu mặc định khi người gọi không đưa vào (trình duyệt: fetch; Node: đọc tệp) */
async function napMauBaoCao() {
  const url = new URL('../mau/bao-cao-thang.docx', import.meta.url);
  if (typeof process !== 'undefined' && process.versions?.node) return (await import('node:fs/promises')).readFile(url);
  return (await fetch(url)).arrayBuffer();
}

/** Thêm tô vàng vào <w:rPr> (đặt sau sz/szCs, đúng thứ tự lược đồ Word). */
const toVang = (rpr) => (rpr.includes('w:highlight') ? rpr : rpr.includes('<w:lang') ? rpr.replace('<w:lang', '<w:highlight w:val="yellow"/><w:lang') : rpr.replace('</w:rPr>', '<w:highlight w:val="yellow"/></w:rPr>'));

/** Hàng gộp một ô cho bảng Phụ lục 1/2 khi chưa có số liệu. XP-R2-5: mặc định giữ "Không" của mẫu (không tô vàng). */
/** Thay cả một đoạn (khớp theo chữ ghép từ các đoạn chạy) bằng 1 đoạn chạy mới: giữ định dạng đoạn + chữ của đoạn chạy đầu, BỎ tô vàng. */
function thayDoan(xml, khop, chuMoi) {
  return xml.replace(/<w:p[ >](?:(?!<\/w:p>)[\s\S])*<\/w:p>/g, (p) => {
    const chu = [...p.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join('');
    if (!khop(chu)) return p;
    const pPr = (p.match(/<w:pPr>[\s\S]*?<\/w:pPr>/) || [''])[0];
    const rPr = ((p.match(/<w:r>(<w:rPr>[\s\S]*?<\/w:rPr>)/) || [])[1] || '').replace(/<w:highlight [^>]*\/>/g, '').replace(/<w:shd [^>]*\/>/g, '');
    return `<w:p>${pPr}<w:r>${rPr}<w:t xml:space="preserve">${esc(chuMoi).replace(/\{\{(\w+)\}\}/g, '{{$1}}')}</w:t></w:r></w:p>`;
  });
}

function hangTrong(hangMau, chuaNhap) {
  if (!chuaNhap) return hangMau;
  return hangMau
    .replace(/<w:rPr>(<w:b\/><w:sz w:val="28"\/><w:szCs w:val="28"\/>)<\/w:rPr><w:t>Không<\/w:t>/, '<w:rPr>$1<w:highlight w:val="yellow"/></w:rPr><w:t>Chưa nhập</w:t>')
    .replace('<w:vAlign', `<w:shd w:val="clear" w:color="auto" w:fill="${VANG}"/><w:vAlign`);
}

/** Dựng các hàng số liệu cho bảng tự do (Phụ lục 1/2): TT + n cột; ô trống tô vàng (trừ cột ghi chú cuối). */
const VIEN = '<w:tcBorders>' + ['top', 'left', 'bottom', 'right'].map((c) => `<w:${c} w:val="single" w:sz="4" w:space="0" w:color="auto"/>`).join('') + '</w:tcBorders>';
/** Bỏ dòng toàn khoảng trắng (R5-C2) */
const locHang = (ds) => (Array.isArray(ds) ? ds.filter((r) => Array.isArray(r) && r.some((c) => String(c ?? '').trim() !== '')) : []);
function hangSoLieu(bangXml, dsHang) {
  const rong = [...bangXml.match(/<w:tblGrid>[\s\S]*?<\/w:tblGrid>/)[0].matchAll(/w:w="(\d+)"/g)].map((m) => m[1]);
  const o = (w, t, vang) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${VIEN}${vang ? `<w:shd w:val="clear" w:color="auto" w:fill="${VANG}"/>` : ''}<w:vAlign w:val="center"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr><w:t xml:space="preserve">${chuXml(t)}</w:t></w:r></w:p></w:tc>`;
  return dsHang.map((r, i) => `<w:tr><w:trPr><w:trHeight w:val="525" w:hRule="atLeast"/></w:trPr>${o(rong[0], String(i + 1), false)}${rong.slice(1).map((w, j) => {
    const g = String(r[j] ?? '').trim();
    return o(w, g, false);   // XP-R2-5: ô trống để trống, không tô vàng (chỉ còn số CV / ngày ký / người ký tô vàng)
  }).join('')}</w:tr>`).join('');
}

/**
 * @param {Uint8Array|ArrayBuffer|null} mau  nội dung web/mau/bao-cao-thang.docx (null thì tự đọc) — cùng kiểu gọi với taoBieu01Docx(mau, bieu)
 * @param {object} d  ky {tu,den,nhan}; pl3 (kết quả tinhPhuLuc3); ngoai = { so_cuoc_kiem_tra:{so}, phu_luc_1:{hang}, phu_luc_2:{hang}, tiep_dan:{van_ban} }
 * @returns {Promise<Uint8Array>}
 */
export async function taoBaoCaoThangDocx(mau, d) {
  if (d === undefined && mau && mau.ky) { d = mau; mau = null; }   // kiểu gọi cũ một tham số: ({ky, pl3, ngoai})
  const JSZip = await taiJSZip();
  const z = await JSZip.loadAsync(mau || (await napMauBaoCao()));
  let xml = await z.file('word/document.xml').async('string');
  const ky = d.ky;
  const ngoai = d.ngoai || {};
  const soKT = ngoai.so_cuoc_kiem_tra?.so;
  const coSoKT = soKT !== undefined && soKT !== null && String(soKT).trim() !== '';
  const tiepDan = ngoai.tiep_dan?.van_ban;
  const nhan = ky.nhan || `${ngayVN(ky.tu)} – ${ngayVN(ky.den)}`;
  const laKyChuan = /^(Tháng|Quý|Năm)\b/.test(nhan);
  const [nDen, tDen] = String(ky.den).split('-');

  // ----- 1) Bảng Phụ lục 1, 2, 3 (theo thứ tự trong mẫu) -----
  const bang = [...xml.matchAll(/<w:tbl>[\s\S]*?<\/w:tbl>/g)].map((m) => m[0]);
  if (bang.length !== 3) throw new Error(`Mẫu báo cáo tháng có ${bang.length} bảng (mong 3) — mẫu đã bị đổi?`);
  const dienBangTuDo = (t, dsHang) => {
    const hang = t.match(/<w:tr[ >][\s\S]*?<\/w:tr>/g);
    dsHang = locHang(dsHang);
    const co = dsHang.length > 0;
    if (co) return t.replace(hang[1], () => hangSoLieu(t, dsHang));
    return t.replace(hang[1], () => hangTrong(hang[1], false));   // XP-R2-5: chưa nhập = "Không"
  };
  const moi1 = dienBangTuDo(bang[0], ngoai.phu_luc_1?.hang);
  const moi2 = dienBangTuDo(bang[1], ngoai.phu_luc_2?.hang);
  let moi3 = bang[2];
  const hang3 = moi3.match(/<w:tr[ >][\s\S]*?<\/w:tr>/g);
  const mau3 = hang3[hang3.length - 1];
  const dong3 = d.pl3.dong.length
    ? d.pl3.dong.map((r) => [r.tt, r.so_ngay_qd, r.doi_tuong, r.hanh_vi, r.hinh_thuc, r.so_tien, r.bo_sung, r.khac_phuc, r.ghi_chu])
    : [['', 'Không có quyết định xử phạt trong kỳ', '', '', '', '', '', '', '']];
  const hangMoi = dong3.map((v) => mau3.replace(/\{\{c(\d)\}\}/g, (_, k) => chuXml(v[Number(k)])));
  moi3 = moi3.replace(mau3, () => hangMoi.join(''));
  xml = xml.replace(bang[0], () => moi1).replace(bang[1], () => moi2).replace(bang[2], () => moi3);

  // ----- 2) Đề cương tiếp công dân: có nội dung thì thay cả khối mẫu; chưa có thì giữ khung mẫu, các chỗ trống ghi "Không" (XP-R2-5) -----
  if (String(tiepDan ?? '').trim()) {
    const viTri = xml.indexOf('1. Công tác tiếp công dân');
    const dau = Math.max(xml.lastIndexOf('<w:p>', viTri), xml.lastIndexOf('<w:p ', viTri));
    const cuoi = xml.lastIndexOf('<w:sectPr');
    if (viTri < 0 || dau < 0 || cuoi < dau) throw new Error('Không tìm thấy khối đề cương tiếp công dân trong mẫu');
    const dong = String(tiepDan).split(/\r?\n/).map((l) => `<w:p><w:pPr><w:spacing w:line="360" w:lineRule="auto"/><w:jc w:val="both"/></w:pPr><w:r><w:rPr><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr><w:t xml:space="preserve">${chuXml(l)}</w:t></w:r></w:p>`);
    xml = xml.slice(0, dau) + dong.join('') + xml.slice(cuoi);
  } else {
    xml = thayDoan(xml, (t) => t.trim() === '[Chưa nhập]', 'Không');
    xml = thayDoan(xml, (t) => /tiếp nhận được\s*…+\s*đơn phản ánh/.test(t), 'Trong {{KY_NHAN}} (từ ngày {{TU}} - {{DEN}}), Cảng vụ HKMT không tiếp nhận đơn phản ánh nào.');
    xml = thayDoan(xml, (t) => /^\[Chưa nhập nội dung đề cương/.test(t.trim()), 'Không');
  }

  // ----- 3) Ô đánh dấu riêng một đoạn chạy {{!X}}: tô vàng khi hệ không có giá trị -----
  const rieng = { SO_KT: coSoKT ? String(soKT) : 'Không', SO_VU: String(d.pl3.tong_so_qd) };   // XP-R2-5: chưa nhập = "Không"
  xml = xml.replace(/<w:r>(<w:rPr>(?:(?!<\/w:rPr>)[\s\S])*<\/w:rPr>)?<w:t[^>]*>\{\{!(\w+)\}\}<\/w:t><\/w:r>/g, (_, rpr, ten) => {
    const gt = rieng[ten] ?? '';
    const r = rpr || '<w:rPr></w:rPr>';
    return gt ? `<w:r>${r}<w:t xml:space="preserve">${esc(gt)}</w:t></w:r>` : `<w:r>${toVang(r)}<w:t xml:space="preserve">[chưa nhập]</w:t></w:r>`;
  });

  // ----- 4) Ô đánh dấu trong đoạn chữ {{X}}: suy ra từ kỳ báo cáo -----
  const chung = {
    KY_NHAN: laKyChuan ? nhan.charAt(0).toLowerCase() + nhan.slice(1) : `kỳ ${nhan}`,
    KY_NHAN_HOA: nhan.toUpperCase(),
    TU: ngayVN(ky.tu), DEN: ngayVN(ky.den), THANG_DEN: pad2(tDen), NAM_DEN: nDen,
  };
  xml = xml.replace(/\{\{(\w+)\}\}/g, (m, ten) => (ten in chung ? esc(chung[ten]) : m));
  const sot = xml.match(/\{\{[^}]*\}\}/);
  if (sot) throw new Error(`Còn ô đánh dấu chưa điền trong báo cáo tháng: ${sot[0]}`);

  z.file('word/document.xml', xml);
  return z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}
