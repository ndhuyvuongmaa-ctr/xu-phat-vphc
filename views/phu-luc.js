// XP-R5-2 — Phụ lục báo cáo tháng: Phụ lục 1 (kế hoạch kiểm tra), Phụ lục 2 (cuộc kiểm tra đã thực hiện), Đề cương tiếp công dân.
// Chỉ người duyệt + quản trị. Ghi qua hàm SECURITY DEFINER (luu_kh_kiem_tra …), "xoá" = đánh dấu huỷ kèm lý do; kỳ đã khoá thì phải xác nhận "sửa kỳ đã chốt".
import { h, dat, ngayVN, dauTrang } from '../dom.js';
import { kyThang } from '../bao-cao/ky.js';
import { demCuocKiemTra } from '../bao-cao/so-cuoc.js';
import { mucKy, thoiGianThucHien } from '../bao-cao/ngoai-bang.js';

const TT_KH = [['du_thao', 'Dự thảo'], ['da_phe_duyet', 'Đã phê duyệt'], ['huy', 'Huỷ']];
const nhanKH = (r) => `${String(r.noi_dung).slice(0, 60)}${r.thoi_gian_du_kien ? ` — ${r.thoi_gian_du_kien}` : ''}`;

export async function hien(ctx, main) {
  const homNay = new Date();
  let nam = homNay.getFullYear();
  let thang = homNay.getDate() >= 10 ? homNay.getMonth() + 1 : homNay.getMonth() || 12;
  let tab = 'pl1';
  const khung = h('div', {});

  const ky = () => kyThang(nam, thang);
  const tai = async () => ({
    kh: (await ctx.api.lay('kh_kiem_tra')).sort((a, b) => (a.thu_tu ?? 0) - (b.thu_tu ?? 0)),
    cuoc: (await ctx.api.lay('cuoc_kiem_tra')).sort((a, b) => (a.thu_tu ?? 0) - (b.thu_tu ?? 0)),
    phuLucKy: await ctx.api.lay('phu_luc_ky'),
    donVi: await ctx.api.lay('don_vi'),
  });

  /** Gọi hàm ghi; kỳ đã khoá thì hỏi xác nhận rồi gọi lại với cờ "sửa kỳ đã chốt". Trả true nếu ghi được. */
  const ghi = async (ten, args, coCoKhoa) => {
    try { await ctx.api.rpc(ten, args); return true; } catch (e) {
      if (coCoKhoa && /đã khoá/.test(e.message || '')) {
        if (await ctx.xacNhan('Sửa kỳ đã chốt?', 'Kỳ này đã khoá. Sửa lúc này sẽ đổi số liệu đã báo cáo; thao tác được ghi vào nhật ký. Vẫn sửa?', 'Vẫn sửa')) {
          try { await ctx.api.rpc(ten, { ...args, p_cho_ky_chot: true }); return true; } catch (e2) { ctx.thongBao(e2.message, 'loi'); return false; }
        }
        return false;
      }
      ctx.thongBao(e.message || String(e), 'loi'); return false;
    }
  };

  const o = (kieu, v, nhan, rong) => h('input', { type: kieu, value: v ?? '', 'aria-label': nhan, placeholder: nhan, style: rong ? `width:${rong}` : 'width:100%' });

  const doiCho = async (ds, i, huong, bang) => {
    const ids = ds.map((r) => r.id); const j = i + huong;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    if (await ghi('sap_xep_phu_luc', { p_bang: bang, p_ids: ids })) ve();
  };

  // ---------- Phụ lục 1 ----------
  const dungPL1 = (d) => {
    const ds = d.kh.filter((r) => Number(r.nam) === nam);
    const dsHien = ds.filter((r) => r.trang_thai !== 'huy');
    const moi = { noi_dung: o('text', '', 'Nội dung kiểm tra'), doi_tuong: o('text', '', 'Đối tượng'), thoi_gian_du_kien: o('text', '', 'Thời gian dự kiến thực hiện'), ghi_chu: o('text', '', 'Ghi chú') };
    const dong = (r) => {
      const huy = r.trang_thai === 'huy';
      const i = dsHien.indexOf(r);
      const e = { noi_dung: o('text', r.noi_dung, 'Nội dung'), doi_tuong: o('text', r.doi_tuong, 'Đối tượng'), thoi_gian_du_kien: o('text', r.thoi_gian_du_kien, 'Thời gian dự kiến'), ghi_chu: o('text', r.ghi_chu, 'Ghi chú') };
      const tt = h('select', { 'aria-label': 'Trạng thái' }, TT_KH.filter((x) => x[0] !== 'huy' || huy).map(([m, t]) => h('option', { value: m, selected: m === r.trang_thai }, t)));
      const ngayPD = o('date', r.ngay_phe_duyet, 'Ngày phê duyệt', '9.5em');
      const dvct = h('select', { 'aria-label': 'Đơn vị chủ trì' }, h('option', { value: '' }, '— đơn vị chủ trì —'), d.donVi.map((x) => h('option', { value: x.ma, selected: x.ma === r.don_vi_chu_tri }, x.ma)));
      const capNhatNgay = () => { ngayPD.style.display = tt.value === 'da_phe_duyet' ? '' : 'none'; };
      tt.addEventListener('change', capNhatNgay); capNhatNgay();
      if (huy) [...Object.values(e), tt, ngayPD, dvct].forEach((x) => { x.disabled = true; });
      return h('tr', { class: huy ? 'da-huy' : '' }, h('td', {}, huy ? '–' : i + 1),
        ...Object.values(e).map((x) => h('td', {}, x)), h('td', {}, dvct), h('td', {}, tt, ngayPD),
        h('td', { class: 'hang' }, huy ? h('span', { class: 'nhat' }, `Đã huỷ: ${r.ly_do_huy}`) : [
          h('button', { class: 'nho', onclick: async () => {
            const du = Object.fromEntries(Object.entries(e).map(([k, x]) => [k, x.value]));
            du.trang_thai = tt.value; du.ngay_phe_duyet = tt.value === 'da_phe_duyet' ? ngayPD.value || null : null; du.don_vi_chu_tri = dvct.value || null;
            if (await ghi('luu_kh_kiem_tra', { p_id: r.id, p_du_lieu: du })) { ctx.thongBao('Đã lưu dòng.'); ve(); }
          } }, 'Lưu'),
          h('button', { class: 'nho', 'aria-label': 'Lên', disabled: i === 0, onclick: () => doiCho(dsHien, i, -1, 'kh_kiem_tra') }, '↑'),
          h('button', { class: 'nho', 'aria-label': 'Xuống', disabled: i === dsHien.length - 1, onclick: () => doiCho(dsHien, i, 1, 'kh_kiem_tra') }, '↓'),
          h('button', { class: 'nho nguy', onclick: async () => {
            const ly = await ctx.hoiLyDo('Huỷ dòng kế hoạch', 'Vì sao huỷ? (ghi vào nhật ký)'); if (!ly) return;
            if (await ghi('huy_kh_kiem_tra', { p_id: r.id, p_ly_do: ly })) ve();
          } }, 'Huỷ')]));
    };
    return h('div', { class: 'the' },
      h('h3', {}, `Phụ lục 1 — Dự thảo kế hoạch kiểm tra năm ${nam}`),
      h('p', { class: 'nhat' }, 'Cột báo cáo gửi Cục: TT · Nội dung kiểm tra · Đối tượng · Thời gian dự kiến thực hiện · Ghi chú. Dòng huỷ không đưa vào báo cáo. Chưa có dòng nào → báo cáo ghi "Không".'),
      h('div', { class: 'cuon' }, h('table', {},
        h('thead', {}, h('tr', {}, ['TT', 'Nội dung kiểm tra', 'Đối tượng', 'Thời gian dự kiến', 'Ghi chú', 'Đơn vị chủ trì', 'Trạng thái', ''].map((t) => h('th', {}, t)))),
        h('tbody', {}, ds.length ? ds.map(dong) : h('tr', {}, h('td', { colspan: 8, class: 'nhat' }, 'Chưa có dòng nào — báo cáo sẽ ghi "Không".'))))),
      h('h4', {}, 'Thêm dòng'),
      h('div', { class: 'hang' }, Object.values(moi), h('button', { class: 'chinh', onclick: async () => {
        const du = Object.fromEntries(Object.entries(moi).map(([k, x]) => [k, x.value])); du.nam = nam;
        if (await ghi('luu_kh_kiem_tra', { p_id: null, p_du_lieu: du })) { ctx.thongBao('Đã thêm dòng.'); ve(); }
      } }, '+ Thêm')));
  };

  // ---------- Phụ lục 2 ----------
  const dungPL2 = (d) => {
    const k = ky();
    const dsKyNay = d.cuoc.filter((c) => String(c.ngay_bat_dau).slice(0, 10) >= k.tu && String(c.ngay_bat_dau).slice(0, 10) <= k.den);
    const dsHien = dsKyNay.filter((c) => c.trang_thai !== 'huy');
    const khNam = d.kh.filter((r) => r.trang_thai !== 'huy' && Number(r.nam) === Number(k.den.slice(0, 4)));
    const dem = demCuocKiemTra(d.cuoc, k, { ghiDe: mucKy(d.phuLucKy, k, 'so_cuoc_kiem_tra')?.so });
    const selKH = (cur) => h('select', { 'aria-label': 'Liên kết kế hoạch', style: 'max-width:16em' }, h('option', { value: '' }, '— không liên kết —'), khNam.map((r) => h('option', { value: r.id, selected: r.id === cur }, nhanKH(r))));
    const moi = { noi_dung: o('text', '', 'Nội dung cuộc kiểm tra'), doi_tuong: o('text', '', 'Đối tượng kiểm tra'), ngay_bat_dau: o('date', '', 'Ngày bắt đầu', '9.5em'), ngay_ket_thuc: o('date', '', 'Ngày kết thúc', '9.5em'), ghi_chu: o('text', '', 'Ghi chú') };
    const moiKH = selKH(null); const moiTGKH = o('text', '', 'Thời gian theo kế hoạch (để trống = lấy từ kế hoạch)');
    const dong = (r) => {
      const huy = r.trang_thai === 'huy';
      const i = dsHien.indexOf(r);
      const e = { noi_dung: o('text', r.noi_dung, 'Nội dung'), doi_tuong: o('text', r.doi_tuong, 'Đối tượng'), ngay_bat_dau: o('date', r.ngay_bat_dau, 'Bắt đầu', '9.5em'), ngay_ket_thuc: o('date', r.ngay_ket_thuc, 'Kết thúc', '9.5em'), ghi_chu: o('text', r.ghi_chu, 'Ghi chú') };
      const kh = selKH(r.kh_id); const tg = o('text', r.thoi_gian_ke_hoach, 'Thời gian theo kế hoạch');
      if (huy) [...Object.values(e), kh, tg].forEach((x) => { x.disabled = true; });
      return h('tr', { class: huy ? 'da-huy' : '' }, h('td', {}, huy ? '–' : i + 1),
        h('td', {}, e.noi_dung), h('td', {}, e.doi_tuong), h('td', {}, e.ngay_bat_dau, e.ngay_ket_thuc), h('td', {}, kh, tg), h('td', {}, e.ghi_chu),
        h('td', { class: 'hang' }, huy ? h('span', { class: 'nhat' }, `Đã huỷ: ${r.ly_do_huy}`) : [
          h('button', { class: 'nho', onclick: async () => {
            const du = Object.fromEntries(Object.entries(e).map(([kk, x]) => [kk, x.value || null])); du.kh_id = kh.value || null; du.thoi_gian_ke_hoach = tg.value || null;
            if (await ghi('luu_cuoc_kiem_tra', { p_id: r.id, p_du_lieu: du }, true)) { ctx.thongBao('Đã lưu dòng.'); ve(); }
          } }, 'Lưu'),
          h('button', { class: 'nho', 'aria-label': 'Lên', disabled: i === 0, onclick: () => doiCho(dsHien, i, -1, 'cuoc_kiem_tra') }, '↑'),
          h('button', { class: 'nho', 'aria-label': 'Xuống', disabled: i === dsHien.length - 1, onclick: () => doiCho(dsHien, i, 1, 'cuoc_kiem_tra') }, '↓'),
          h('button', { class: 'nho nguy', onclick: async () => {
            const ly = await ctx.hoiLyDo('Huỷ cuộc kiểm tra', 'Vì sao huỷ? (ghi vào nhật ký)'); if (!ly) return;
            if (await ghi('huy_cuoc_kiem_tra', { p_id: r.id, p_ly_do: ly }, true)) ve();
          } }, 'Huỷ')]));
    };
    const soGhiDe = o('number', mucKy(d.phuLucKy, k, 'so_cuoc_kiem_tra')?.so ?? '', 'Tự đếm', '7em'); soGhiDe.min = 0;
    return h('div', { class: 'the' },
      h('h3', {}, `Phụ lục 2 — Cuộc kiểm tra đã thực hiện · ${k.nhan}`),
      h('p', { class: 'nhat' }, `Kỳ ${ngayVN(k.tu)} → ${ngayVN(k.den)}. Báo cáo lấy cuộc có NGÀY BẮT ĐẦU trong kỳ (kể cả ngày đầu/cuối kỳ); cuộc huỷ không tính. Chọn "liên kết kế hoạch" thì cột "thời gian theo kế hoạch được phê duyệt" tự lấy từ Phụ lục 1.`),
      h('div', { class: 'hop ok' }, h('strong', {}, `Số cuộc kiểm tra trong kỳ: ${dem.so}`), dem.ghi_de ? ` (đã nhập tay; hệ đếm được ${dem.tu_dong})` : ' (hệ tự đếm)'),
      h('div', { class: 'hang' }, h('label', { class: 'o' }, 'Nhập tay số cuộc (để trống = tự đếm)', soGhiDe), h('button', { onclick: async () => {
        const so = soGhiDe.value === '' ? null : Number(soGhiDe.value);
        if (await ghi('luu_phu_luc_ky', { p_ky_tu: k.tu, p_ky_den: k.den, p_muc: 'so_cuoc_kiem_tra', p_so: so, p_noi_dung: null }, true)) { ctx.thongBao('Đã lưu số cuộc kiểm tra.'); ve(); }
      } }, 'Lưu số cuộc')),
      h('div', { class: 'cuon' }, h('table', {},
        h('thead', {}, h('tr', {}, ['TT', 'Nội dung cuộc kiểm tra', 'Đối tượng kiểm tra', 'Thời gian thực hiện (bắt đầu – kết thúc)', 'Thời gian theo kế hoạch', 'Ghi chú', ''].map((t) => h('th', {}, t)))),
        h('tbody', {}, dsKyNay.length ? dsKyNay.map(dong) : h('tr', {}, h('td', { colspan: 7, class: 'nhat' }, 'Chưa có cuộc nào trong kỳ — báo cáo sẽ ghi "Không".'))))),
      h('h4', {}, 'Thêm cuộc kiểm tra'),
      h('div', { class: 'hang' }, Object.values(moi), moiKH, moiTGKH, h('button', { class: 'chinh', onclick: async () => {
        const du = Object.fromEntries(Object.entries(moi).map(([kk, x]) => [kk, x.value || null])); du.kh_id = moiKH.value || null; du.thoi_gian_ke_hoach = moiTGKH.value || null;
        if (await ghi('luu_cuoc_kiem_tra', { p_id: null, p_du_lieu: du }, true)) { ctx.thongBao('Đã thêm cuộc kiểm tra.'); ve(); }
      } }, '+ Thêm')),
      dsHien.length ? h('p', { class: 'nhat' }, `Ví dụ ô "thời gian thực hiện" trong báo cáo: ${thoiGianThucHien(dsHien[0])}`) : null);
  };

  // ---------- Đề cương tiếp công dân ----------
  const dungTiepDan = (d) => {
    const k = ky();
    const m1 = mucKy(d.phuLucKy, k, 'tiep_cong_dan'), m2 = mucKy(d.phuLucKy, k, 'tiep_nhan_don');
    const t1 = h('textarea', { 'aria-label': 'Công tác tiếp công dân', placeholder: 'Không.', rows: 4 }); t1.value = m1?.noi_dung ?? '';
    const so = o('number', m2?.so ?? '', 'Số đơn', '7em'); so.min = 0;
    const t2 = h('textarea', { 'aria-label': 'Chi tiết xử lý đơn', placeholder: 'Không.', rows: 5 }); t2.value = m2?.noi_dung ?? '';
    return h('div', { class: 'the' },
      h('h3', {}, `Đề cương tiếp công dân, giải quyết khiếu nại, tố cáo · ${k.nhan}`),
      h('p', { class: 'nhat' }, 'Để trống mục nào thì báo cáo ghi "Không." ở mục đó. Số đơn để trống hoặc 0 → "không tiếp nhận đơn phản ánh nào".'),
      h('label', { class: 'o' }, '1. Công tác tiếp công dân', t1),
      h('label', { class: 'o' }, '2. Số đơn phản ánh tiếp nhận trong kỳ', so),
      h('label', { class: 'o' }, 'Chi tiết phân loại, xử lý đơn', t2),
      h('div', { class: 'hang' },
        h('button', { class: 'chinh', onclick: async () => {
          const a = await ghi('luu_phu_luc_ky', { p_ky_tu: k.tu, p_ky_den: k.den, p_muc: 'tiep_cong_dan', p_so: null, p_noi_dung: t1.value }, true);
          const b = a && await ghi('luu_phu_luc_ky', { p_ky_tu: k.tu, p_ky_den: k.den, p_muc: 'tiep_nhan_don', p_so: so.value === '' ? null : Number(so.value), p_noi_dung: t2.value }, true);
          if (a && b) { ctx.thongBao('Đã lưu đề cương.'); ve(); }
        } }, 'Lưu đề cương'),
        h('button', { onclick: async () => {
          const kt = kyThang(thang === 1 ? nam - 1 : nam, thang === 1 ? 12 : thang - 1);
          if (!mucKy(d.phuLucKy, kt, 'tiep_cong_dan') && !mucKy(d.phuLucKy, kt, 'tiep_nhan_don')) { ctx.thongBao(`Kỳ trước (${kt.nhan}) chưa có đề cương để chép.`, 'loi'); return; }
          if (await ghi('chep_phu_luc_ky', { p_tu_nguon: kt.tu, p_den_nguon: kt.den, p_tu_dich: k.tu, p_den_dich: k.den }, true)) { ctx.thongBao('Đã chép từ kỳ trước (mục nào kỳ này đã có thì giữ nguyên).'); ve(); }
        } }, 'Chép từ kỳ trước')));
  };

  const thanhChon = () => {
    const namO = h('input', { type: 'number', value: nam, min: 2020, max: 2100, style: 'width:90px', 'aria-label': 'Năm', onchange: (e) => { nam = Number(e.target.value) || nam; ve(); } });
    const thangO = h('select', { 'aria-label': 'Tháng', onchange: (e) => { thang = Number(e.target.value); ve(); } }, Array.from({ length: 12 }, (_, i) => h('option', { value: i + 1, selected: i + 1 === thang }, `Tháng ${i + 1}`)));
    const tabNut = (ma, nhan) => h('button', { type: 'button', class: tab === ma ? 'chinh' : '', onclick: () => { tab = ma; ve(); } }, nhan);
    return h('div', { class: 'hang' }, tabNut('pl1', 'Phụ lục 1 — Kế hoạch'), tabNut('pl2', 'Phụ lục 2 — Đã thực hiện'), tabNut('td', 'Đề cương tiếp công dân'),
      h('label', { class: 'o' }, 'Năm', namO), tab === 'pl1' ? null : h('label', { class: 'o' }, 'Kỳ (từ ngày 10 tháng trước → 09)', thangO));
  };

  const ve = async () => {
    const d = await tai();
    dat(khung, thanhChon(), tab === 'pl1' ? dungPL1(d) : tab === 'pl2' ? dungPL2(d) : dungTiepDan(d));
  };

  main.append(
    h('div', { class: 'dau-man' }, dauTrang('Báo cáo định kỳ · Gửi Cục Hàng không Việt Nam', 'Phụ lục báo cáo tháng', 'Nhập bảng Phụ lục 1, Phụ lục 2 và đề cương tiếp công dân. Báo cáo Word lấy đúng số dòng từ đây.')),
    khung);
  await ve();
}
