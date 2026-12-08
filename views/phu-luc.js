// XP-R5-2/R5-3 — Phụ lục báo cáo tháng: Phụ lục 1 (kế hoạch kiểm tra), Phụ lục 2 (cuộc kiểm tra đã thực hiện), Đề cương tiếp công dân.
// ĐƠN VỊ nhập phần của mình (RLS chỉ cho thấy dòng của đơn vị) rồi bấm "Gửi phụ lục kỳ này"; người duyệt (chị Quỳnh) thấy tất cả, nhập hộ, trả lại, ghép đề cương.
// Ghi qua hàm SECURITY DEFINER; "xoá" = đánh dấu huỷ kèm lý do; kỳ đã khoá thì phải xác nhận "sửa kỳ đã chốt".
import { h, dat, ngayVN, gioVN, dauTrang } from '../dom.js';
import { kyThang } from '../bao-cao/ky.js';
import { demCuocKiemTra } from '../bao-cao/so-cuoc.js';
import { mucKy, mucKyCacDonVi, tongSoDon, ghepChuDeCuong, thoiGianThucHien } from '../bao-cao/ngoai-bang.js';
import { thuTuDonVi } from '../don-vi-ra-qd.js';
import { bieuTuong } from '../dom.js';

const TT_KH = [['du_thao', 'Dự thảo'], ['da_phe_duyet', 'Đã phê duyệt'], ['huy', 'Huỷ']];
const NHAN_TD = { chua_nhap: 'Chưa nhập', dang_nhap: 'Đang nhập', da_gui: 'Đã gửi', tra_lai: 'Trả lại' };
const nhanKH = (r) => `${String(r.noi_dung).slice(0, 60)}${r.thoi_gian_du_kien ? ` — ${r.thoi_gian_du_kien}` : ''}`;
const theoThuTu = (a, b) => thuTuDonVi(a.don_vi) - thuTuDonVi(b.don_vi) || (a.thu_tu ?? 0) - (b.thu_tu ?? 0);

export async function hien(ctx, main) {
  const laDuyet = ctx.nguoi.vai !== 'nguoi_nhap';
  const homNay = new Date();
  let nam = homNay.getFullYear();
  let thang = homNay.getDate() >= 10 ? homNay.getMonth() + 1 : homNay.getMonth() || 12;
  let tab = 'pl1';
  let donViChon = laDuyet ? '' : ctx.nguoi.don_vi;   // người duyệt: '' = xem tất cả / nhập chung; chọn đơn vị = nhập hộ đơn vị đó
  const khung = h('div', {});

  const ky = () => kyThang(nam, thang);
  const tai = async () => ({
    kh: (await ctx.api.lay('kh_kiem_tra')).sort(theoThuTu),
    cuoc: (await ctx.api.lay('cuoc_kiem_tra')).sort(theoThuTu),
    phuLucKy: await ctx.api.lay('phu_luc_ky'),
    gui: await ctx.api.lay('phu_luc_gui'),
    donVi: await ctx.api.lay('don_vi'),
  });
  const cua = (d) => (laDuyet && !donViChon ? d : d.filter((r) => r.don_vi === donViChon));   // dòng đang hiển thị
  const dvGhi = () => (laDuyet && donViChon ? donViChon : null);                               // đơn vị gửi kèm khi ghi (đơn vị tự nhập: hàm tự lấy)

  /** Gọi hàm ghi; kỳ đã khoá thì hỏi xác nhận rồi gọi lại với cờ "sửa kỳ đã chốt". Trả true nếu ghi được. */
  const ghi = async (ten, args, coCoKhoa) => {
    try { await ctx.api.rpc(ten, args); return true; } catch (e) {
      if (!laDuyet && /đã khoá/.test(e.message || '')) { ctx.thongBao('Kỳ này đã khoá — liên hệ chị Quỳnh (người duyệt) để được mở khoá hoặc sửa hộ.', 'loi'); return false; }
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
  const cotDV = (r) => h('td', { class: 'ma' }, r.don_vi || '—');

  // ---------- Gửi / trả lại ----------
  const guiCua = (d, k) => d.gui.find((g) => String(g.ky_tu).slice(0, 10) === k.tu && String(g.ky_den).slice(0, 10) === k.den && g.don_vi === (laDuyet ? donViChon : ctx.nguoi.don_vi)) || null;
  const khungGui = (d, k) => {
    if (laDuyet && !donViChon) return null;
    const g = guiCua(d, k);
    const daGui = g?.trang_thai === 'da_gui';
    return h('div', { class: `hop ${daGui ? 'ok' : g?.trang_thai === 'tra_lai' ? 'cb' : ''}` },
      h('strong', {}, daGui ? `Đã gửi phụ lục ${k.nhan}` : g?.trang_thai === 'tra_lai' ? `Phụ lục ${k.nhan} bị trả lại` : `Phụ lục ${k.nhan}: chưa gửi`),
      daGui ? ` (${gioVN(g.gui_luc)}) — muốn sửa phải chờ người duyệt trả lại.` : null,
      g?.trang_thai === 'tra_lai' ? ` Lý do: ${g.ly_do_tra}. Sửa xong bấm gửi lại.` : null,
      !daGui ? h('button', { class: 'chinh nho', style: 'margin-left:10px', onclick: async () => {
        if (!(await ctx.xacNhan('Gửi phụ lục kỳ này?', `Gửi Phụ lục 2 và đề cương ${k.nhan} cho người duyệt tổng hợp. Sau khi gửi bạn không sửa được cho đến khi được trả lại.`, 'Gửi'))) return;
        if (await ghi('gui_phu_luc', { p_ky_tu: k.tu, p_ky_den: k.den, p_don_vi: dvGhi() })) { ctx.thongBao('Đã gửi phụ lục kỳ này.'); ve(); }
      } }, 'Gửi phụ lục kỳ này') : null);
  };
  /** Đơn vị đã gửi → khoá ô nhập của kỳ (hàm cũng chặn ở máy chủ). Người duyệt không bị khoá. */
  const ganKhoa = (el, d, k) => {
    if (laDuyet || guiCua(d, k)?.trang_thai !== 'da_gui') return el;
    el.querySelectorAll('input, select, textarea, button').forEach((x) => { x.disabled = true; });
    return el;
  };

  // ---------- Phụ lục 1 ----------
  const dungPL1 = (d) => {
    const ds = cua(d.kh).filter((r) => Number(r.nam) === nam);
    const dsHien = ds.filter((r) => r.trang_thai !== 'huy');
    const moi = { noi_dung: o('text', '', 'Nội dung kiểm tra'), doi_tuong: o('text', '', 'Đối tượng'), thoi_gian_du_kien: o('text', '', 'Thời gian dự kiến thực hiện'), ghi_chu: o('text', '', 'Ghi chú') };
    const dong = (r) => {
      const huy = r.trang_thai === 'huy';
      const daPD = !laDuyet && r.trang_thai === 'da_phe_duyet';   // đơn vị không sửa/huỷ dòng đã phê duyệt
      const i = dsHien.indexOf(r);
      const e = { noi_dung: o('text', r.noi_dung, 'Nội dung'), doi_tuong: o('text', r.doi_tuong, 'Đối tượng'), thoi_gian_du_kien: o('text', r.thoi_gian_du_kien, 'Thời gian dự kiến'), ghi_chu: o('text', r.ghi_chu, 'Ghi chú') };
      const tt = h('select', { 'aria-label': 'Trạng thái' }, TT_KH.filter((x) => x[0] !== 'huy' || huy).map(([m, t]) => h('option', { value: m, selected: m === r.trang_thai }, t)));
      const ngayPD = o('date', r.ngay_phe_duyet, 'Ngày phê duyệt', '9.5em');
      const dvct = h('select', { 'aria-label': 'Đơn vị chủ trì' }, h('option', { value: '' }, '— đơn vị chủ trì —'), d.donVi.map((x) => h('option', { value: x.ma, selected: x.ma === r.don_vi_chu_tri }, x.ma)));
      const capNhatNgay = () => { ngayPD.style.display = tt.value === 'da_phe_duyet' ? '' : 'none'; };
      tt.addEventListener('change', capNhatNgay); capNhatNgay();
      if (huy || daPD) [...Object.values(e), tt, ngayPD, dvct].forEach((x) => { x.disabled = true; });
      return h('tr', { class: huy ? 'da-huy' : '' }, h('td', {}, huy ? '–' : i + 1), laDuyet ? cotDV(r) : null,
        ...Object.values(e).map((x) => h('td', {}, x)), h('td', {}, dvct),
        h('td', {}, laDuyet ? [tt, ngayPD] : h('span', { class: 'nhat' }, daPD ? 'Đã phê duyệt' : 'Dự thảo')),
        h('td', { class: 'hang' }, huy ? h('span', { class: 'nhat' }, `Đã huỷ: ${r.ly_do_huy}`) : daPD ? h('span', { class: 'nhat' }, 'Chỉ người duyệt sửa') : [
          h('button', { class: 'nho', onclick: async () => {
            const du = Object.fromEntries(Object.entries(e).map(([k, x]) => [k, x.value]));
            du.don_vi_chu_tri = dvct.value || null;
            if (laDuyet) { du.trang_thai = tt.value; du.ngay_phe_duyet = tt.value === 'da_phe_duyet' ? ngayPD.value || null : null; }   // đơn vị chỉ đề xuất (dự thảo)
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
      h('h3', {}, `Phụ lục 1 — Dự thảo kế hoạch kiểm tra năm ${nam}${!laDuyet ? ` · ${ctx.nguoi.don_vi}` : ''}`),
      h('p', { class: 'nhat' }, laDuyet ? 'Báo cáo gộp dòng của mọi đơn vị (DAD trước, rồi các đại diện); cột Ghi chú tự ghi mã đơn vị. Dòng huỷ không đưa vào báo cáo.' : 'Kế hoạch kiểm tra đề xuất của đơn vị mình. Người duyệt gộp các đơn vị thành Phụ lục 1 gửi Cục. Dòng huỷ không đưa vào báo cáo.'),
      h('div', { class: 'cuon' }, h('table', {},
        h('thead', {}, h('tr', {}, ['TT', laDuyet ? 'Đơn vị' : null, 'Nội dung kiểm tra', 'Đối tượng', 'Thời gian dự kiến', 'Ghi chú', 'Đơn vị chủ trì', 'Trạng thái', ''].filter((t) => t !== null).map((t) => h('th', {}, t)))),
        h('tbody', {}, ds.length ? ds.map(dong) : h('tr', {}, h('td', { colspan: 9, class: 'nhat' }, 'Chưa có dòng nào — báo cáo sẽ ghi "Không".'))))),
      h('h4', {}, laDuyet && donViChon ? `Thêm dòng cho ${donViChon}` : laDuyet ? 'Thêm dòng chung (không gắn đơn vị)' : 'Thêm dòng'),
      h('div', { class: 'hang' }, Object.values(moi), h('button', { class: 'chinh', onclick: async () => {
        const du = Object.fromEntries(Object.entries(moi).map(([k, x]) => [k, x.value])); du.nam = nam;
        if (dvGhi()) du.don_vi = dvGhi();
        if (await ghi('luu_kh_kiem_tra', { p_id: null, p_du_lieu: du })) { ctx.thongBao('Đã thêm dòng.'); ve(); }
      } }, '+ Thêm')));
  };

  // ---------- Phụ lục 2 ----------
  const dungPL2 = (d) => {
    const k = ky();
    const dsKyNay = cua(d.cuoc).filter((c) => String(c.ngay_bat_dau).slice(0, 10) >= k.tu && String(c.ngay_bat_dau).slice(0, 10) <= k.den);
    const dsHien = dsKyNay.filter((c) => c.trang_thai !== 'huy');
    const khNam = cua(d.kh).filter((r) => r.trang_thai !== 'huy' && Number(r.nam) === Number(k.den.slice(0, 4)));
    const dem = demCuocKiemTra(d.cuoc, k, { ghiDe: laDuyet ? mucKy(d.phuLucKy, k, 'so_cuoc_kiem_tra')?.so : null });
    const selKH = (cur) => h('select', { 'aria-label': 'Liên kết kế hoạch', style: 'max-width:16em' }, h('option', { value: '' }, '— không liên kết —'), khNam.map((r) => h('option', { value: r.id, selected: r.id === cur }, nhanKH(r))));
    const moi = { noi_dung: o('text', '', 'Nội dung cuộc kiểm tra'), doi_tuong: o('text', '', 'Đối tượng kiểm tra'), ngay_bat_dau: o('date', '', 'Ngày bắt đầu', '9.5em'), ngay_ket_thuc: o('date', '', 'Ngày kết thúc', '9.5em'), ghi_chu: o('text', '', 'Ghi chú') };
    const moiKH = selKH(null); const moiTGKH = o('text', '', 'Thời gian theo kế hoạch (để trống = lấy từ kế hoạch)');
    const dong = (r) => {
      const huy = r.trang_thai === 'huy';
      const i = dsHien.indexOf(r);
      const e = { noi_dung: o('text', r.noi_dung, 'Nội dung'), doi_tuong: o('text', r.doi_tuong, 'Đối tượng'), ngay_bat_dau: o('date', r.ngay_bat_dau, 'Bắt đầu', '9.5em'), ngay_ket_thuc: o('date', r.ngay_ket_thuc, 'Kết thúc', '9.5em'), ghi_chu: o('text', r.ghi_chu, 'Ghi chú') };
      const kh = selKH(r.kh_id); const tg = o('text', r.thoi_gian_ke_hoach, 'Thời gian theo kế hoạch');
      if (huy) [...Object.values(e), kh, tg].forEach((x) => { x.disabled = true; });
      return h('tr', { class: huy ? 'da-huy' : '' }, h('td', {}, huy ? '–' : i + 1), laDuyet ? cotDV(r) : null,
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
    return ganKhoa(h('div', {},
      khungGui(d, k),
      h('div', { class: 'the' },
        h('h3', {}, `Phụ lục 2 — Cuộc kiểm tra đã thực hiện · ${k.nhan}${!laDuyet ? ` · ${ctx.nguoi.don_vi}` : ''}`),
        h('p', { class: 'nhat' }, `Kỳ ${ngayVN(k.tu)} → ${ngayVN(k.den)}. Báo cáo lấy cuộc có NGÀY BẮT ĐẦU trong kỳ (kể cả ngày đầu/cuối kỳ); cuộc huỷ không tính. Chọn "liên kết kế hoạch" thì cột "thời gian theo kế hoạch được phê duyệt" tự lấy từ Phụ lục 1.`),
        h('div', { class: 'hop ok' }, h('strong', {}, `${laDuyet ? 'Số cuộc kiểm tra trong kỳ (mọi đơn vị)' : 'Số cuộc kiểm tra của đơn vị trong kỳ'}: ${dem.so}`), dem.ghi_de ? ` (đã nhập tay; hệ đếm được ${dem.tu_dong})` : ' (hệ tự đếm)'),
        laDuyet ? h('div', { class: 'hang' }, h('label', { class: 'o' }, 'Nhập tay số cuộc tổng hợp (để trống = tự đếm)', soGhiDe), h('button', { onclick: async () => {
          const so = soGhiDe.value === '' ? null : Number(soGhiDe.value);
          if (await ghi('luu_phu_luc_ky', { p_ky_tu: k.tu, p_ky_den: k.den, p_muc: 'so_cuoc_kiem_tra', p_so: so, p_noi_dung: null }, true)) { ctx.thongBao('Đã lưu số cuộc kiểm tra.'); ve(); }
        } }, 'Lưu số cuộc')) : null,
        h('div', { class: 'cuon' }, h('table', {},
          h('thead', {}, h('tr', {}, ['TT', laDuyet ? 'Đơn vị' : null, 'Nội dung cuộc kiểm tra', 'Đối tượng kiểm tra', 'Thời gian thực hiện (bắt đầu – kết thúc)', 'Thời gian theo kế hoạch', 'Ghi chú', ''].filter((t) => t !== null).map((t) => h('th', {}, t)))),
          h('tbody', {}, dsKyNay.length ? dsKyNay.map(dong) : h('tr', {}, h('td', { colspan: 8, class: 'nhat' }, 'Chưa có cuộc nào trong kỳ — báo cáo sẽ ghi "Không".'))))),
        h('h4', {}, laDuyet && donViChon ? `Thêm cuộc kiểm tra cho ${donViChon}` : laDuyet ? 'Thêm cuộc kiểm tra chung (không gắn đơn vị)' : 'Thêm cuộc kiểm tra'),
        h('div', { class: 'hang' }, Object.values(moi), moiKH, moiTGKH, h('button', { class: 'chinh', onclick: async () => {
          const du = Object.fromEntries(Object.entries(moi).map(([kk, x]) => [kk, x.value || null])); du.kh_id = moiKH.value || null; du.thoi_gian_ke_hoach = moiTGKH.value || null;
          if (dvGhi()) du.don_vi = dvGhi();
          if (await ghi('luu_cuoc_kiem_tra', { p_id: null, p_du_lieu: du }, true)) { ctx.thongBao('Đã thêm cuộc kiểm tra.'); ve(); }
        } }, '+ Thêm')),
        dsHien.length ? h('p', { class: 'nhat' }, `Ví dụ ô "thời gian thực hiện" trong báo cáo: ${thoiGianThucHien(dsHien[0])}`) : null)), d, k);
  };

  // ---------- Đề cương tiếp công dân ----------
  const chepKyTruoc = (d, k) => h('button', { onclick: async () => {
    const kt = kyThang(thang === 1 ? nam - 1 : nam, thang === 1 ? 12 : thang - 1);
    const dv = dvGhi();
    if (!mucKy(d.phuLucKy, kt, 'tiep_cong_dan', dv) && !mucKy(d.phuLucKy, kt, 'tiep_nhan_don', dv)) { ctx.thongBao(`Kỳ trước (${kt.nhan}) chưa có đề cương để chép.`, 'loi'); return; }
    if (await ghi('chep_phu_luc_ky', { p_tu_nguon: kt.tu, p_den_nguon: kt.den, p_tu_dich: k.tu, p_den_dich: k.den, p_don_vi: dv }, true)) { ctx.thongBao('Đã chép từ kỳ trước (mục nào kỳ này đã có thì giữ nguyên).'); ve(); }
  } }, 'Chép từ kỳ trước');

  const dungTiepDan = (d) => {
    const k = ky();
    const tongHop = laDuyet && !donViChon;   // người duyệt chưa chọn đơn vị → soạn BẢN TỔNG HỢP gửi Cục
    const dv = tongHop ? null : (laDuyet ? donViChon : ctx.nguoi.don_vi);
    const m1 = mucKy(d.phuLucKy, k, 'tiep_cong_dan', dv), m2 = mucKy(d.phuLucKy, k, 'tiep_nhan_don', dv);
    const t1 = h('textarea', { 'aria-label': 'Công tác tiếp công dân', placeholder: 'Không.', rows: 4 }); t1.value = m1?.noi_dung ?? '';
    const so = o('number', m2?.so ?? '', tongHop ? 'Để trống = cộng các đơn vị' : 'Số đơn', tongHop ? '14em' : '7em'); so.min = 0;
    const t2 = h('textarea', { 'aria-label': 'Chi tiết xử lý đơn', placeholder: 'Không.', rows: 5 }); t2.value = m2?.noi_dung ?? '';
    const luu = async () => {
      const dvArg = tongHop ? null : dvGhi();
      const a = await ghi('luu_phu_luc_ky', { p_ky_tu: k.tu, p_ky_den: k.den, p_muc: 'tiep_cong_dan', p_so: null, p_noi_dung: t1.value, p_don_vi: dvArg }, true);
      const b = a && await ghi('luu_phu_luc_ky', { p_ky_tu: k.tu, p_ky_den: k.den, p_muc: 'tiep_nhan_don', p_so: so.value === '' ? null : Number(so.value), p_noi_dung: t2.value, p_don_vi: dvArg }, true);
      if (a && b) { ctx.thongBao(tongHop ? 'Đã lưu bản tổng hợp.' : 'Đã lưu đề cương.'); ve(); }
    };
    const tongSo = tongSoDon(d.phuLucKy, k);
    const cacDV = h('div', { class: 'cuon' }, h('table', {},
      h('thead', {}, h('tr', {}, ['Đơn vị', '1. Công tác tiếp công dân', 'Số đơn', 'Chi tiết xử lý đơn'].map((t) => h('th', {}, t)))),
      h('tbody', {}, [...new Set([...mucKyCacDonVi(d.phuLucKy, k, 'tiep_cong_dan'), ...mucKyCacDonVi(d.phuLucKy, k, 'tiep_nhan_don')].map((r) => r.don_vi))].sort((a, b) => thuTuDonVi(a) - thuTuDonVi(b)).map((u) => h('tr', {},
        h('td', { class: 'ma' }, u), h('td', {}, mucKy(d.phuLucKy, k, 'tiep_cong_dan', u)?.noi_dung ?? ''), h('td', { class: 'so' }, mucKy(d.phuLucKy, k, 'tiep_nhan_don', u)?.so ?? ''), h('td', {}, mucKy(d.phuLucKy, k, 'tiep_nhan_don', u)?.noi_dung ?? ''))))));
    return ganKhoa(h('div', {},
      khungGui(d, k),
      h('div', { class: 'the' },
        h('h3', {}, tongHop ? `Đề cương tiếp công dân — BẢN TỔNG HỢP gửi Cục · ${k.nhan}` : `Đề cương tiếp công dân · ${dv} · ${k.nhan}`),
        h('p', { class: 'nhat' }, tongHop ? 'Word dùng bản tổng hợp này (để trống = "Không."). Số đơn trong báo cáo = cộng số đơn các đơn vị, trừ khi bạn nhập số khác vào ô số đơn.' : 'Để trống mục nào thì ghi "Không." ở mục đó. Số đơn 0 hoặc để trống = không tiếp nhận đơn nào.'),
        tongHop ? h('div', {}, h('p', { class: 'nhat' }, `Các đơn vị đã nhập (cộng số đơn: ${tongSo}):`), cacDV) : null,
        h('label', { class: 'o' }, '1. Công tác tiếp công dân', t1),
        h('label', { class: 'o' }, '2. Số đơn phản ánh tiếp nhận trong kỳ', so),
        h('label', { class: 'o' }, 'Chi tiết phân loại, xử lý đơn', t2),
        h('div', { class: 'hang' },
          h('button', { class: 'chinh', onclick: luu }, tongHop ? 'Lưu bản tổng hợp' : 'Lưu đề cương'),
          tongHop ? h('button', { onclick: async () => {
            try {
              let kq = await ctx.api.rpc('ghep_de_cuong_phu_luc', { p_ky_tu: k.tu, p_ky_den: k.den });
              if (typeof kq === 'string') kq = JSON.parse(kq);
              t1.value = kq?.tiep_cong_dan || ghepChuDeCuong(d.phuLucKy, k, 'tiep_cong_dan'); t2.value = kq?.tiep_nhan_don || ghepChuDeCuong(d.phuLucKy, k, 'tiep_nhan_don');
              ctx.thongBao('Đã ghép từ các đơn vị — xem lại rồi bấm "Lưu bản tổng hợp".');
            } catch (e) { ctx.thongBao(e.message || String(e), 'loi'); }
          } }, 'Ghép từ các đơn vị') : null,
          chepKyTruoc(d, k)))), d, k);
  };

  // ---------- Theo dõi nộp (người duyệt) ----------
  const dungTheoDoi = async () => {
    const k = ky();
    let ds = [];
    try { ds = await ctx.api.rpc('phu_luc_tien_do', { p_ky_tu: k.tu, p_ky_den: k.den }); if (typeof ds === 'string') ds = JSON.parse(ds); } catch (e) { ctx.thongBao(e.message || String(e), 'loi'); }
    ds = Array.isArray(ds) ? ds : [];
    const chua = ds.filter((x) => x.trang_thai !== 'da_gui');
    return h('div', { class: 'the' },
      h('h3', {}, `Theo dõi nộp phụ lục · ${k.nhan}`),
      chua.length ? h('div', { class: 'hop cb' }, `Chưa gửi: ${chua.map((x) => x.don_vi).join(', ')}.`) : h('div', { class: 'hop ok' }, 'Mọi đơn vị đã gửi phụ lục kỳ này.'),
      h('div', { class: 'cuon' }, h('table', {},
        h('thead', {}, h('tr', {}, ['Đơn vị', 'Trạng thái', 'PL1 (dòng)', 'PL2 (cuộc)', 'Đề cương', 'Ghi chú', ''].map((t) => h('th', {}, t)))),
        h('tbody', {}, ds.map((x) => h('tr', {},
          h('td', { class: 'ma' }, x.don_vi), h('td', {}, h('span', { class: `nhan${x.trang_thai === 'da_gui' ? '' : ' cho'}` }, NHAN_TD[x.trang_thai] || x.trang_thai)),
          h('td', { class: 'so' }, x.so_pl1), h('td', { class: 'so' }, x.so_pl2), h('td', {}, x.co_de_cuong ? 'Có' : '—'),
          h('td', {}, x.trang_thai === 'tra_lai' ? `Trả lại: ${x.ly_do_tra}` : x.gui_luc ? `Gửi ${gioVN(x.gui_luc)}` : ''),
          h('td', { class: 'hang' },
            h('button', { class: 'nho', onclick: () => { donViChon = x.don_vi; tab = 'pl2'; ve(); } }, 'Xem / nhập hộ'),
            x.trang_thai === 'da_gui' ? h('button', { class: 'nho nguy', onclick: async () => {
              const ly = await ctx.hoiLyDo(`Trả lại phụ lục ${x.don_vi}`, 'Cần sửa gì? (đơn vị sẽ thấy lý do này)'); if (!ly) return;
              if (await ghi('tra_lai_phu_luc', { p_ky_tu: k.tu, p_ky_den: k.den, p_don_vi: x.don_vi, p_ly_do: ly })) { ctx.thongBao(`Đã trả lại ${x.don_vi}.`); ve(); }
            } }, 'Trả lại') : null)))))));
  };

  const thanhChon = (d) => {
    const namO = h('input', { type: 'number', value: nam, min: 2020, max: 2100, style: 'width:90px', 'aria-label': 'Năm', onchange: (e) => { nam = Number(e.target.value) || nam; ve(); } });
    const thangO = h('select', { 'aria-label': 'Tháng', onchange: (e) => { thang = Number(e.target.value); ve(); } }, Array.from({ length: 12 }, (_, i) => h('option', { value: i + 1, selected: i + 1 === thang }, `Tháng ${i + 1}`)));
    const dvO = laDuyet ? h('select', { 'aria-label': 'Đơn vị', onchange: (e) => { donViChon = e.target.value; ve(); } },
      h('option', { value: '' }, 'Tất cả đơn vị / bản tổng hợp'), d.donVi.slice().sort((a, b) => thuTuDonVi(a.ma) - thuTuDonVi(b.ma)).map((x) => h('option', { value: x.ma, selected: x.ma === donViChon }, `${x.ma} — nhập hộ`))) : null;
    const tabNut = (ma, nhan) => h('button', { type: 'button', class: tab === ma ? 'chinh' : '', onclick: () => { tab = ma; ve(); } }, nhan);
    return h('div', { class: 'hang' }, tabNut('pl1', 'Phụ lục 1 — Kế hoạch'), tabNut('pl2', 'Phụ lục 2 — Đã thực hiện'), tabNut('td', 'Đề cương tiếp công dân'), laDuyet ? tabNut('theo_doi', 'Theo dõi nộp') : null,
      dvO ? h('label', { class: 'o' }, 'Đơn vị', dvO) : null, h('label', { class: 'o' }, 'Năm', namO), tab === 'pl1' ? null : h('label', { class: 'o' }, 'Kỳ (từ ngày 10 tháng trước → 09)', thangO));
  };

  const ve = async () => {
    const d = await tai();
    const noi = tab === 'pl1' ? dungPL1(d) : tab === 'pl2' ? dungPL2(d) : tab === 'td' ? dungTiepDan(d) : await dungTheoDoi();
    dat(khung, thanhChon(d), noi);
  };

  // XP-R5-4: thanh nút giống sổ vụ việc — GỘP 1 bộ cho Phụ lục 1 + 2 + đề cương (1 file .xlsx, 3 sheet)
  const hopThem = () => {
    const ht = ctx.hopThoai({
      tieuDe: 'Thêm vào phụ lục', lop: '',
      than: [h('p', {}, 'Bạn muốn thêm gì?'),
        h('div', { class: 'hang' },
          h('button', { class: 'chinh', type: 'button', onclick: () => { ht.dong(); tab = 'pl1'; ve().then(() => document.querySelector('h4')?.scrollIntoView({ block: 'center' })); } }, 'Dòng kế hoạch (PL1)'),
          h('button', { class: 'chinh', type: 'button', onclick: () => { ht.dong(); tab = 'pl2'; ve().then(() => document.querySelector('h4')?.scrollIntoView({ block: 'center' })); } }, 'Cuộc kiểm tra (PL2)'))],
      nut: [h('button', { type: 'button', onclick: () => ht.dong() }, 'Đóng')],
    });
  };
  const thanhFile = h('div', { class: 'thao-tac-dau' },
    h('button', { type: 'button', onclick: async () => (await import('../nhap-phu-luc.js')).taiMauPhuLuc(ky()) }, bieuTuong('tai', 16), 'Tải file mẫu'),
    h('button', { type: 'button', onclick: async () => (await import('../nhap-phu-luc.js')).moNhapPhuLuc(ctx, { nam, thang, laDuyet, donViChon, donVi: (await ctx.api.lay('don_vi')), sauNhap: () => ve() }) }, bieuTuong('nhap', 16), 'Nhập từ file'),
    h('button', { type: 'button', onclick: async () => (await import('../nhap-phu-luc.js')).xuatPhuLuc(ctx, ky(), { laDuyet, donViChon }) }, bieuTuong('tai', 16), 'Xuất Excel'),
    h('button', { class: 'chinh', type: 'button', onclick: hopThem }, '+ Thêm'));

  main.append(
    h('div', { class: 'dau-man' }, dauTrang('Báo cáo định kỳ · Gửi Cục Hàng không Việt Nam', 'Phụ lục tháng',
      laDuyet ? 'Các đơn vị nhập Phụ lục 1, 2 và đề cương rồi gửi; bạn theo dõi, trả lại, ghép đề cương và nhập hộ khi cần. Báo cáo Word lấy đúng số dòng từ đây.'
        : 'Nhập kế hoạch kiểm tra, cuộc kiểm tra đã thực hiện và đề cương tiếp công dân của đơn vị mình, rồi bấm "Gửi phụ lục kỳ này".'), thanhFile),
    khung);
  await ve();
}
