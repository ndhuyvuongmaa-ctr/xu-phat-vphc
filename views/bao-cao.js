// Báo cáo theo mẫu (người duyệt + quản trị) — bố cục theo bản Stitch: cột trái chọn mẫu / kỳ / xuất, cột phải XEM TRƯỚC TRANG IN;
// bên dưới là chi tiết số liệu kỳ và phần báo cáo ngoài xử phạt (chị Quỳnh nhập). Số liệu do module thuần web/bao-cao/ tính.
import { h, xoa, dat, tienVN, ngayVN, gioVN, dauTrang, bieuTuong } from '../dom.js';
import { taoKhungXem } from '../xem-truoc.js';
import { COT_SO_EXCEL } from '../xuat/xlsx.js';
import { tieuDe2Tang } from '../so-cot.js';
import { dungNgoai } from '../bao-cao/ngoai-bang.js';
import { gopLanNop, kyThang, kyQuy, kyNam, taoKy, tinhBieu01, tinhPhuLuc3, dsDangXuLy, tongHopNhanh, TEN_COT, SO_COT } from '../bao-cao/index.js';

const PHAN_NGOAI = [
  { loai: 'so_cuoc_kiem_tra', nhan: 'Số cuộc kiểm tra trong kỳ', kieu: 'so' },
  { loai: 'phu_luc_1', nhan: 'Phụ lục 1 — Kế hoạch kiểm tra', kieu: 'bang', cot: ['Nội dung kiểm tra', 'Đối tượng', 'Thời gian dự kiến thực hiện', 'Ghi chú'] },
  { loai: 'phu_luc_2', nhan: 'Phụ lục 2 — Tình hình thực hiện kế hoạch kiểm tra', kieu: 'bang', cot: ['Nội dung cuộc kiểm tra đã thực hiện', 'Đối tượng kiểm tra', 'Thời gian thực hiện', 'Thời gian theo kế hoạch được duyệt', 'Ghi chú'] },
  { loai: 'tiep_dan', nhan: 'Đề cương tiếp công dân, giải quyết khiếu nại, tố cáo', kieu: 'van_ban' },
];

const tenTep = (ky, hau) => `${ky.nhan.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${hau}`;

// ===================== Xem trước trang in (theo bản Stitch) =====================
// Dựng lại nội dung tệp sẽ tải về dưới dạng trang giấy: cùng câu chữ, cùng chỗ tô vàng. Bản Word/Excel vẫn là bản chính thức.
const MAU_BC = [
  { ma: 'bao_cao', ten: 'Báo cáo tháng gửi Cục HKVN', mo: 'Công văn + Phụ lục 1, 2, 3 + đề cương tiếp công dân (theo mẫu báo cáo tháng của Cảng vụ).', the: 'Định kỳ', dinhDang: 'Word (.docx)', kho: 'A4 · 3 phần' },
  { ma: 'bieu01', ten: 'Biểu mẫu số 01 — Kết quả xử phạt VPHC', mo: 'Biểu thống kê 25 cột, điền vào mẫu chính thức; kiểm tra ràng buộc (4), (10), (12), (16).', the: 'Thống kê', dinhDang: 'Word (.docx)', kho: 'A4 ngang' },
  { ma: 'excel', ten: 'Sổ theo dõi toàn bộ', mo: 'Toàn bộ vụ (mọi kỳ) + các lần nộp tiền, mở được bằng Excel để lọc, cộng.', the: 'Dữ liệu', dinhDang: 'Excel (.xlsx)', kho: '2 sheet' },
];
const vang = (t) => h('mark', { class: 'o-vang' }, t);
const kyTrongCau = (ky) => (/^(Tháng|Quý|Năm)\b/.test(ky.nhan) ? ky.nhan.charAt(0).toLowerCase() + ky.nhan.slice(1) : `kỳ ${ky.nhan}`);
const kemTheo = (ky) => h('p', { class: 'giua nghieng' }, '(Kèm theo Công văn số: ', vang('………'), '/CVMT-TCHC ngày ', vang('……'), `/${ky.den.slice(5, 7)}/${ky.den.slice(0, 4)} của Cảng vụ hàng không miền Trung)`);
const bangGiay = (tieuDe, dong, rongCot) => h('table', { class: 'bang-giay' },
  rongCot ? h('colgroup', {}, rongCot.map((w) => h('col', { style: `width:${w}` }))) : null,
  h('thead', {}, tieuDe), h('tbody', {}, dong));

function trangBaoCaoThang(ky, pl3, ngoai) {
  const soKT = ngoai.so_cuoc_kiem_tra?.so;
  const coKT = soKT !== undefined && soKT !== null && String(soKT) !== '';
  const bangTuDo = (cot, hang) => {
    const co = Array.isArray(hang) && hang.length;
    return bangGiay(h('tr', {}, h('th', {}, 'TT'), cot.map((c) => h('th', {}, c))),
      co ? hang.map((r, i) => h('tr', {}, h('td', { class: 'giua' }, i + 1), cot.map((_, j) => h('td', {}, String(r[j] ?? '').trim()))))
        : [h('tr', {}, h('td', { colspan: cot.length + 1, class: 'giua dam' }, 'Không'))]);   // XP-R2-5: chưa nhập = "Không"
  };
  const tiepDan = String(ngoai.tiep_dan?.van_ban ?? '').trim();
  return [
    h('section', { class: 'trang-giay doc' },
      h('div', { class: 'quoc-hieu' },
        h('div', {}, h('p', {}, 'CỤC HÀNG KHÔNG VIỆT NAM'), h('p', { class: 'dam' }, 'CẢNG VỤ HK MIỀN TRUNG'), h('p', {}, 'Số: ', vang('……'), '/CVMT-TCHC'), h('p', { class: 'nho' }, 'V/v: Báo cáo về việc thực hiện kế hoạch kiểm tra')),
        h('div', {}, h('p', { class: 'dam' }, 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM'), h('p', { class: 'dam gach' }, 'Độc lập - Tự do - Hạnh phúc'), h('p', { class: 'nghieng' }, vang(`Đà Nẵng, ngày …… tháng …… năm ${ky.den.slice(0, 4)}`)))),
      h('p', { class: 'giua kinh-gui' }, h('span', { class: 'dam' }, 'Kính gửi: '), 'Cục Hàng không Việt Nam'),
      h('p', { class: 'than' }, 'Thực hiện Quyết định số 37/QĐ-CHK ngày 10/01/2022 của Cục Hàng không Việt Nam về việc Báo cáo thực hiện kế hoạch thanh tra, kiểm tra;'),
      h('p', { class: 'than' }, `Cảng vụ Hàng không miền Trung báo cáo số liệu thống kê liên quan đến số lượng, nội dung, thời gian các cuộc kiểm tra mà đơn vị chủ trì và số vụ xử phạt vi phạm hành chính trong ${kyTrongCau(ky)} (từ ngày ${ngayVN(ky.tu)} - ${ngayVN(ky.den)}) như sau:`),
      h('p', { class: 'than gach-dau' }, '- Số cuộc kiểm tra: ', h('strong', {}, coKT ? String(soKT) : 'Không'), ';'),
      h('p', { class: 'than gach-dau' }, '- Số vụ xử phạt VPHC: ', h('strong', {}, String(pl3.tong_so_qd)), ';'),
      h('p', { class: 'than' }, `Đồng thời, báo cáo về công tác tiếp công dân, giải quyết khiếu nại, tố cáo tại đơn vị trong ${kyTrongCau(ky)} (từ ngày ${ngayVN(ky.tu)} - ${ngayVN(ky.den)}).`),
      h('p', { class: 'giua nghieng' }, '(Có các phụ lục chi tiết đính kèm)'),
      h('p', { class: 'than' }, 'Trân trọng./.'),
      h('div', { class: 'ky-ten' },
        h('div', { class: 'noi-nhan' }, h('p', { class: 'dam nghieng' }, 'Nơi nhận:'), ['- Thanh tra HKVN;', '- Giám đốc (để b/cáo);', '- Các Phó Giám đốc;', '- Lưu VT, TCHC.'].map((t) => h('p', {}, t))),
        h('div', { class: 'giua' }, h('p', { class: 'dam' }, 'KT. GIÁM ĐỐC'), h('p', { class: 'dam' }, 'PHÓ GIÁM ĐỐC'), h('div', { class: 'cho-ky' }), h('p', { class: 'dam' }, vang('[Họ tên người ký]'))))),
    h('section', { class: 'trang-giay ngang' },
      h('p', { class: 'giua dam' }, 'Phụ lục 1'), h('p', { class: 'giua dam' }, 'DỰ THẢO KẾ HOẠCH KIỂM TRA'),
      bangTuDo(['Nội dung kiểm tra', 'Đối tượng', 'Thời gian dự kiến thực hiện', 'Ghi chú'], ngoai.phu_luc_1?.hang),
      h('p', { class: 'giua dam cach-tren' }, 'Phụ lục 2'), h('p', { class: 'giua dam' }, `BẢNG BÁO CÁO TÌNH HÌNH THỰC HIỆN KẾ HOẠCH KIỂM TRA ${ky.nhan.toUpperCase()}`), kemTheo(ky),
      bangTuDo(['Nội dung cuộc kiểm tra đã thực hiện', 'Đối tượng kiểm tra', 'Thời gian thực hiện', 'Thời gian theo kế hoạch được phê duyệt', 'Ghi chú'], ngoai.phu_luc_2?.hang),
      h('p', { class: 'giua dam cach-tren' }, 'Phụ lục 3'), h('p', { class: 'giua dam' }, `BẢNG THỐNG KÊ SỐ LIỆU VỀ XỬ PHẠT VI PHẠM HÀNH CHÍNH ${ky.nhan.toUpperCase()}`), kemTheo(ky),
      bangGiay([h('tr', {}, ['TT', 'Số, ngày tháng, năm của Quyết định XPVPHC', 'Đối tượng bị xử phạt', 'Hành vi vi phạm hành chính'].map((t) => h('th', { rowspan: 2 }, t)), h('th', { colspan: 2 }, 'Hình thức xử phạt chính'), ['Hình thức xử phạt bổ sung', 'Biện pháp khắc phục hậu quả', 'Ghi chú'].map((t) => h('th', { rowspan: 2 }, t))),
        h('tr', {}, h('th', {}, 'Hình thức'), h('th', {}, 'Số tiền'))],
      pl3.dong.length ? pl3.dong.map((d) => h('tr', {}, h('td', { class: 'giua' }, d.tt), h('td', {}, d.so_ngay_qd), h('td', {}, d.doi_tuong), h('td', {}, d.hanh_vi), h('td', {}, d.hinh_thuc), h('td', { class: 'phai' }, d.so_tien), h('td', {}, d.bo_sung), h('td', {}, d.khac_phuc), h('td', { class: 'giua' }, d.ghi_chu)))
        : [h('tr', {}, h('td', {}), h('td', { colspan: 8 }, 'Không có quyết định xử phạt trong kỳ'))])),
    h('section', { class: 'trang-giay doc' },
      h('p', { class: 'giua dam' }, 'ĐỀ CƯƠNG'), h('p', { class: 'giua dam' }, 'VỀ CÔNG TÁC TIẾP CÔNG DÂN, GIẢI QUYẾT KHIẾU NẠI, TỐ CÁO'),
      h('p', { class: 'giua nghieng' }, '(Kèm theo công văn số ', vang('……'), '/CVMT-TCHC ngày ', vang('……'), `/${ky.den.slice(5, 7)}/${ky.den.slice(0, 4)} của Cảng vụ HKMT)`),
      tiepDan ? tiepDan.split(/\r?\n/).map((l) => h('p', { class: 'than' }, l))
        : [h('p', { class: 'dam' }, '1. Công tác tiếp công dân'), h('p', {}, 'Không'), h('p', { class: 'dam' }, '2. Tiếp nhận, phân loại và xử lý đơn'),
          h('p', { class: 'than' }, `Trong ${kyTrongCau(ky)} (từ ngày ${ngayVN(ky.tu)} - ${ngayVN(ky.den)}), Cảng vụ HKMT không tiếp nhận đơn phản ánh nào.`),
          h('p', {}, 'Không')]),
  ];
}

const NHOM_COT_01 = [[[3], 'Chuyển truy cứu TNHS'], [[4, 5, 6, 7, 8, 9], 'Số vụ vi phạm hành chính'], [[10, 11, 12, 13, 14, 15], 'Đối tượng bị xử phạt'], [[16, 17, 18, 19, 20, 21], 'Quyết định xử phạt'], [[22, 23, 24, 25], 'Số tiền thu (đồng)']];
function trangBieu01(ky, b) {
  const o = (cot, c) => h('td', { class: 'phai' }, c >= 22 ? tienVN(cot[c]) : cot[c]);
  return [h('section', { class: 'trang-giay ngang' },
    h('div', { class: 'quoc-hieu' }, h('div', {}, h('p', { class: 'dam' }, 'Biểu mẫu số 01')), h('div', {}, h('p', { class: 'dam' }, 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM'), h('p', { class: 'dam gach' }, 'Độc lập - Tự do - Hạnh phúc'))),
    h('p', { class: 'giua dam cach-tren' }, 'KẾT QUẢ XỬ PHẠT VI PHẠM HÀNH CHÍNH'),
    h('p', { class: 'giua nghieng' }, vang('(Kèm theo Báo cáo số: ..../BC-.... ngày ..../..../.... của Cảng vụ Hàng không miền Trung)')),
    h('p', { class: 'giua nho' }, `Kỳ báo cáo: ${ky.nhan} (từ ngày ${ngayVN(ky.tu)} đến ngày ${ngayVN(ky.den)})`),
    h('div', { class: 'cuon-giay' }, bangGiay([
      h('tr', {}, h('th', { rowspan: 2 }, 'STT'), h('th', { rowspan: 2 }, 'Cơ quan/đơn vị ban hành quyết định'), NHOM_COT_01.map(([c, t]) => h('th', { colspan: c.length }, t))),
      h('tr', {}, SO_COT.map((c) => h('th', { title: TEN_COT[c] }, `(${c})`)))],
    [...(b.theo_ban_hanh?.length ? b.theo_ban_hanh : [{ stt: 1, don_vi: b.gui_di.ten, cot: b.gui_di.cot }]).map((d) => h('tr', {}, h('td', { class: 'giua' }, d.stt), h('td', {}, d.don_vi), SO_COT.map((c) => o(d.cot, c)))),
      h('tr', { class: 'dam' }, h('td', {}), h('td', {}, 'Tổng cộng'), SO_COT.map((c) => o(b.gui_di.cot, c)))])),
    h('ol', { class: 'chu-thich-cot', start: 3 }, SO_COT.map((c) => h('li', {}, TEN_COT[c]))))];
}

function trangSoExcel(dsVu) {
  // XP-R2-6: xem trước đúng bố cục sổ của chị Quỳnh (DATA1.xlsx) — phần cột của sổ mẫu, 12 dòng mới nhất
  const ds = [...dsVu].sort((a, b) => String(b.ngay_bb).localeCompare(String(a.ngay_bb)));
  const cot = COT_SO_EXCEL.filter((c) => c.ma === 'tt' || (c.nhom && c.nhom !== 'THÔNG TIN CỦA HỆ THỐNG') || c.ma === 'ghi_chu');
  const tang = tieuDe2Tang(cot);
  return [h('section', { class: 'trang-giay ngang' },
    h('p', { class: 'giua dam' }, 'SỔ THEO DÕI XỬ PHẠT VI PHẠM HÀNH CHÍNH'),
    h('p', { class: 'giua nho nghieng' }, `Sheet "So theo doi": ${COT_SO_EXCEL.length} cột (các cột của sổ mẫu + cột của hệ ở cuối) — xem trước 12 dòng mới nhất`),
    bangGiay(tang.map((dong) => h('tr', {}, dong.map((o) => h('th', { colspan: o.cot > 1 ? o.cot : null, rowspan: o.hang > 1 ? o.hang : null }, o.nhan)))),
      ds.slice(0, 12).map((v, i) => h('tr', {}, cot.map((c) => h('td', { class: c.ma === 'tt' ? 'giua' : c.laSo ? 'phai' : null }, c.ma === 'tt' ? i + 1 : (c.hien(v) || '')))))),
    h('p', { class: 'nho nghieng cach-tren' }, `Tệp đầy đủ: ${dsVu.length} vụ (kể cả vụ đã huỷ / bản cũ, có cột Trạng thái) + sheet "Lan nop" (mỗi lần nộp tiền một dòng). Tiền ghi dạng số để cộng được trong Excel.`))];
}

export async function hien(ctx, main) {
  const dsVu = gopLanNop(await ctx.api.lay('vu'), await ctx.api.lay('lan_nop'));
  const homNay = new Date();
  const namMac = homNay.getFullYear();
  const thangMac = homNay.getDate() >= 10 ? homNay.getMonth() + 1 : homNay.getMonth() || 12;

  const loaiO = h('select', { 'aria-label': 'Loại kỳ' },
    h('option', { value: 'thang' }, 'Theo tháng'), h('option', { value: 'quy' }, 'Theo quý'), h('option', { value: 'nam' }, 'Theo năm'), h('option', { value: 'tu_chon' }, 'Từ ngày – đến ngày'));
  const namO = h('input', { type: 'number', value: namMac, min: 2020, max: 2100, style: 'width:90px', 'aria-label': 'Năm' });
  const thangO = h('select', { 'aria-label': 'Tháng' }, Array.from({ length: 12 }, (_, i) => h('option', { value: i + 1, selected: i + 1 === thangMac }, `Tháng ${i + 1}`)));
  const quyO = h('select', { 'aria-label': 'Quý' }, [1, 2, 3, 4].map((q) => h('option', { value: q }, `Quý ${q}`)));
  const dauKyO = h('input', { type: 'number', value: 10, min: 1, max: 28, style: 'width:70px', 'aria-label': 'Ngày đầu kỳ' });
  const tuO = h('input', { type: 'date', 'aria-label': 'Từ ngày' });
  const denO = h('input', { type: 'date', 'aria-label': 'Đến ngày' });
  const khungKy = h('div', { class: 'hang' });
  const khungSoLieu = h('div', {});
  const khungNgoai = h('div', {});

  const tinhKy = () => {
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
      h('label', { class: 'o' }, 'Kiểu kỳ', loaiO),
      l !== 'tu_chon' ? h('label', { class: 'o' }, 'Năm', namO) : null,
      l === 'thang' ? h('label', { class: 'o' }, 'Tháng', thangO) : null,
      l === 'quy' ? h('label', { class: 'o' }, 'Quý', quyO) : null,
      l !== 'tu_chon' ? h('label', { class: 'o' }, 'Kỳ bắt đầu từ ngày (của tháng trước)', dauKyO) : null,
      l === 'tu_chon' ? [h('label', { class: 'o' }, 'Từ ngày', tuO), h('label', { class: 'o' }, 'Đến ngày', denO)] : null,
      h('button', { class: 'chinh', onclick: veSoLieu }, 'Cập nhật xem trước'));
  };

  const bangBieu01 = (b) => {
    const dau = h('tr', {}, h('th', {}, 'STT'), h('th', {}, 'Cơ quan/đơn vị ban hành quyết định'),
      SO_COT.map((c) => h('th', { class: 'so', title: TEN_COT[c] }, `(${c})`)));
    const dong = (stt, ten, cot, lop) => h('tr', { class: lop || '' }, h('td', {}, stt), h('td', {}, ten),
      SO_COT.map((c) => h('td', { class: 'so' }, c >= 22 ? tienVN(cot[c]) : cot[c])));
    return h('div', { class: 'cuon' }, h('table', { class: 'bieu01' }, h('thead', {}, dau),
      h('tbody', {},
        // XP-R5-1: mỗi đơn vị BAN HÀNH quyết định (DAD, CXR, HUI…) một dòng, rồi Tổng cộng
        (b.theo_ban_hanh || []).map((d) => dong(d.stt, d.don_vi, d.cot)),
        dong('', `Tổng cộng — ${b.gui_di.ten}`, b.gui_di.cot, 'tong'))));
  };

  // ----- Xuất tệp (XP-S4): nạp mã xuất khi cần, dữ liệu lấy đúng như đang hiển thị -----
  const xuat = async (loai, ky, b) => {
    try {
      const { taiXuong, MIME_DOCX, MIME_XLSX } = await import('../xuat/goi.js');
      if (loai === 'excel') {
        const { taoExcelToanSo } = await import('../xuat/xlsx.js');
        const byte = await taoExcelToanSo(dsVu, await ctx.api.lay('lan_nop'));
        taiXuong(`So-theo-doi-xu-phat-${new Date().toISOString().slice(0, 10)}.xlsx`, byte, MIME_XLSX);
      } else if (loai === 'bieu01') {
        const { taoBieu01Docx } = await import('../xuat/docx.js');
        const mau = await (await fetch(new URL('../mau/bieu-01.docx', import.meta.url))).arrayBuffer();
        taiXuong(`Bieu-01-${tenTep(ky, 'xu-phat')}.docx`, await taoBieu01Docx(mau, b), MIME_DOCX);
      } else {
        const { taoBaoCaoThangDocx } = await import('../xuat/docx.js');
        const mauBc = await (await fetch(new URL('../mau/bao-cao-thang.docx', import.meta.url))).arrayBuffer();
        const { ngoai } = await layNgoai(ky);
        taiXuong(`Bao-cao-${tenTep(ky, 'thang')}.docx`, await taoBaoCaoThangDocx(mauBc, { ky, pl3: tinhPhuLuc3(dsVu, ky), ngoai }), MIME_DOCX);
      }
      ctx.thongBao('Đã tạo tệp — xem trong thư mục Tải xuống.');
    } catch (e) { ctx.thongBao(`Không xuất được: ${e.message}`, 'loi'); console.error(e); }
  };

  // ----- Trạng thái màn: mẫu đang chọn + số liệu kỳ đang xem -----
  let mauChon = 'bao_cao';
  let dangXem = null;   // { ky, b, pl3 }
  const xemTruoc = taoKhungXem();   // XP-R2-4: điều hướng trang + thu phóng
  const khungKiem = h('div', {});
  const nutTai = h('button', { class: 'chinh rong-het', onclick: () => dangXem && xuat(mauChon, dangXem.ky, dangXem.b) }, 'Tải về');

  const layNgoai = async (ky) => {
    const ds = (await ctx.api.lay('bao_cao_ngoai')).filter((r) => r.ky_tu === ky.tu && r.ky_den === ky.den);
    const cu = Object.fromEntries(ds.map((r) => [r.loai, r.noi_dung]));
    // XP-R5-2: bảng mới (Phụ lục 1, 2, đề cương) đè dữ liệu cũ phần nào có số liệu; phần nào bảng mới chưa có thì giữ hộp chữ cũ
    const [kh, cuoc, phuLucKy] = await Promise.all([ctx.api.lay('kh_kiem_tra'), ctx.api.lay('cuoc_kiem_tra'), ctx.api.lay('phu_luc_ky')]);
    return { ds, ...dungNgoai({ kh, cuoc, phuLucKy, cu }, ky) };
  };

  const veXem = async () => {
    if (!dangXem) return;
    const { ky, b, pl3 } = dangXem;
    const m = MAU_BC.find((x) => x.ma === mauChon);
    nutTai.textContent = `Tải về — ${m.dinhDang}`;
    let trang;
    if (mauChon === 'bao_cao') trang = trangBaoCaoThang(ky, pl3, (await layNgoai(ky)).ngoai);
    else if (mauChon === 'bieu01') trang = trangBieu01(ky, b);
    else trang = trangSoExcel(dsVu);
    xemTruoc.dat(trang, `${m.ten} · ${m.kho}`);
  };

  const theMau = h('div', { class: 'the' },
    h('h3', {}, h('span', { class: 'so-muc' }, '01'), 'Mẫu báo cáo'),
    h('div', { class: 'ds-mau', role: 'radiogroup', 'aria-label': 'Mẫu báo cáo' }, MAU_BC.map((m) => h('label', { class: `mau${m.ma === mauChon ? ' dang' : ''}` },
      h('input', { type: 'radio', name: 'mau-bc', value: m.ma, checked: m.ma === mauChon, onchange: (e) => {
        mauChon = e.target.value;
        e.target.closest('.ds-mau').querySelectorAll('.mau').forEach((x) => x.classList.toggle('dang', x.contains(e.target)));
        veXem();
      } }),
      h('div', {}, h('div', { class: 'mau-dau' }, h('strong', {}, m.ten), h('span', { class: 'chip-nho' }, m.the)), h('p', { class: 'nhat' }, m.mo))))));

  const theKy = h('div', { class: 'the' }, h('h3', {}, h('span', { class: 'so-muc' }, '02'), 'Kỳ báo cáo'),
    h('p', { class: 'nhat' }, 'Kỳ tháng mặc định từ ngày 10 tháng trước đến ngày 09 tháng báo cáo; đổi "ngày bắt đầu kỳ" nếu cần (1 = tháng lịch).'), khungKy);

  const theXuat = h('div', { class: 'the' }, h('h3', {}, h('span', { class: 'so-muc' }, '03'), 'Xuất văn bản'),
    nutTai,
    h('button', { type: 'button', class: 'rong-het', onclick: () => window.print() }, bieuTuong('in', 16), 'In trang xem trước'),
    h('p', { class: 'nhat' }, 'Chỉ số công văn, ngày ký, người ký được tô vàng để điền trong Word. Phần số liệu ngoài xử phạt để trống sẽ ghi "Không".'),
    khungKiem);

  const veSoLieu = async () => {
    let ky;
    try { ky = tinhKy(); } catch (e) { xemTruoc.dat(h('div', { class: 'hop loi' }, e.message)); xoa(khungSoLieu); xoa(khungNgoai); return; }
    const b = tinhBieu01(dsVu, ky);
    const pl3 = tinhPhuLuc3(dsVu, ky);
    const th = tongHopNhanh(dsVu, ky);
    const dang = dsDangXuLy(dsVu, ky);
    const hong = b.kiem_tra.filter((x) => !x.ok);
    dangXem = { ky, b, pl3 };
    dat(khungKiem,
      hong.length ? h('div', { class: 'hop loi' }, 'Biểu 01 không khớp ràng buộc:', h('ul', {}, hong.map((x) => h('li', {}, `${x.ten}: ${x.ve_trai} ≠ ${x.ve_phai}`)))) : h('div', { class: 'hop ok' }, 'Ràng buộc (4), (10), (12), (16) của Biểu 01 đều khớp.'),
      b.canh_bao.length ? h('div', { class: 'hop cb' }, `Cần rà lại ${b.canh_bao.length} vụ (xem "Chi tiết số liệu kỳ").`) : null);
    // XP-R5-3: cảnh báo vàng liệt kê đơn vị CHƯA GỬI phụ lục kỳ này (báo cáo vẫn lấy mọi dòng chưa huỷ)
    try {
      let td = await ctx.api.rpc('phu_luc_tien_do', { p_ky_tu: ky.tu, p_ky_den: ky.den });
      if (typeof td === 'string') td = JSON.parse(td);
      const chua = (Array.isArray(td) ? td : []).filter((x) => x.trang_thai !== 'da_gui').map((x) => x.don_vi);
      if (chua.length) khungKiem.append(h('div', { class: 'hop cb' }, `Đơn vị chưa gửi phụ lục kỳ này: ${chua.join(', ')}. `, h('a', { href: '#/phu_luc' }, 'Xem theo dõi nộp')));
    } catch (e) { /* chưa áp migration 012 thì bỏ qua cảnh báo */ }
    await veXem();
    dat(khungSoLieu, h('details', { class: 'the chi-tiet' },
      h('summary', {}, h('strong', {}, `Chi tiết số liệu kỳ — ${ky.nhan}`), h('span', { class: 'nhat' }, ` · ${b.so_vu_xet} vụ xét · ${pl3.tong_so_qd} quyết định · tổng tiền phạt ${tienVN(pl3.tong_tien)} đ`)),
      h('h3', {}, 'Biểu mẫu số 01 (kèm tách theo đơn vị — nội bộ)'),
      h('p', { class: 'nhat' }, `Kỳ: ${ngayVN(ky.tu)} → ${ngayVN(ky.den)}. Tính theo ngày quyết định, trong kỳ, không cộng dồn. Đã xét ${b.so_vu_xet} vụ (không tính vụ đã huỷ).`),
      bangBieu01(b),
      b.canh_bao.length ? h('div', { class: 'hop cb' }, 'Cần rà lại:', h('ul', {}, b.canh_bao.map((c) => h('li', {}, `${c.ma_vu}: ${c.noi_dung}`)))) : null,
      h('p', { class: 'nhat' }, b.ghi_chu_he_thong.join(' ')),
      h('h3', {}, 'Phụ lục 3 — Danh sách quyết định xử phạt trong kỳ'),
      pl3.dong.length === 0 ? h('p', { class: 'nhat' }, 'Không có quyết định nào trong kỳ.') : h('div', { class: 'cuon' }, h('table', {},
        h('thead', {}, h('tr', {}, ['TT', 'Số, ngày QĐ', 'Đối tượng bị xử phạt', 'Hành vi vi phạm', 'Hình thức', 'Số tiền', 'Xử phạt bổ sung', 'Khắc phục hậu quả', 'Ghi chú'].map((t) => h('th', {}, t)))),
        h('tbody', {}, pl3.dong.map((d) => h('tr', {}, h('td', {}, d.tt), h('td', {}, d.so_ngay_qd), h('td', {}, d.doi_tuong), h('td', { class: 'dai' }, d.hanh_vi), h('td', {}, d.hinh_thuc), h('td', { class: 'so' }, d.so_tien), h('td', {}, d.bo_sung), h('td', {}, d.khac_phuc), h('td', {}, d.ghi_chu)))))),
      h('h3', {}, 'Tổng hợp nhanh theo đơn vị (quyết định ban hành trong kỳ)'),
      h('p', { class: 'nhat' }, '"Đã thu" ở đây là lũy kế các lần nộp tiền phạt đến cuối kỳ của những quyết định này — khác cột (22) của Biểu 01 (chỉ tiền nộp TRONG kỳ, kể cả quyết định kỳ trước).'),
      h('div', { class: 'cuon' }, h('table', {},
        h('thead', {}, h('tr', {}, ['Đơn vị', 'Số QĐ', 'Tổng tiền phạt', 'Đã thu', 'Chưa thu'].map((t, i) => h('th', { class: i ? 'so' : '' }, t)))),
        h('tbody', {}, th.dong.map((d) => h('tr', {}, h('td', { class: 'ma' }, d.don_vi), h('td', { class: 'so' }, d.so_qd), h('td', { class: 'so' }, tienVN(d.tong_phat)), h('td', { class: 'so' }, tienVN(d.da_thu)), h('td', { class: 'so' }, tienVN(d.chua_thu)))),
          h('tr', { class: 'tong' }, h('td', {}, 'Cộng'), h('td', { class: 'so' }, th.tong.so_qd), h('td', { class: 'so' }, tienVN(th.tong.tong_phat)), h('td', { class: 'so' }, tienVN(th.tong.da_thu)), h('td', { class: 'so' }, tienVN(th.tong.chua_thu)))))),
      h('h3', {}, `Vụ đang xử lý (đã lập biên bản, chưa ra quyết định) — ${dang.length}`),
      dang.length ? h('ul', {}, dang.map((v) => h('li', {}, `${v.ma_vu} · ${v.ten_vi_pham} · biên bản ${v.so_bb} ngày ${ngayVN(v.ngay_bb)}`))) : h('p', { class: 'nhat' }, 'Không có.')));
    veNgoai(ky);
  };

  // ----- Phần báo cáo ngoài xử phạt: chị Quỳnh nhập, KHÔNG qua duyệt; ô trống tô vàng -----
  // Phụ lục 1/2 nhập dạng bảng như mẫu: TT | các cột | ghi chú. Lưu { hang: [[...]] }.
  const veBang = (p, cu, ky) => {
    const hang = (cu?.noi_dung?.hang || []).map((r) => [...r]);
    const khung = h('div', {});
    const trong = h('span', { class: 'nhan' }, 'để trống = "Không"');
    const kq = h('span', { class: 'nhat' }, cu ? `Lưu lần cuối: ${cu.cap_nhat_boi} · ${gioVN(cu.cap_nhat_luc)}` : '');
    const ve = () => {
      trong.style.display = hang.some((r) => r.some((x) => String(x).trim())) ? 'none' : '';
      dat(khung,
        h('div', { class: 'cuon' }, h('table', {},
          h('thead', {}, h('tr', {}, ['TT', ...p.cot, ''].map((t) => h('th', {}, t)))),
          h('tbody', {}, hang.map((r, i) => h('tr', {}, h('td', {}, i + 1),
            r.map((v, j) => h('td', {}, h('input', { type: 'text', value: v, style: 'width:100%', placeholder: j < p.cot.length - 1 ? 'Không' : '', 'aria-label': `${p.cot[j]} — dòng ${i + 1}`,
              oninput: (e) => { hang[i][j] = e.target.value; trong.style.display = hang.some((x) => x.some((y) => String(y).trim())) ? 'none' : ''; } }))),
            h('td', {}, h('button', { type: 'button', class: 'nho nguy', 'aria-label': `Xoá dòng ${i + 1}`, onclick: () => { hang.splice(i, 1); ve(); } }, 'Xoá'))))))),
        hang.length ? null : h('p', { class: 'nhat cho-khong' }, 'Không'),
        h('button', { type: 'button', class: 'nho', onclick: () => { hang.push(p.cot.map(() => '')); ve(); } }, '+ Thêm dòng'));
    };
    ve();
    return h('div', { style: 'margin-bottom:14px' }, h('div', {}, h('strong', {}, p.nhan), ' ', trong), khung,
      h('div', { class: 'hang', style: 'margin-top:6px' }, h('button', { onclick: async () => {
        const gon = hang.filter((r) => r.some((x) => String(x).trim()));
        if (!gon.length && !cu) { ctx.thongBao('Chưa nhập gì để lưu', 'loi'); return; }
        const r = await ctx.thucHien(() => ctx.api.rpc('luu_bao_cao_ngoai', { p_ky_tu: ky.tu, p_ky_den: ky.den, p_loai: p.loai, p_noi_dung: { hang: gon } }));
        if (r) { kq.textContent = 'Đã lưu.'; ctx.thongBao('Đã lưu phần báo cáo.'); veXem(); }
      } }, 'Lưu phần này'), kq));
  };

  const veNgoai = async (ky) => {
    const ds = (await ctx.api.lay('bao_cao_ngoai')).filter((r) => r.ky_tu === ky.tu && r.ky_den === ky.den);
    const theoLoai = Object.fromEntries(ds.map((r) => [r.loai, r]));
    xoa(khungNgoai).append(h('div', { class: 'the' },
      h('h3', {}, h('span', { class: 'so-muc' }, '04'), `Số liệu ngoài xử phạt — ${ky.nhan}`),
      h('div', { class: 'hop ok' }, 'Phụ lục 1, Phụ lục 2 và đề cương tiếp công dân do các đơn vị nhập dạng bảng, bạn tổng hợp ở màn ', h('a', { href: '#/phu_luc' }, 'Phụ lục tháng'), '. Dữ liệu ở bảng mới được ưu tiên; ô chữ dưới đây chỉ còn dùng khi bảng mới chưa có gì (dữ liệu cũ vẫn giữ).'),
      h('p', { class: 'nhat' }, 'Chỉ người duyệt và quản trị thấy. Không cần qua duyệt. Ô để trống sẽ ghi "Không" trong báo cáo gửi Cục.'),
      PHAN_NGOAI.map((p) => {
        const cu = theoLoai[p.loai];
        if (p.kieu === 'bang') return veBang(p, cu, ky);
        const giaTri = cu ? (p.kieu === 'so' ? cu.noi_dung.so : cu.noi_dung.van_ban) : '';
        const o = p.kieu === 'so' ? h('input', { type: 'number', min: 0, value: giaTri ?? '', placeholder: 'Không', 'aria-label': p.nhan, style: 'width:140px' }) : h('textarea', { 'aria-label': p.nhan, value: giaTri ?? '', placeholder: 'Không' });
        const trong = h('span', { class: 'nhan' }, 'để trống = "Không"');
        const capNhatTrong = () => { trong.style.display = String(o.value).trim() === '' ? '' : 'none'; };
        o.addEventListener('input', capNhatTrong);
        const kq = h('span', { class: 'nhat' }, cu ? `Lưu lần cuối: ${cu.cap_nhat_boi} · ${gioVN(cu.cap_nhat_luc)}` : '');
        const el = h('div', { style: 'margin-bottom:14px' }, h('label', { class: 'o' }, h('span', {}, p.nhan, ' ', trong), o),
          h('div', { class: 'hang', style: 'margin-top:6px' }, h('button', { onclick: async () => {
            const noiDung = p.kieu === 'so' ? { so: o.value === '' ? null : Number(o.value) } : { van_ban: o.value };
            if (String(o.value).trim() === '' && !cu) { ctx.thongBao('Chưa nhập gì để lưu', 'loi'); return; }
            const r = await ctx.thucHien(() => ctx.api.rpc('luu_bao_cao_ngoai', { p_ky_tu: ky.tu, p_ky_den: ky.den, p_loai: p.loai, p_noi_dung: noiDung }));
            if (r) { kq.textContent = 'Đã lưu.'; ctx.thongBao('Đã lưu phần báo cáo.'); veXem(); }
          } }, 'Lưu phần này'), kq));
        capNhatTrong();
        return el;
      })));
  };

  main.append(
    h('div', { class: 'dau-man' },
      dauTrang('Báo cáo định kỳ · Gửi Cục Hàng không Việt Nam', 'Lập báo cáo theo mẫu', 'Chọn mẫu và kỳ, xem trước trang in rồi tải về. Số liệu lấy trực tiếp từ sổ theo dõi.'),
      h('div', { class: 'thao-tac-dau' }, h('button', { type: 'button', onclick: () => window.print() }, bieuTuong('in', 16), 'In xem trước'))),
    h('div', { class: 'bc-luoi' },
      h('div', { class: 'bc-cau-hinh' }, theMau, theKy, theXuat),
      xemTruoc.phanTu),
    khungSoLieu, khungNgoai);
  loaiO.addEventListener('change', veKhungKy);
  veKhungKy();
  veSoLieu();
}
