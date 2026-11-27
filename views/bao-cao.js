// Báo cáo (người duyệt + quản trị): chọn kỳ, xem Biểu 01 / Phụ lục 3 / tổng hợp, và nhập phần báo cáo ngoài xử phạt.
// Xuất Excel/Word là XP-S4 — màn này chỉ xem trên giao diện. Số liệu do module thuần web/bao-cao/ tính.
import { h, xoa, dat, tienVN, ngayVN, gioVN } from '../dom.js';
import { gopLanNop, kyThang, kyQuy, kyNam, taoKy, tinhBieu01, tinhPhuLuc3, dsDangXuLy, tongHopNhanh, TEN_COT, SO_COT } from '../bao-cao/index.js';

const PHAN_NGOAI = [
  { loai: 'so_cuoc_kiem_tra', nhan: 'Số cuộc kiểm tra trong kỳ', kieu: 'so' },
  { loai: 'phu_luc_1', nhan: 'Phụ lục 1 — Kế hoạch kiểm tra', kieu: 'bang', cot: ['Nội dung kiểm tra', 'Đối tượng', 'Thời gian dự kiến thực hiện', 'Ghi chú'] },
  { loai: 'phu_luc_2', nhan: 'Phụ lục 2 — Tình hình thực hiện kế hoạch kiểm tra', kieu: 'bang', cot: ['Nội dung cuộc kiểm tra đã thực hiện', 'Đối tượng kiểm tra', 'Thời gian thực hiện', 'Thời gian theo kế hoạch được duyệt', 'Ghi chú'] },
  { loai: 'tiep_dan', nhan: 'Đề cương tiếp công dân, giải quyết khiếu nại, tố cáo', kieu: 'van_ban' },
];

const tenTep = (ky, hau) => `${ky.nhan.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${hau}`;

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
      h('button', { class: 'chinh', onclick: veSoLieu }, 'Xem báo cáo'));
  };

  const bangBieu01 = (b) => {
    const dau = h('tr', {}, h('th', {}, 'STT'), h('th', {}, 'Cơ quan/đơn vị ban hành quyết định'),
      SO_COT.map((c) => h('th', { class: 'so', title: TEN_COT[c] }, `(${c})`)));
    const dong = (stt, ten, cot, lop) => h('tr', { class: lop || '' }, h('td', {}, stt), h('td', {}, ten),
      SO_COT.map((c) => h('td', { class: 'so' }, c >= 22 ? tienVN(cot[c]) : cot[c])));
    return h('div', { class: 'cuon' }, h('table', { class: 'bieu01' }, h('thead', {}, dau),
      h('tbody', {},
        dong(b.gui_di.stt, `${b.gui_di.ten} (gửi đi)`, b.gui_di.cot, 'tong'),
        h('tr', {}, h('td', { colspan: 2 + SO_COT.length, class: 'nhat' }, 'Tách theo đơn vị (nội bộ, không gửi đi):')),
        b.theo_don_vi.map((d) => dong(d.stt, d.don_vi, d.cot)))));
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
        const ngoai = {};
        for (const r of (await ctx.api.lay('bao_cao_ngoai')).filter((x) => x.ky_tu === ky.tu && x.ky_den === ky.den)) ngoai[r.loai] = r.noi_dung;
        taiXuong(`Bao-cao-${tenTep(ky, 'thang')}.docx`, await taoBaoCaoThangDocx(mauBc, { ky, pl3: tinhPhuLuc3(dsVu, ky), ngoai }), MIME_DOCX);
      }
      ctx.thongBao('Đã tạo tệp — xem trong thư mục Tải xuống.');
    } catch (e) { ctx.thongBao(`Không xuất được: ${e.message}`, 'loi'); console.error(e); }
  };

  const veSoLieu = () => {
    let ky;
    try { ky = tinhKy(); } catch (e) { xoa(khungSoLieu).append(h('div', { class: 'hop loi' }, e.message)); xoa(khungNgoai); return; }
    const b = tinhBieu01(dsVu, ky);
    const pl3 = tinhPhuLuc3(dsVu, ky);
    const th = tongHopNhanh(dsVu, ky);
    const dang = dsDangXuLy(dsVu, ky);
    const hong = b.kiem_tra.filter((x) => !x.ok);
    xoa(khungSoLieu).append(
      h('div', { class: 'the' },
        h('h2', {}, `Biểu mẫu số 01 — ${ky.nhan}`),
        h('div', { class: 'hang' },
          h('button', { class: 'chinh', onclick: () => xuat('bieu01', ky, b) }, 'Tải Biểu 01 (Word)'),
          h('button', { onclick: () => xuat('bao_cao', ky, b) }, 'Tải báo cáo tháng (Word)'),
          h('button', { onclick: () => xuat('excel', ky, b) }, 'Tải toàn bộ sổ (Excel)'),
          h('span', { class: 'nhat gian' }, 'Ô còn trống trong file Word được tô vàng để điền thêm.')),
        h('p', { class: 'nhat' }, `Kỳ: ${ngayVN(ky.tu)} → ${ngayVN(ky.den)}. Tính theo ngày quyết định, trong kỳ, không cộng dồn. Đã xét ${b.so_vu_xet} vụ (không tính vụ đã huỷ).`),
        h('p', {}, h('strong', {}, `Số vụ xử phạt VPHC trong kỳ: ${b.gui_di.cot[5]}`), ` · Tổng tiền phạt ghi trong quyết định: ${tienVN(pl3.tong_tien)} đồng`),
        bangBieu01(b),
        hong.length ? h('div', { class: 'hop loi' }, 'Không khớp ràng buộc của biểu mẫu:', h('ul', {}, hong.map((x) => h('li', {}, `${x.ten}: ${x.ve_trai} ≠ ${x.ve_phai}`)))) : h('div', { class: 'hop ok' }, 'Các ràng buộc (4), (10), (12), (16) của biểu mẫu đều khớp.'),
        b.canh_bao.length ? h('div', { class: 'hop cb' }, 'Cần rà lại:', h('ul', {}, b.canh_bao.map((c) => h('li', {}, `${c.ma_vu}: ${c.noi_dung}`)))) : null,
        h('p', { class: 'nhat' }, b.ghi_chu_he_thong.join(' '))),
      h('div', { class: 'the' },
        h('h2', {}, 'Phụ lục 3 — Danh sách quyết định xử phạt trong kỳ'),
        pl3.dong.length === 0 ? h('p', { class: 'nhat' }, 'Không có quyết định nào trong kỳ.') : h('div', { class: 'cuon' }, h('table', {},
          h('thead', {}, h('tr', {}, ['TT', 'Số, ngày QĐ', 'Đối tượng bị xử phạt', 'Hành vi vi phạm', 'Hình thức', 'Số tiền', 'Xử phạt bổ sung', 'Khắc phục hậu quả', 'Ghi chú'].map((t) => h('th', {}, t)))),
          h('tbody', {}, pl3.dong.map((d) => h('tr', {}, h('td', {}, d.tt), h('td', {}, d.so_ngay_qd), h('td', {}, d.doi_tuong), h('td', {}, d.hanh_vi), h('td', {}, d.hinh_thuc), h('td', { class: 'so' }, d.so_tien), h('td', {}, d.bo_sung), h('td', {}, d.khac_phuc), h('td', {}, d.ghi_chu))))))),
      h('div', { class: 'the' },
        h('h3', {}, 'Tổng hợp nhanh theo đơn vị (quyết định ban hành trong kỳ)'),
        h('p', { class: 'nhat' }, '"Đã thu" ở đây là lũy kế các lần nộp tiền phạt đến cuối kỳ của những quyết định này — khác cột (22) của Biểu 01 (chỉ tiền nộp TRONG kỳ, kể cả quyết định kỳ trước).'),
        h('div', { class: 'cuon' }, h('table', {},
          h('thead', {}, h('tr', {}, ['Đơn vị', 'Số QĐ', 'Tổng tiền phạt', 'Đã thu', 'Chưa thu'].map((t, i) => h('th', { class: i ? 'so' : '' }, t)))),
          h('tbody', {}, th.dong.map((d) => h('tr', {}, h('td', {}, d.don_vi), h('td', { class: 'so' }, d.so_qd), h('td', { class: 'so' }, tienVN(d.tong_phat)), h('td', { class: 'so' }, tienVN(d.da_thu)), h('td', { class: 'so' }, tienVN(d.chua_thu)))),
            h('tr', { class: 'tong' }, h('td', {}, 'Cộng'), h('td', { class: 'so' }, th.tong.so_qd), h('td', { class: 'so' }, tienVN(th.tong.tong_phat)), h('td', { class: 'so' }, tienVN(th.tong.da_thu)), h('td', { class: 'so' }, tienVN(th.tong.chua_thu))))))),
      h('div', { class: 'the' },
        h('h3', {}, `Vụ đang xử lý (đã lập biên bản, chưa ra quyết định) — ${dang.length}`),
        dang.length ? h('ul', {}, dang.map((v) => h('li', {}, `${v.ma_vu} · ${v.ten_vi_pham} · biên bản ${v.so_bb} ngày ${ngayVN(v.ngay_bb)}`))) : h('p', { class: 'nhat' }, 'Không có.')));
    veNgoai(ky);
  };

  // ----- Phần báo cáo ngoài xử phạt: chị Quỳnh nhập, KHÔNG qua duyệt; ô trống tô vàng -----
  // Phụ lục 1/2 nhập dạng bảng như mẫu: TT | các cột | ghi chú. Lưu { hang: [[...]] }.
  const veBang = (p, cu, ky) => {
    const hang = (cu?.noi_dung?.hang || []).map((r) => [...r]);
    const khung = h('div', {});
    const trong = h('span', { class: 'nhan cho' }, 'chưa nhập');
    const kq = h('span', { class: 'nhat' }, cu ? `Lưu lần cuối: ${cu.cap_nhat_boi} · ${gioVN(cu.cap_nhat_luc)}` : '');
    const ve = () => {
      trong.style.display = hang.some((r) => r.some((x) => String(x).trim())) ? 'none' : '';
      dat(khung,
        h('div', { class: 'cuon' }, h('table', {},
          h('thead', {}, h('tr', {}, ['TT', ...p.cot, ''].map((t) => h('th', {}, t)))),
          h('tbody', {}, hang.map((r, i) => h('tr', {}, h('td', {}, i + 1),
            r.map((v, j) => h('td', {}, h('input', { type: 'text', value: v, style: 'width:100%', 'aria-label': `${p.cot[j]} — dòng ${i + 1}`,
              oninput: (e) => { hang[i][j] = e.target.value; trong.style.display = hang.some((x) => x.some((y) => String(y).trim())) ? 'none' : ''; } }))),
            h('td', {}, h('button', { type: 'button', class: 'nho nguy', 'aria-label': `Xoá dòng ${i + 1}`, onclick: () => { hang.splice(i, 1); ve(); } }, 'Xoá'))))))),
        h('button', { type: 'button', class: 'nho', onclick: () => { hang.push(p.cot.map(() => '')); ve(); } }, '+ Thêm dòng'));
    };
    ve();
    return h('div', { style: 'margin-bottom:14px' }, h('div', {}, h('strong', {}, p.nhan), ' ', trong), khung,
      h('div', { class: 'hang', style: 'margin-top:6px' }, h('button', { onclick: async () => {
        const gon = hang.filter((r) => r.some((x) => String(x).trim()));
        if (!gon.length && !cu) { ctx.thongBao('Chưa nhập gì để lưu', 'loi'); return; }
        const r = await ctx.thucHien(() => ctx.api.rpc('luu_bao_cao_ngoai', { p_ky_tu: ky.tu, p_ky_den: ky.den, p_loai: p.loai, p_noi_dung: { hang: gon } }));
        if (r) { kq.textContent = 'Đã lưu.'; ctx.thongBao('Đã lưu phần báo cáo.'); }
      } }, 'Lưu phần này'), kq));
  };

  const veNgoai = async (ky) => {
    const ds = (await ctx.api.lay('bao_cao_ngoai')).filter((r) => r.ky_tu === ky.tu && r.ky_den === ky.den);
    const theoLoai = Object.fromEntries(ds.map((r) => [r.loai, r]));
    xoa(khungNgoai).append(h('div', { class: 'the' },
      h('h2', {}, `Phần báo cáo ngoài xử phạt — ${ky.nhan}`),
      h('p', { class: 'nhat' }, 'Chỉ người duyệt và quản trị thấy. Không cần qua duyệt. Ô để trống sẽ được tô vàng khi xuất Word (XP-S4) để điền sau.'),
      PHAN_NGOAI.map((p) => {
        const cu = theoLoai[p.loai];
        if (p.kieu === 'bang') return veBang(p, cu, ky);
        const giaTri = cu ? (p.kieu === 'so' ? cu.noi_dung.so : cu.noi_dung.van_ban) : '';
        const o = p.kieu === 'so' ? h('input', { type: 'number', min: 0, value: giaTri ?? '', 'aria-label': p.nhan, style: 'width:140px' }) : h('textarea', { 'aria-label': p.nhan, value: giaTri ?? '' });
        const trong = h('span', { class: 'nhan cho' }, 'chưa nhập');
        const capNhatTrong = () => { trong.style.display = String(o.value).trim() === '' ? '' : 'none'; };
        o.addEventListener('input', capNhatTrong);
        const kq = h('span', { class: 'nhat' }, cu ? `Lưu lần cuối: ${cu.cap_nhat_boi} · ${gioVN(cu.cap_nhat_luc)}` : '');
        const el = h('div', { style: 'margin-bottom:14px' }, h('label', { class: 'o' }, h('span', {}, p.nhan, ' ', trong), o),
          h('div', { class: 'hang', style: 'margin-top:6px' }, h('button', { onclick: async () => {
            const noiDung = p.kieu === 'so' ? { so: o.value === '' ? null : Number(o.value) } : { van_ban: o.value };
            if (String(o.value).trim() === '' && !cu) { ctx.thongBao('Chưa nhập gì để lưu', 'loi'); return; }
            const r = await ctx.thucHien(() => ctx.api.rpc('luu_bao_cao_ngoai', { p_ky_tu: ky.tu, p_ky_den: ky.den, p_loai: p.loai, p_noi_dung: noiDung }));
            if (r) { kq.textContent = 'Đã lưu.'; ctx.thongBao('Đã lưu phần báo cáo.'); }
          } }, 'Lưu phần này'), kq));
        capNhatTrong();
        return el;
      })));
  };

  main.append(h('div', { class: 'the' }, h('h2', {}, 'Báo cáo'),
    h('p', { class: 'nhat' }, 'Kỳ do người duyệt tự chọn. Mặc định kỳ tháng chạy từ ngày 10 tháng trước đến ngày 09 tháng này (theo báo cáo mẫu); đổi "ngày bắt đầu kỳ" nếu cần (1 = tháng lịch).'),
    khungKy), khungSoLieu, khungNgoai);
  loaiO.addEventListener('change', veKhungKy);
  veKhungKy();
  veSoLieu();
}
