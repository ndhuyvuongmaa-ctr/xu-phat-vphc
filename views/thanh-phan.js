// XP-UI6 — Trang trưng bày KHO THÀNH PHẦN (#/thanh_phan). CHỈ QUẢN TRỊ thấy (app.js: vai ['quan_tri']).
// Mọi ví dụ dùng dữ liệu GIẢ. Mỗi mục ghi tên lớp "tp-*" + màn Stitch gốc; đổi giao diện ở menu tài khoản để xem ngay.
// Danh mục đầy đủ: THANH-PHAN.md. Không đổi hành vi bất kỳ màn nào đang chạy.
import { h, bieuTuong } from '../dom.js';
import { khoiTaoThanhPhan } from '../thanh-phan/tuong-tac.js';

const BT = (t, n = 16) => bieuTuong(t, n);
/** Một mục trưng bày: tiêu đề, danh sách lớp, nguồn Stitch, nội dung ví dụ. */
const muc = (ten, lop, nguon, ...nd) => h('section', { class: 'tp-the', 'data-muc': ten },
  h('div', { class: 'tp-the-dau' }, h('h3', {}, ten), nguon ? h('span', { class: 'tp-chip vien' }, nguon) : null),
  h('div', { class: 'tp-doc-nhat', style: 'margin-bottom:10px' }, 'Lớp: ', lop.split(' ').map((l) => h('code', { class: 'tp-chip mono', style: 'margin:0 3px 3px 0' }, l))),
  ...nd);
const nhom = (...c) => h('div', { class: 'tp-cot' }, ...c);
const chip = (t, l = '') => h('span', { class: `tp-chip ${l}` }, t);
const nut = (t, l = '') => h('button', { type: 'button', class: `tp-nut ${l}` }, t);
const truong = (nhan, ...o) => h('div', { class: 'tp-truong' }, h('div', { class: 'nh-tp' }, nhan), ...o);
const o = (gt, props = {}) => h('div', { class: 'tp-o' }, h('input', { type: 'text', value: gt, ...props }));

// ============================== 1. NỀN TẢNG ==============================
function nenTang() {
  return nhom(
    muc('Nút', 'tp-nut chinh xanh nguy tron lon nho icon tp-nut-nhom', 'mọi màn',
      h('div', { class: 'tp-nut-nhom' }, nut('Nút phụ'), nut('Nút chính', 'chinh'), nut('Xanh phấn', 'xanh'), nut('Nguy hiểm', 'nguy'), nut('Viên thuốc', 'chinh tron'), nut('Nhỏ', 'nho'), h('button', { type: 'button', class: 'tp-nut icon', 'aria-label': 'Tải' }, BT('tai')), h('button', { type: 'button', class: 'tp-nut', disabled: true }, 'Vô hiệu')),
      h('div', { style: 'margin-top:10px' }, nut('Nút lớn toàn chiều ngang', 'chinh lon'))),
    muc('Chip, huy hiệu, nhãn nhỏ', 'tp-chip a b ok cb loi cam cham vien mono chon tp-chip-hang', 'thư viện mẫu, nhật ký, nhập liệu',
      h('div', { class: 'tp-chip-hang' }, chip('Mặc định'), chip('Đang áp dụng', 'ok cham'), chip('Chờ duyệt', 'cb cham'), chip('Khẩn cấp', 'loi cham'), chip('Quy phạm', 'b'), chip('Đổi lịch', 'cam'), chip('Bản v2.5', 'a'), chip('Mẫu 01/BC-CHK', 'vien'), chip('{ma_bien}', 'mono'), chip('Đang chọn', 'chon'))),
    muc('Nhóm chip lọc', 'tp-loc-nhom tp-loc (aria-pressed)', 'thư viện mẫu, danh sách hồ sơ, bảng kanban',
      h('div', { class: 'tp-loc-nhom' }, ['Tất cả|18', 'Biên bản VPHC|4', 'Quyết định xử phạt|5', 'Báo cáo định kỳ|4', 'Thông báo|5'].map((s, i) => { const [t, so] = s.split('|'); return h('button', { type: 'button', class: 'tp-loc', 'aria-pressed': String(i === 0) }, t, h('span', { class: 'so' }, so)); }))),
    muc('Thẻ KPI nhiều màu', 'tp-luoi-kpi tp-kpi (a b ok cb loi trang) .nh-tp .so .ghi-phu', 'tổng quan, thống kê tổng hợp, thư viện mẫu',
      h('div', { class: 'tp-luoi-kpi' },
        h('div', { class: 'tp-kpi a' }, h('span', { class: 'nh-tp' }, 'Hiệu lực sử dụng'), h('span', { class: 'so' }, '18', h('small', {}, 'mẫu phôi')), h('span', { class: 'ghi-phu' }, 'Áp dụng toàn hệ thống')),
        h('div', { class: 'tp-kpi ok' }, h('span', { class: 'nh-tp' }, 'Tiêu chuẩn thể thức'), h('span', { class: 'so' }, '100%'), h('span', { class: 'ghi-phu tang' }, '▲ +12% so với tháng trước')),
        h('div', { class: 'tp-kpi b' }, h('span', { class: 'nh-tp' }, 'Đang cập nhật'), h('span', { class: 'so' }, '04', h('small', {}, 'bản nháp')), h('span', { class: 'ghi-phu' }, 'Thử nghiệm quy trình v2.4')),
        h('div', { class: 'tp-kpi trang' }, h('span', { class: 'nh-tp' }, 'Trích xuất văn bản'), h('span', { class: 'so' }, '28.450', h('small', {}, 'lượt')), h('span', { class: 'ghi-phu giam' }, '▼ −3% so với kỳ trước')))),
    muc('Thanh tiến độ (1–2 màu) + chữ chú thích', 'tp-tien-do (i hai ba) day tp-tien-do-chu', 'tổng quan, hòa trộn hoàn tác',
      h('div', { class: 'tp-tien-do' }, h('i', { style: 'width:72%' })), h('div', { class: 'tp-tien-do-chu' }, h('span', {}, 'Mục tiêu 90%'), h('span', {}, '72%')),
      h('div', { class: 'tp-tien-do day', style: 'margin-top:12px' }, h('i', { style: 'width:40%' }), h('i', { class: 'hai', style: 'width:35%' }), h('i', { class: 'ba', style: 'width:10%' }))),
    muc('Đầu trang: đường dẫn + tiêu đề + huy hiệu + nút', 'tp-trang-dau tp-duong-dan (ngan hien-tai) mo-ta hang-nut', 'mọi màn cài đặt',
      h('div', { class: 'tp-trang-dau' },
        h('div', { class: 'tp-duong-dan' }, h('a', { href: '#/tong_quan' }, 'Trang chủ'), h('a', { class: 'ngan', href: '#/thanh_phan' }, 'Cài đặt'), h('span', { class: 'ngan hien-tai' }, 'Mẫu phôi văn bản')),
        h('h2', {}, 'Thư viện mẫu phôi văn bản hành chính'),
        h('p', { class: 'mo-ta' }, 'Quản lý, biên tập và chuẩn hóa phôi biểu mẫu theo thể thức văn bản hành chính.'),
        h('div', { class: 'hang-nut' }, chip('Chuẩn NĐ 30/2020', 'b'), chip('Ký số hợp lệ', 'ok cham'), nut('Tải phôi lên'), nut('+ Tạo mẫu mới', 'chinh tron')))),
    muc('Tab viên thuốc / phân đoạn / công tắc', 'tp-tab (aria-selected) tp-doan (aria-pressed) tp-cong-tac tp-gat (aria-checked)', 'cấu hình, thư viện mẫu, xuất PDF',
      h('div', { class: 'tp-tab' }, ['Trường dữ liệu báo cáo', 'Mẫu phôi văn bản', 'Chữ ký số', 'Nhật ký cấu hình'].map((t, i) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(i === 1), 'data-tab': `t${i}` }, t, i === 3 ? h('span', { class: 'moi' }, 'Mới') : null))),
      h('div', { style: 'margin:12px 0' }, h('div', { class: 'tp-doan' }, ['Song song', 'Chồng lớp', 'Chỉ thay đổi'].map((t, i) => h('button', { type: 'button', 'aria-pressed': String(i === 1) }, t)))),
      h('div', { class: 'tp-cong-tac' }, h('div', { class: 'chu' }, 'Hiển thị dấu đỏ cơ quan', h('small', {}, 'Mộc tròn theo thể thức')), h('button', { type: 'button', class: 'tp-gat', role: 'switch', 'aria-checked': 'true', 'aria-label': 'Hiển thị dấu đỏ' }))),
    muc('Hộp thông báo / danh sách khoá–giá trị / danh sách kiểm', 'tp-hop (ok cb loi) tp-kv tp-kiem (chua loi)', 'hoàn tác, xác nhận, PDF',
      h('div', { class: 'tp-luoi-2' },
        nhom(h('div', { class: 'tp-hop' }, h('span', { class: 'dau-tp' }, 'i'), h('div', {}, h('b', {}, 'Lưu ý chuẩn thể thức'), 'Mọi mẫu xuất ra dùng font Times New Roman 13–14pt.')),
          h('div', { class: 'tp-hop cb' }, h('span', { class: 'dau-tp' }, '!'), h('div', {}, h('b', {}, 'Ảnh hưởng 12 mẫu phôi'), 'Thay đổi lề sẽ áp dụng cho toàn bộ.')),
          h('div', { class: 'tp-hop loi' }, h('span', { class: 'dau-tp' }, '×'), 'Thiếu số tiền phạt bắt buộc.'),
          h('div', { class: 'tp-hop ok' }, h('span', { class: 'dau-tp' }, '✓'), 'Đã lưu cấu hình.')),
        nhom(h('dl', { class: 'tp-kv' }, [['Định dạng', 'PDF/A-1b'], ['Độ phân giải', '300 DPI'], ['Bảo mật', 'Khóa chỉnh sửa']].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))),
          h('ul', { class: 'tp-kiem' }, h('li', {}, h('div', {}, 'Căn lề chuẩn', h('small', {}, 'Trái 30mm · Phải 15mm'))), h('li', { class: 'chua' }, 'Còn 1 biến chưa ánh xạ'), h('li', { class: 'loi' }, 'Thiếu chữ ký số'))))),
    muc('Người, avatar, phím tắt', 'tp-nguoi tp-avatar (a ok) tp-avatar-nhom tp-phim tp-phim-luoi', 'mọi màn',
      h('div', { class: 'tp-nguoi' }, h('span', { class: 'tp-avatar' }, 'HN'), h('div', {}, h('div', { class: 'ten' }, 'Hà Nguyễn (giả)'), h('small', {}, 'Chuyên viên cao cấp')), h('span', { class: 'tp-avatar-nhom' }, h('span', { class: 'tp-avatar a' }, 'MK'), h('span', { class: 'tp-avatar ok' }, 'JR'), h('span', { class: 'tp-avatar' }, '+4'))),
      h('div', { class: 'tp-phim-luoi', style: 'margin-top:10px' }, [['Chèn mã biến', '{'], ['Lưu bản nháp', 'Ctrl+S'], ['In thử phôi', 'Ctrl+P'], ['Toàn màn hình', 'F11']].map(([t, k]) => h('div', {}, t, h('span', { class: 'tp-phim' }, k))))));
}

// ============================== 2. NHẬP LIỆU ==============================
function nhapLieu() {
  return nhom(
    muc('Các bước (stepper)', 'tp-buoc li.xong li.dang .so .chu small', 'nhập liệu vi phạm',
      h('ol', { class: 'tp-buoc', style: 'padding:0;margin:0' },
        [['xong', '1', 'Bước 1', 'Thông tin đối tượng'], ['dang', '2', 'Bước 2', 'Hành vi & hiện trường'], ['', '3', 'Bước 3', 'Biện pháp & mức phạt'], ['', '4', 'Bước 4', 'Xác nhận & ban hành']].map(([c, n, s, t]) => h('li', { class: c }, h('span', { class: 'so' }, n), h('div', { class: 'chu' }, h('small', {}, s), t))))),
    muc('Khối form có dải tiêu đề màu + ô nhập có biểu tượng', 'tp-khoi-form (a b ok) tp-luoi-truong tp-truong tp-o (da-xac-thuc) tp-hau-to tp-tien-to', 'nhập liệu vi phạm',
      h('div', { class: 'tp-khoi-form' }, h('header', {}, h('span', { class: 'tp-bieu-tuong loi' }, BT('nguoi')), h('div', { class: 'gian' }, h('h3', {}, '1. Thông tin cá nhân / tổ chức vi phạm'), h('small', {}, 'Xác thực căn cước theo quy định')), chip('Đã kết nối CSDL', 'ok')),
        h('div', { class: 'than' }, h('div', { class: 'tp-luoi-truong' },
          truong('Họ và tên cá nhân / tên tổ chức *', o('Nguyễn Văn Mẫu (giả)')),
          truong('Số CCCD / Hộ chiếu *', h('div', { class: 'tp-o da-xac-thuc' }, h('input', { type: 'text', value: '0999000000001' }), h('span', { class: 'tp-hau-to' }, 'VN'))),
          truong('Ngày cấp', h('div', { class: 'tp-o' }, h('input', { type: 'date' }))),
          truong('Quốc tịch', h('div', { class: 'tp-o' }, h('select', {}, h('option', {}, 'Việt Nam'), h('option', {}, 'Khác')))),
          h('div', { class: 'tp-truong rong' }, h('div', { class: 'nh-tp' }, 'Địa chỉ', h('span', { class: 'goi-y' }, 'Không bắt buộc')), o('Số 1 đường Mẫu, quận Mẫu (giả)')))))),
    muc('Thẻ chọn (radio-card)', 'tp-the-chon-nhom tp-the-chon (aria-checked) .ten .gia', 'nhập liệu vi phạm (hình thức xử phạt)',
      h('div', { class: 'tp-the-chon-nhom' },
        h('button', { type: 'button', class: 'tp-the-chon', role: 'radio', 'aria-checked': 'true', 'data-gia-tri': 'phat' }, h('span', { class: 'ten' }, 'Phạt tiền tại chính'), h('span', { class: 'gia' }, '3 – 5 triệu'), h('small', {}, 'Mức trung bình đề xuất: 4 triệu')),
        h('button', { type: 'button', class: 'tp-the-chon', role: 'radio', 'aria-checked': 'false', 'data-gia-tri': 'tich' }, h('span', { class: 'ten' }, 'Tịch thu tang vật'), h('span', { class: 'gia' }, 'Không nộp phạt'), h('small', {}, 'Thu hồi thiết bị vi phạm')),
        h('button', { type: 'button', class: 'tp-the-chon', role: 'radio', 'aria-checked': 'false', 'data-gia-tri': 'cam' }, h('span', { class: 'ten' }, 'Cấm bay có thời hạn'), h('span', { class: 'gia' }, '06 tháng'), h('small', {}, 'Đưa vào danh sách blacklist')))),
    muc('Vùng thả tệp', 'tp-tha-tep tp-tep-ds (không đọc nội dung tệp, chỉ hiện tên)', 'nhập liệu vi phạm',
      h('label', { class: 'tp-tha-tep' }, h('span', { class: 'tp-bieu-tuong' }, BT('tai')), h('b', {}, 'Kéo thả ảnh biên bản, tệp vào đây'), h('span', { class: 'tp-doc-nhat' }, 'hoặc bấm để chọn tệp (chỉ minh hoạ — không gửi đi đâu)'), h('input', { type: 'file', multiple: true }), h('div', { class: 'tp-tep-ds' }))),
    muc('Thanh hành động dính đáy', 'tp-thanh-day', 'nhập liệu, hoàn tác, xuất PDF',
      h('div', { class: 'tp-thanh-day' }, h('span', { class: 'tp-doc-nhat' }, 'Hồ sơ tự động đồng bộ khi lưu.'), h('div', { class: 'tp-nut-nhom' }, nut('Hủy bỏ'), nut('Lưu nháp', 'xanh'), nut('Tiếp tục & ban hành →', 'chinh tron')))));
}

// ============================== 3. SOẠN MẪU ==============================
const bienMau = [['Đối tượng vi phạm', [['offender_fullname', ''], ['offender_id_cccd', ''], ['offender_address', '']]], ['Quyết định & chế tài', [['fine_amount_vnd', 'ok'], ['fine_amount_in_words', 'ok'], ['additional_sanction_ban', 'ok']]], ['Ký duyệt & ban hành', [['issuing_authority', 'b'], ['signer_officer_name', 'b'], ['e_signature_qr_stamp', 'b']]]];
function soanMau() {
  const kho = h('div', { class: 'tp-kho-bien' }, bienMau.map(([ten, ds], i) => h('div', { class: 'tp-nhom-bien', 'data-mo': String(i !== 2) }, h('button', { type: 'button', class: 'tp-nhom-dau' }, `${i + 1}. ${ten}`), h('div', { class: 'tp-nhom-than' }, ds.map(([b, m]) => h('span', { class: `tp-bien ${m}`, 'data-bien': b, role: 'button', tabindex: '0' }, `{${b}}`, h('span', { class: 'them' }, '+')))))));
  const trang = h('div', { class: 'tp-trang' },
    h('div', { class: 'tieu-ngu' }, h('div', {}, 'BỘ MẪU VẬN TẢI', h('br'), h('b', {}, 'CỤC HÀNG KHÔNG (giả)')), h('div', {}, h('b', {}, 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM'), h('br'), 'Độc lập – Tự do – Hạnh phúc')),
    h('p', { class: 'nghieng' }, 'Hà Nội, ngày ', h('span', { class: 'bien' }, '{current_day}'), ' tháng ', h('span', { class: 'bien' }, '{current_month}'), ' năm 2026'),
    h('h4', {}, 'Báo cáo tổng hợp tình hình vi phạm hành chính'),
    h('p', { 'data-chen': '' }, 'Kính gửi: ', h('span', { class: 'bien' }, '{recipient_authority}'), '. Trong kỳ báo cáo, đơn vị đã thụ lý ', h('span', { class: 'bien' }, '{total_cases_count}'), ' vụ việc.'),
    h('div', { class: 'khoi-lap' }, h('div', { class: 'nh-tp' }, '{#each violation_records}'), h('table', {}, h('thead', {}, h('tr', {}, ['TT', 'Mã hồ sơ', 'Đối tượng', 'Mức phạt'].map((t) => h('th', {}, t)))), h('tbody', {}, h('tr', {}, h('td', {}, '01'), h('td', {}, h('span', { class: 'bien' }, '{record.code}')), h('td', {}, h('span', { class: 'bien' }, '{record.offender}')), h('td', {}, h('span', { class: 'bien moi' }, '{fine_amount_vnd}'))))), h('div', { class: 'nh-tp' }, '{/each}')),
    h('div', { class: 'chu-ky' }, h('div', {}, h('i', {}, 'Nơi nhận:'), h('br'), '- Cục Hàng không VN (để b/c);', h('br'), '- Lưu: VT.'), h('div', { class: 'phai' }, h('b', {}, 'GIÁM ĐỐC CẢNG VỤ'), h('br'), h('span', { class: 'bien sua' }, '{signer_officer_name}'), h('div', { class: 'tem-so' }, h('span', { class: 'qr' }), h('span', {}, 'CAAV E-SIGN · hợp lệ', h('br'), '{current_datetime}')))),
    h('div', { class: 'so-trang' }, '– Trang 1/2 –'));
  const dt = (nhan, ...c) => h('div', { class: 'tp-truong' }, h('div', { class: 'nh-tp' }, nhan), ...c);
  return nhom(
    muc('Thư viện mẫu: thẻ mẫu + thẻ "tạo mới" + lọc', 'tp-luoi-mau tp-the-mau (dau nho-xem chan hanh-dong) tp-the-tao-moi', 'mẫu phôi văn bản (templates library)',
      h('div', { class: 'tp-luoi-mau' },
        [['Mẫu 01/BC-CHK', 'Đang áp dụng · v2.4', 'ok', 'Báo cáo tổng hợp tình hình vi phạm hành chính định kỳ', 24], ['Mẫu 02/QĐ-XPHC', 'Bắt buộc pháp lý · v3.1', 'loi', 'Quyết định xử phạt vi phạm hành chính lĩnh vực hàng không', 32]].map(([ma, tt, mau, ten, nb]) =>
          h('div', { class: 'tp-the-mau' }, h('div', { class: 'dau-tp' }, chip(ma, 'vien'), chip(tt, mau)), h('h3', {}, ten), h('div', { class: 'nho-xem' }, h('i')), h('div', { class: 'chan' }, h('span', { class: 'tp-chip mono a' }, `{ } ${nb} biến`), h('span', {}, 'Sửa đổi: 05/10/2026')), h('div', { class: 'hanh-dong' }, nut('Xem trước A4'), nut('Biên tập phôi', 'chinh')))),
        h('div', { class: 'tp-the-tao-moi' }, h('span', { class: 'tp-bieu-tuong' }, BT('bao_cao', 20)), h('b', {}, 'Tạo mẫu phôi tùy chỉnh mới'), h('span', { class: 'tp-doc-nhat' }, 'Tải mẫu Word lên, hệ thống tự nhận diện và gán biến.'), nut('Bắt đầu tạo phôi', 'chinh tron')))),
    muc('Tag editor: kho mã biến + công cụ + tờ giấy A4 + thuộc tính', 'tp-bien (b ok cb loi xam dang-chon) tp-nhom-bien tp-nhom-dau tp-cong-cu tp-thuoc tp-giay-khung tp-trang (.bien .khoi-lap .chu-ky .tem-so) tp-thuoc-tinh tp-dk-if tp-khoi-nc', 'biên tập mẫu phôi (tag editor / template builder)',
      h('div', { class: 'tp-luoi-2 tp-cot-hep' },
        nhom(h('div', { class: 'tp-the sau' }, h('div', { class: 'tp-the-dau' }, h('h3', {}, 'Kho mã biến'), chip('24', 'a')), kho),
          h('div', { class: 'tp-the sau' }, h('h3', {}, 'Khối nâng cao'), h('ul', { class: 'tp-khoi-nc', style: 'padding:0;margin:8px 0 0' }, [['≡', 'Bảng lặp vi phạm', 'Vòng lặp {#each records}'], ['⑂', 'Khối điều kiện IF', 'Chỉ hiện khi có cấm bay'], ['▦', 'Mã QR e-Gov', 'Xác thực văn bản số hóa']].map(([b, t, s]) => h('li', {}, h('span', { class: 'bt' }, b), h('div', {}, h('strong', {}, t), h('small', {}, s)), h('span', { class: 'keo' }, '⋮⋮')))))),
        nhom(
          h('div', { class: 'tp-cong-cu' }, h('select', { 'aria-label': 'Phông chữ' }, h('option', {}, 'Times New Roman')), h('select', { 'aria-label': 'Cỡ chữ' }, h('option', {}, '13 pt')),
            h('div', { class: 'nhom', 'data-nhieu': '' }, ['B', 'I', 'U'].map((t) => h('button', { type: 'button', 'aria-pressed': 'false', 'aria-label': t }, t))), h('div', { class: 'nhom' }, ['≡', '☰', '≣', '▤'].map((t, i) => h('button', { type: 'button', 'aria-pressed': String(i === 1) }, t))), nut('{ } Chèn mã biến', 'xanh nho'), h('span', { class: 'tp-doc-nhat' }, '100%')),
          h('div', { class: 'tp-thuoc' }, h('span', {}, 'Lề trái: 30mm'), h('span', { class: 'cham' }, '•••• 150mm thân văn bản ••••'), h('span', {}, 'Lề phải: 15mm')),
          h('div', { class: 'tp-giay-khung' }, trang),
          h('div', { class: 'tp-luoi-2' },
            h('div', { class: 'tp-the' }, h('div', { class: 'tp-the-dau' }, h('span', { class: 'tp-bieu-tuong' }, '⚙'), h('h3', {}, 'Thuộc tính mã biến'), chip('Đang chọn', 'a')),
              h('div', { class: 'tp-thuoc-tinh' }, h('div', { class: 'mau-ma' }, '{fine_amount_in_words}'), dt('Kiểu chuyển đổi dữ liệu', h('div', { class: 'tp-o' }, h('select', {}, h('option', {}, 'Tự động đọc số thành chữ tiếng Việt')))),
                dt('Định dạng chữ', h('div', { class: 'tp-doan' }, ['Aa (Đầu câu)', 'AA (IN HOA)', 'aa (thường)'].map((t, i) => h('button', { type: 'button', 'aria-pressed': String(i === 0) }, t)))),
                h('div', { class: 'tp-cong-tac' }, h('div', { class: 'chu' }, 'Bắt buộc theo thể thức', h('small', {}, 'Báo lỗi nếu thiếu số tiền')), h('button', { type: 'button', class: 'tp-gat', role: 'switch', 'aria-checked': 'true', 'aria-label': 'Bắt buộc' })))),
            h('div', { class: 'tp-the' }, h('div', { class: 'tp-the-dau' }, h('h3', {}, 'Điều kiện hiển thị logic')), h('div', { class: 'tp-dk-if' }, h('div', {}, h('span', { class: 'tu' }, 'IF '), '{has_additional_sanction} == TRUE'), h('div', { class: 'dien-giai' }, 'Đoạn quy định thời hạn cấm bay sẽ tự động ẩn nếu đối tượng chỉ bị phạt tiền.')), h('div', { style: 'margin-top:10px' }, nut('+ Thêm nhánh điều kiện ELSE', 'xanh'))),
            h('div', { class: 'tp-the' }, h('div', { class: 'tp-the-dau' }, h('h3', {}, 'Kiểm chuẩn thể thức'), chip('3/3 Đạt', 'ok')), h('ul', { class: 'tp-kiem' }, h('li', {}, h('div', {}, 'Căn lề NĐ 30/2020', h('small', {}, 'Trái 30mm · Phải 15mm'))), h('li', {}, h('div', {}, 'Phông chữ & cỡ chữ', h('small', {}, 'Times New Roman 13–14pt'))), h('li', {}, h('div', {}, 'Ánh xạ cơ sở dữ liệu', h('small', {}, 'Toàn bộ 24 biến tồn tại'))))))))),
    muc('Cấu hình trường xuất báo cáo: nhóm trường + bảng trường', 'tp-nhom-truong (li.dang .so-nhom) tp-bang-khung tp-bang tp-bang-truong (.tay-keo .kieu .ma) tp-o-vuong tp-gat', 'cấu hình trường dữ liệu xuất báo cáo',
      h('div', { class: 'tp-luoi-2 tp-cot-hep' },
        h('ul', { class: 'tp-nhom-truong', style: 'padding:0;margin:0' }, [['1', 'Định danh đối tượng', 'Họ tên, CCCD, quốc tịch', '5/5 bật', 'ok'], ['2', 'Chi tiết vụ việc', 'Chuyến bay, hãng, cảng', '6/7 bật', 'b'], ['3', 'Hành vi & căn cứ pháp lý', 'Hành vi, điều khoản', '4/4 bật', 'ok']].map(([n, t, s, d, m], i) => h('li', { class: i === 1 ? 'dang' : '' }, h('span', { class: 'so-nhom' }, n), h('div', {}, h('strong', {}, t), h('small', {}, s)), chip(d, m)))),
        h('div', { class: 'tp-bang-khung' }, h('header', {}, h('h3', {}, 'Trường hiển thị'), nut('Đặt lại thứ tự', 'xanh nho'), nut('+ Thêm trường', 'chinh tron nho')),
          h('div', { class: 'cuon' }, h('table', { class: 'tp-bang tp-bang-truong the' }, h('thead', {}, h('tr', {}, ['TT', 'Tên cột & mã hệ thống', 'Định dạng', 'Bắt buộc', 'Bật xuất'].map((t) => h('th', {}, t)))),
            h('tbody', {}, [['01', 'Số thứ tự vụ việc', 'index_no', 'Số nguyên (#)', '', true, true], ['02', 'Họ và tên đối tượng', 'offender_fullname', 'In hoa toàn bộ', 'a', true, true], ['03', 'Số hiệu chuyến bay', 'flight_code', 'Mã IATA', 'ok', false, true], ['04', 'Mức tiền phạt chính', 'fine_amount_vnd', 'Tiền tệ VNĐ', 'loi', false, false]].map(([tt, ten, ma, kieu, mau, bb, bat]) =>
              h('tr', {}, h('td', { 'data-nhan': 'TT' }, h('span', { class: 'tay-keo' }, '⋮⋮ '), tt), h('td', { class: 'ten', 'data-nhan': 'Tên cột' }, ten, h('small', { class: 'ma' }, `{${ma}}`)), h('td', { 'data-nhan': 'Định dạng' }, h('span', { class: `kieu ${mau}` }, kieu)),
                h('td', { 'data-nhan': 'Bắt buộc' }, h('button', { type: 'button', class: 'tp-o-vuong', role: 'checkbox', 'aria-checked': String(bb), 'aria-label': 'Bắt buộc' }, '✓')), h('td', { 'data-nhan': 'Bật xuất' }, h('button', { type: 'button', class: 'tp-gat', role: 'switch', 'aria-checked': String(bat), 'aria-label': 'Bật xuất' })))))))))));
}

// ============================== 4. PHIÊN BẢN & HOÀN TÁC ==============================
const dongDiff = (loai, so, dau, nd) => h('div', { class: `dong ${loai}` }, h('span', { class: 'so-dong' }, so), h('span', { class: 'dau-dong' }, dau), h('span', { class: 'noi-dung' }, nd));
function phienBan() {
  const diff = h('div', { class: 'tp-diff', id: 'tp-diff-1' },
    dongDiff('giu', '1', ' ', 'Căn cứ theo Luật Hàng không dân dụng Việt Nam;'),
    dongDiff('xoa', '2', '−', 'Căn cứ Nghị định số 162/2018/NĐ-CP về xử phạt vi phạm hành chính hàng không;'),
    dongDiff('them', '2', '+', 'Căn cứ Nghị định số 123/2021/NĐ-CP ngày 28/12/2021 của Chính phủ sửa đổi, bổ sung một số điều của các Nghị định xử phạt;'),
    dongDiff('giu', '3', ' ', 'Cảng vụ lập biên bản tổng hợp các trường hợp vi phạm trong thời gian qua.'),
    dongDiff('sua', '4', '~', 'Lề trái: 25mm → 30mm (đã chuẩn hóa NĐ 30/2020)'),
    dongDiff('them', '5', '+', 'Bằng chữ: {fine_amount_in_words}'));
  const hoanTac = (ten, khoa, bat, hienTai, cu, nhan) => h('div', { class: 'tp-muc-ht', 'data-chon': '' },
    h('header', {}, h('h3', {}, ten), chip(nhan, 'cb'), h('span', { class: 'khoa' }, khoa)),
    h('div', { class: 'tp-hai-ben' },
      h('button', { type: 'button', class: 'tp-ben giu chon', 'aria-pressed': 'true', 'data-huong': 'giu' }, h('span', { class: 'nhan-ben' }, 'Giữ nguyên v2.5', chip('Khuyến dùng', 'ok')), h('span', { class: 'gia-tri' }, hienTai)),
      h('button', { type: 'button', class: 'tp-ben hoan-tac khong-chon', 'aria-pressed': 'false', 'data-huong': 'hoan_tac' }, h('span', { class: 'nhan-ben' }, 'Hoàn tác về v2.4', chip(bat, 'loi')), h('span', { class: 'gia-tri' }, cu))));
  return nhom(
    muc('Dòng thời gian phiên bản + chọn hai bản so sánh', 'tp-dong-tg (li.dang-so-sanh li.hien-tai .phien-ban .tg) tp-chon-so-sanh (.ben .doi)', 'lịch sử phiên bản & so sánh diff',
      h('div', { class: 'tp-luoi-2 tp-cot-hep' },
        h('ul', { class: 'tp-dong-tg' }, h('li', { class: 'dang-so-sanh' }, h('div', { class: 'phien-ban' }, 'v2.5 (bản dự thảo)', chip('Đang so sánh', 'ok')), h('div', {}, 'Gắn QR CAAV, tự động đọc tiền phạt.'), h('div', { class: 'tg' }, h('span', {}, '09:30 hôm nay'), h('span', {}, 'Hà Nguyễn (giả)'))),
          h('li', { class: 'hien-tai' }, h('div', { class: 'phien-ban' }, 'v2.4 (hiện tại)', chip('Chuẩn duyệt', 'a')), h('div', {}, 'Căn lề 30mm/15mm theo NĐ 30/2020.'), h('div', { class: 'tg' }, h('span', {}, '05/10/2026'), h('span', {}, 'P. Tuấn Anh (giả)'))),
          h('li', {}, h('div', { class: 'phien-ban' }, 'v2.3 (lưu trữ)'), h('div', { class: 'tg' }, h('span', {}, '14/08/2026')))),
        nhom(h('div', { class: 'tp-chon-so-sanh' }, h('div', { class: 'ben' }, h('small', {}, 'Bản cơ sở (A)'), h('strong', {}, 'v2.4 – Áp dụng chính thức')), h('span', { class: 'doi' }, '⇄'), h('div', { class: 'ben' }, h('small', {}, 'Bản so sánh (B)'), h('strong', {}, 'v2.5 – Bản phác thảo'))),
          h('div', { class: 'tp-chu-giai' }, h('span', { class: 'them' }, h('i'), 'Thêm mới'), h('span', { class: 'xoa' }, h('i'), 'Đã xóa'), h('span', { class: 'sua' }, h('i'), 'Sửa thể thức'))))),
    muc('So sánh chồng lớp (unified diff) + chế độ xem', 'tp-diff (.dong them xoa sua giu an .so-dong .dau-dong .noi-dung) tp-doan[data-diff]', 'so sánh phôi văn bản chồng lớp',
      h('div', { class: 'tp-doan', 'data-diff': 'tp-diff-1', style: 'margin-bottom:10px' }, h('button', { type: 'button', 'aria-pressed': 'true', 'data-gia-tri': 'tat-ca' }, 'Hiện tất cả'), h('button', { type: 'button', 'aria-pressed': 'false', 'data-gia-tri': 'chi-sua' }, 'Chỉ dòng sửa đổi')), diff),
    muc('So sánh song song (2 cột) + tóm tắt + phân tích biến', 'tp-diff-2cot tp-diff-tieu-de tp-tom-tat (them xoa sua) tp-ghi-bien tp-nhan-nho', 'lịch sử phiên bản & so sánh diff',
      h('div', { class: 'tp-diff-2cot' }, h('div', { class: 'tp-diff' }, h('div', { class: 'tp-diff-tieu-de' }, 'v2.4', chip('Hiện tại', 'a')), dongDiff('giu', '1', ' ', 'Căn cứ Luật Hàng không;'), dongDiff('xoa', '2', '−', 'Nghị định 162/2018/NĐ-CP')),
        h('div', { class: 'tp-diff' }, h('div', { class: 'tp-diff-tieu-de' }, 'v2.5', chip('Bản nháp', 'cb')), dongDiff('giu', '1', ' ', 'Căn cứ Luật Hàng không;'), dongDiff('them', '2', '+', 'Nghị định 123/2021/NĐ-CP'))),
      h('div', { class: 'tp-luoi-2', style: 'margin-top:12px' },
        h('div', { class: 'tp-tom-tat' }, h('div', { class: 'them' }, h('h4', {}, '⊕ +3 thêm mới biến động'), h('ul', {}, h('li', {}, h('code', {}, '{fine_amount_in_words}'), ' (đọc tiền)'), h('li', {}, h('code', {}, '{e_signature_qr_stamp}'), ' (mã QR)'))), h('div', { class: 'xoa' }, h('h4', {}, '⊖ −1 thu hồi / xóa bỏ'), h('ul', {}, h('li', {}, h('code', {}, '{old_fine_format}')))), h('div', { class: 'sua' }, h('h4', {}, '✎ ~2 tinh chỉnh thể thức'), h('ul', {}, h('li', {}, 'Lề trái 25mm → 30mm')))),
        h('div', { class: 'tp-ghi-bien' }, h('div', { class: 'them' }, h('code', {}, '{fine_amount_in_words}'), h('span', { class: 'tp-nhan-nho' }, 'MỚI'), 'Tự động đọc số tiền phạt thành chữ tiếng Việt.'), h('div', { class: 'xoa' }, h('code', {}, '{old_fine_format}'), h('span', { class: 'tp-nhan-nho' }, 'XÓA'), 'Loại bỏ do không đồng bộ phân tách hàng nghìn.')))),
    muc('Hoàn tác từng phần (selective rollback) + kết quả hòa trộn', 'tp-hoan-tac tp-muc-ht tp-hai-ben tp-ben (giu hoan-tac chon khong-chon) tp-hoa-tron tp-bo-cuc-ht tp-kq-ht', 'hoàn tác có chọn lọc từng thành phần',
      h('div', { class: 'tp-bo-cuc-ht', 'data-hoan-tac-goc': '' },
        h('div', { class: 'tp-hoan-tac' },
          hoanTac('Căn lề khổ giấy & tiêu chuẩn đóng quyển NĐ 30/2020', 'system.layout.margins.a4_portrait', true, 'Trái 25mm, Phải 15mm', 'Trái 30mm, Phải 15mm (chuẩn đóng quyển)', 'Ảnh hưởng 12 mẫu'),
          hoanTac('Biến tự động đọc tiền phạt {fine_amount_in_words}', 'calc.vietnamese_currency_words()', true, '"Bốn mươi lăm triệu đồng chẵn" (theo TT 324/2016)', 'Nhập tay hoặc số thô: "45.000.000 VNĐ"', 'Khuyến nghị giữ v2.5'),
          hoanTac('Con dấu HSM & mã QR e-Sign CAAV', 'module.security.dynamic_qr_stamp', true, 'Con dấu điện tử kèm mã QR tích hợp tra cứu', 'Dấu cơ bản (chữ ký số chuẩn không QR)', 'Lý do: đối chứng thư VGCA')),
        h('div', { class: 'tp-the tp-kq-ht' }, h('div', { class: 'tp-the-dau' }, h('h3', {}, 'Kết quả hòa trộn'), chip('v2.5.1', 'loi')),
          h('div', { class: 'tp-hoa-tron' }, h('div', { class: 'tp-doc-nhat' }, 'Thành phần hoàn tác: ', h('b', { 'data-dem-hoan-tac': '' }, '0 / 3')), h('div', { class: 'thanh' }, h('i', { style: 'width:0%' }), h('i', { style: 'width:100%' })), h('div', { class: 'chu-giai' }, h('span', {}, '● từ v2.4 (hoàn tác)'), h('span', {}, '● giữ v2.5 (hiện tại)'))),
          h('div', { class: 'tp-hop ok', style: 'margin:12px 0' }, h('span', { class: 'dau-tp' }, '✓'), h('div', {}, h('b', {}, 'Kiểm tra tính toàn vẹn phôi'), '100% đạt — không gây lỗi biến mẫu.')),
          h('div', { class: 'tp-truong' }, h('div', { class: 'nh-tp bat-buoc' }, 'Lý do hoàn tác có chọn lọc'), h('div', { class: 'tp-o' }, h('input', { type: 'text', value: 'Thu hồi tạm thời tem QR (giả)' }))),
          h('div', { style: 'margin-top:12px' }, h('button', { type: 'button', class: 'tp-nut chinh lon' }, 'Áp dụng hoàn tác & tạo v2.5.1')), h('div', { class: 'tp-nut-nhom', style: 'margin-top:8px' }, nut('Diff phôi', 'xanh'), nut('Hủy bỏ'))))));
}

// ============================== 4b. XEM TRƯỚC BẢN IN DỰ KIẾN (merged diff) + HOÀN TÁC TỪNG PHẦN MỞ RỘNG (XP-UI8) ==============================
function hopNhat() {
  const trang = h('div', { class: 'tp-trang' },
    h('div', { class: 'le-do' }, h('span', {}, 'Lề trái 25mm'), h('span', {}, 'Thân văn bản'), h('span', {}, 'Lề phải 15mm')),
    h('div', { class: 'tieu-ngu' }, h('div', {}, 'BỘ GIAO THÔNG VẬN TẢI', h('br'), h('b', {}, 'CỤC HÀNG KHÔNG VN (giả)')), h('div', { class: 'vet khoi-phuc' }, h('span', { class: 'nh-vet' }, 'v2.4 Rollback (13pt chuẩn)'), h('b', {}, 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM'), h('br'), 'Độc lập – Tự do – Hạnh phúc')),
    h('h4', {}, 'Quyết định xử phạt vi phạm hành chính'),
    h('p', {}, 'Căn cứ Luật Hàng không dân dụng Việt Nam (giả) …; xét hành vi của ông/bà ', h('span', { class: 'bien' }, '{offender_fullname}'), '.'),
    h('div', { class: 'vet khoi-phuc' }, h('span', { class: 'nh-vet' }, 'v2.4 Rollback: bỏ tự sinh tiền bằng chữ'), h('p', {}, 'Mức phạt: ', h('b', {}, '4.000.000 VNĐ'), h('br'), 'Bằng chữ: ……………………………… (cán bộ ghi tay)')),
    h('div', { class: 'vet bao-luu' }, h('span', { class: 'nh-vet' }, 'v2.5 bảo lưu: QR & ký số HSM'), h('div', { class: 'chu-ky', style: 'margin-top:4px' }, h('div', {}, 'Nơi nhận: (giả)'), h('div', { class: 'phai' }, h('b', {}, 'KT. CỤC TRƯỞNG'), h('div', { class: 'tem-so' }, h('span', { class: 'qr' }), h('span', {}, 'CAAV E-SIGN · hợp lệ', h('br'), 'Hash: 7b92…f826'))))));
  return nhom(
    muc('Xem trước bản in dự kiến (preview merged diff): chú giải + thành phần hợp nhất + quy cách in + dock xuất bản', 'tp-chu-giai-vien (khoi-phuc bao-luu) tp-hop-nhat (khoi-phuc bao-luu) tp-in-quy-cach (.luoi .o .ghi-chu) tp-trang .vet (khoi-phuc bao-luu) .nh-vet .le-do tp-dock-xuat (.trang-thai .nut-hang) tp-hash', 'xem trước bản in dự kiến (preview merged diff v2.5.1)',
      h('div', { class: 'tp-banner-nhanh', style: 'margin-bottom:12px' }, h('div', { class: 'chu' }, h('b', {}, 'v2.5.1-CUSTOM (Merged v2.4 + v2.5)'), h('small', {}, 'Kiểm tra cú pháp 100% hợp lệ · căn cứ NĐ 30/2020 & NĐ 162/2018')), h('span', { class: 'tp-hash' }, 'SHA256: a89f…3e01'), h('div', { class: 'tp-doan' }, h('button', { type: 'button', 'aria-pressed': 'true' }, 'Chồng lớp (Diff)'), h('button', { type: 'button', 'aria-pressed': 'false' }, 'Side-by-side'))),
      h('div', { class: 'tp-luoi-2 tp-cot-hep' },
        nhom(h('div', { class: 'tp-the' }, h('div', { class: 'tp-the-dau' }, h('h3', {}, 'Thành phần hợp nhất'), chip('6/6 trường đã giải quyết', 'ok')),
          h('div', { class: 'tp-cot' }, h('div', { class: 'tp-hop-nhat khoi-phuc' }, h('header', {}, 'Khôi phục từ v2.4 (3 thuộc tính)', chip('ROLLBACK', 'ok')), h('ul', {}, h('li', {}, 'Lề trái tăng lên 25mm (chuẩn ghim đóng sổ)'), h('li', {}, 'Bỏ hàm tự sinh số tiền bằng chữ'), h('li', {}, 'Cỡ chữ tiêu đề Quốc hiệu 13pt'))),
            h('div', { class: 'tp-hop-nhat bao-luu' }, h('header', {}, 'Bảo lưu từ v2.5 (3 thuộc tính)', chip('PRESERVED', 'loi')), h('ul', {}, h('li', {}, 'Tem điện tử Mã QR xác thực số hóa'), h('li', {}, 'Mã băm SHA-256 bảo vệ phôi')))))),
          h('div', { class: 'tp-the' }, h('h3', {}, 'Chú giải nhận diện Diff'), h('div', { class: 'tp-chu-giai-vien' }, h('div', { class: 'khoi-phuc' }, 'Thuộc tính lùi về v2.4 (Rollback)', chip('v2.4-REV', 'ok')), h('div', { class: 'bao-luu' }, 'Thuộc tính bảo lưu v2.5 (Current)', chip('v2.5-KEPT', 'loi')), h('div', {}, 'Dữ liệu thực tế map theo Token {var}', chip('MOCK')))),
          h('div', { class: 'tp-the' }, h('div', { class: 'tp-the-dau' }, h('h3', {}, 'Quy cách in ấn'), chip('300 DPI')), h('div', { class: 'tp-in-quy-cach' }, h('div', { class: 'luoi' }, [['Lề trên', '20 mm', false], ['Lề dưới', '20 mm', false], ['Lề trái ↻', '25 mm', true], ['Lề phải', '15 mm', false]].map(([t, v, c]) => h('div', { class: `o ${c ? 'chon' : ''}` }, t, h('b', {}, v)))), h('div', { class: 'ghi-chu' }, h('span', {}, 'Khổ A4 (210 × 297 mm)'), h('span', {}, 'Phông chữ: Times New Roman'))))),
        nhom(h('div', { class: 'tp-giay-khung' }, trang),
          h('div', { class: 'tp-dock-xuat' }, h('div', { class: 'trang-thai' }, h('span', {}, 'Phôi đầu ra dự kiến:'), h('b', {}, 'QD_XPHC_v2.5.1_CAAV.docx/.pdf'), h('span', {}, 'Trạng thái: Sẵn sàng phát hành chính thức')), h('div', { class: 'nut-hang' }, nut('↺ Quay lại lựa chọn trường'), nut('Xuất PDF thử nghiệm (Draft Watermark)', 'xanh'), nut('Phê duyệt & Xuất bản Phôi v2.5.1', 'chinh tron'))))),
    muc('Hoàn tác từng phần — mở rộng: banner trạng thái, đếm chọn, thanh chọn nhanh, mục có ô chọn + dòng tác động, dự thảo', 'tp-banner-nhanh tp-dem-chon (.thanh) tp-thanh-chon-nhanh tp-muc-ht (da-chon) tp-o-vuong tp-tac-dong-dong (an-toan) tp-du-thao (.xem-nho)', 'tùy chọn hoàn tác từng phần (selective field rollback)',
      h('div', { class: 'tp-banner-nhanh' }, h('div', { class: 'chu' }, h('b', {}, 'Trạng thái cấu hình khôi phục'), chip('Tạo nhánh: v2.5.1-custom', 'a'), h('small', {}, 'Lựa chọn chính xác từng thuộc tính kéo ngược về v2.4; dữ liệu chưa chọn tiếp tục giữ nguyên theo v2.5.')), h('div', { class: 'tp-dem-chon' }, 'Biến động được chọn', h('b', {}, '3 / 6 trường'), h('div', { class: 'thanh' }, h('i', { style: 'width:50%' })))),
      h('div', { class: 'tp-thanh-chon-nhanh', style: 'margin:12px 0' }, nut('Chọn tất cả', 'xanh nho'), nut('Chỉ lề & in ấn', 'xanh nho'), nut('Chỉ biến ký số HSM', 'xanh nho'), nut('Bỏ chọn', 'xanh nho'), h('div', { class: 'tp-o' }, h('input', { type: 'search', placeholder: 'Tìm tên biến, trường…', 'aria-label': 'Tìm' })), h('label', { class: 'tp-chip vien', style: 'cursor:pointer' }, h('button', { type: 'button', class: 'tp-o-vuong', role: 'checkbox', 'aria-checked': 'true', 'aria-label': 'Chỉ xung đột' }, '✓'), 'Chỉ xung đột')),
      h('div', { class: 'tp-luoi-2 tp-cot-hep' },
        h('div', { class: 'tp-hoan-tac' }, h('div', { class: 'tp-muc-ht da-chon' }, h('header', {}, h('button', { type: 'button', class: 'tp-o-vuong', role: 'checkbox', 'aria-checked': 'true', 'aria-label': 'Chọn' }, '✓'), h('h3', {}, 'Căn lề văn bản'), chip('An toàn (không ảnh hưởng dữ liệu)', 'ok'), chip('Rollback v2.4', 'loi'), h('span', { class: 'khoa' }, 'page_margin_left')),
          h('div', { class: 'tp-hai-ben' }, h('div', { class: 'tp-ben giu' }, h('span', { class: 'nhan-ben' }, 'v2.5 (Hiện tại)'), h('span', { class: 'gia-tri' }, '30mm')), h('div', { class: 'tp-ben hoan-tac chon' }, h('span', { class: 'nhan-ben' }, 'v2.4 (Khôi phục)'), h('span', { class: 'gia-tri' }, '25mm'))),
          h('div', { class: 'tp-tac-dong-dong' }, 'ⓘ Tác động: văn bản sẽ hẹp lề trái 5mm, đảm bảo đủ khoảng trống khi dập ghim.')),
          h('div', { class: 'tp-muc-ht' }, h('header', {}, h('button', { type: 'button', class: 'tp-o-vuong', role: 'checkbox', 'aria-checked': 'false', 'aria-label': 'Chọn' }, '✓'), h('h3', {}, 'Khung tem chữ ký số HSM & Mã QR'), chip('Giữ nguyên v2.5', 'ok')), h('div', { class: 'tp-tac-dong-dong an-toan' }, '✓ Tiếp tục duy trì chuẩn số hóa an toàn, không hạ cấp phương thức ký số của lãnh đạo Cục.'))),
        h('div', { class: 'tp-the tp-du-thao' }, h('div', { class: 'tp-the-dau' }, h('h3', {}, 'Dự thảo phiên bản'), chip('v2.5.1-CUSTOM', 'loi')), h('div', { class: 'xem-nho' }, h('i')), h('dl', { class: 'tp-kv' }, [['Gốc phiên bản', 'Phôi QĐ v2.5 (Chính)'], ['Số trường khôi phục (v2.4)', '3 trường'], ['Kiểu phát hành', 'Selective Patch']].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))), h('div', { class: 'tp-truong' }, h('div', { class: 'nh-tp bat-buoc' }, 'Lý do hoàn tác từng phần'), h('textarea', { rows: 2, 'aria-label': 'Lý do' }, 'Căn cứ văn bản yêu cầu (giả)…')), h('label', { class: 'tp-cong-tac' }, h('div', { class: 'chu' }, 'Tôi xác nhận chịu trách nhiệm pháp lý'), h('button', { type: 'button', class: 'tp-o-vuong', role: 'checkbox', 'aria-checked': 'true', 'aria-label': 'Xác nhận' }, '✓')), h('button', { type: 'button', class: 'tp-nut chinh lon' }, 'Áp dụng hoàn tác từng phần & tạo v2.5.1')))));
}

// ============================== 5. KIỂM TOÁN & PDF ==============================
function kiemToan() {
  const hang = [['EVT-0930', '24/10/2026 09:30', 'Hà Nguyễn (giả)', 'Cập nhật phôi', 'cap-nhat', 'Mẫu 01/BC-CHK v2.4 → v2.5', 'Bổ sung biến {fine_amount_in_words}'], ['EVT-0845', '24/10/2026 08:45', 'Hà Nguyễn (giả)', 'Cấu hình trường', 'cau-hinh', 'Mẫu 02/QĐ-XPHC', 'Đổi định dạng {offender_fullname}'], ['EVT-1620', '23/10/2026 16:20', 'Lê Minh Tuấn (giả)', 'Ký duyệt số', 'ky-duyet', 'Chữ ký HSM Token', 'Gia hạn xác thực chứng thư'], ['EVT-1130', '22/10/2026 11:05', 'Hà Nguyễn (giả)', 'Thu hồi biến', 'thu-hoi', 'Mẫu 02/QĐ-XPHC', 'Loại bỏ biến dữ liệu cũ'], ['EVT-1730', '21/10/2026 17:30', 'Hệ thống tự động', 'Sao lưu tự động', 'sao-luu', 'Snapshot v2.4-STABLE', 'Đóng gói & mã hóa SHA-256']];
  const bang = h('table', { class: 'tp-bang the' }, h('thead', {}, h('tr', {}, ['Thời gian', 'Cán bộ', 'Tác vụ', 'Đối tượng', 'Nội dung biến động'].map((t) => h('th', {}, t)))),
    h('tbody', {}, hang.map((r, i) => h('tr', { 'data-id': r[0], class: i === 0 ? 'dang-xem' : '' }, h('td', { 'data-nhan': 'Thời gian' }, r[1]), h('td', { 'data-nhan': 'Cán bộ' }, r[2]), h('td', { 'data-nhan': 'Tác vụ' }, h('span', { class: `tp-tac-vu ${r[4]}` }, r[3])), h('td', { 'data-nhan': 'Đối tượng' }, r[5]), h('td', { 'data-nhan': 'Nội dung' }, r[6])))));
  return nhom(
    muc('Nhật ký kiểm toán: KPI + bộ lọc + bảng + chi tiết bản ghi', 'tp-luoi-kpi tp-thanh-loc tp-bang-khung tp-bang the tp-tac-vu (cap-nhat cau-hinh ky-duyet thu-hoi sao-luu) tp-phan-trang tp-nhat-ky-bo-cuc tp-chi-tiet-ban-ghi tp-phien-lam-viec tp-bien-dong tp-chong-sua', 'nhật ký cấu hình & kiểm toán hệ thống, chi tiết bản ghi kiểm toán',
      h('div', { class: 'tp-luoi-kpi', style: 'margin-bottom:12px' }, h('div', { class: 'tp-kpi' }, h('span', { class: 'nh-tp' }, 'Tổng sự kiện (30 ngày)'), h('span', { class: 'so' }, '1.248'), h('span', { class: 'ghi-phu tang' }, '▲ +12%')), h('div', { class: 'tp-kpi loi' }, h('span', { class: 'nh-tp' }, 'Cấu hình hiện hành'), h('span', { class: 'so' }, '184')), h('div', { class: 'tp-kpi ok' }, h('span', { class: 'nh-tp' }, 'Cảnh báo bảo mật'), h('span', { class: 'so' }, '0')), h('div', { class: 'tp-kpi b' }, h('span', { class: 'nh-tp' }, 'Bản sao lưu'), h('span', { class: 'so' }, '12'))),
      h('div', { class: 'tp-the', style: 'margin-bottom:12px' }, h('div', { class: 'tp-thanh-loc' }, h('div', { class: 'tp-o' }, BT('loc'), h('input', { type: 'search', value: '01/BC-CHK', 'aria-label': 'Tìm' })), h('div', { class: 'hang-loc' }, ['Tất cả tác vụ', 'Phân hệ: Phôi văn bản', 'Cán bộ: Hà Nguyễn', '7 ngày gần nhất', 'Thành công & có diff'].map((t) => h('div', { class: 'tp-o' }, h('select', { 'aria-label': t }, h('option', {}, t))))))),
      h('div', { class: 'tp-nhat-ky-bo-cuc' },
        h('div', { class: 'tp-bang-khung' }, h('header', {}, h('h3', {}, 'Danh sách ghi vết kiểm toán'), chip('1.248 bản ghi')), h('div', { class: 'cuon' }, bang), h('footer', {}, h('span', {}, 'Hiển thị 1–5 trên 1.248'), h('div', { class: 'tp-phan-trang' }, h('button', { type: 'button', 'aria-current': 'page' }, '1'), h('button', { type: 'button' }, '2'), h('button', { type: 'button' }, '3'), h('span', {}, '…'), h('button', { type: 'button' }, '125')))),
        h('div', { class: 'tp-the tp-chi-tiet-ban-ghi' }, h('div', { class: 'tp-chip-hang' }, chip('Kiểm toán chi tiết', 'vien'), chip('Hash SHA-256 hợp lệ', 'ok cham')), h('div', { class: 'ma-su-kien' }, 'Sự kiện #EVT-20261024-0930'),
          h('div', { class: 'tp-phien-lam-viec' }, h('div', { class: 'tp-nguoi' }, h('span', { class: 'tp-avatar' }, 'HN'), h('div', {}, h('div', { class: 'ten' }, 'Hà Nguyễn (giả)'), h('small', {}, 'Cảng vụ HKMT'))), h('dl', { class: 'tp-kv' }, [['Trình duyệt', 'Chrome 129 / macOS'], ['IP', '10.20.4.15'], ['Chứng thư số', '5401-8829-CAAV']].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))))),
          h('div', { class: 'tp-bien-dong' }, h('div', { class: 'doi' }, 'Lề: ', h('del', {}, 'Trái 25mm'), ' → ', h('ins', {}, 'Trái 30mm')), h('div', { class: 'them' }, '+ {fine_amount_in_words}'), h('div', { class: 'xoa' }, '− {old_fine_format}')),
          h('div', { class: 'tp-chong-sua' }, h('b', {}, 'Mã kiểm toán toàn vẹn (chống sửa)'), h('div', { class: 'hash' }, 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')),
          h('button', { type: 'button', class: 'tp-nut chinh lon' }, 'Xem diff đầy đủ'), h('button', { type: 'button', class: 'tp-nut lon' }, 'Khôi phục về mốc này')))),
    muc('Xác nhận hoàn tác: đối soát snapshot + phân tích tác động', 'tp-doi-soat tp-snapshot (cu moc) tp-hash tp-mui-ten tp-tac-dong (.the b ok) tp-nguoi-de-nghi', 'chi tiết bản ghi kiểm toán – xác nhận hoàn tác (rollback)',
      h('div', { class: 'tp-doi-soat' },
        h('div', { class: 'tp-snapshot cu' }, h('div', { class: 'nhan-bk' }, chip('Hiện tại (sẽ bị thu hồi)', 'loi'), h('span', { class: 'tp-chip mono' }, 'v2.5 (tạm thời)')), h('b', {}, 'Phôi Quyết định Xử phạt HC (giả)'), h('div', { class: 'tp-so-lieu so-lieu' }, h('div', {}, 'Tổng số trường', h('br'), h('b', {}, '24 biến')), h('div', {}, 'Quy chuẩn', h('br'), h('b', {}, 'NĐ 123/2021'))), h('div', {}, 'SHA-256: ', h('span', { class: 'tp-hash' }, 'e3b0c44298fc…'))),
        h('span', { class: 'tp-mui-ten' }, '→'),
        h('div', { class: 'tp-snapshot moc' }, h('div', { class: 'nhan-bk' }, chip('Mốc khôi phục (sẽ áp dụng)', 'ok'), h('span', { class: 'tp-chip mono' }, 'v2.4 (chuẩn duyệt)')), h('b', {}, 'Phôi Quyết định Xử phạt HC (giả)'), h('div', { class: 'so-lieu', style: 'display:grid;grid-template-columns:1fr 1fr;gap:8px' }, h('div', {}, 'Tổng số trường', h('br'), h('b', {}, '22 biến')), h('div', {}, 'Quy chuẩn', h('br'), h('b', {}, 'NĐ 30/2020'))), h('div', {}, 'SHA-256: ', h('span', { class: 'tp-hash' }, '9f86d081884c…')))),
      h('div', { class: 'tp-tac-dong', style: 'margin:12px 0' }, [['Thu hồi', '', 'Biến {fine_amount_in_words}', 'Thuật toán đọc tiền sang chữ tạm ngắt.'], ['Gỡ bỏ', '', 'Con dấu HSM & QR v2.5', 'Cần ký phát hành theo quy trình v2.4.'], ['Căn lề', 'b', 'Khổ in tiêu chuẩn A4', 'Lề trái tự điều chỉnh từ 30mm về 25mm.'], ['Bảo đảm', 'ok', '1.248 hồ sơ đã ký phát hành', 'Bảo toàn vẹn 100%; chỉ áp dụng cho văn bản tạo mới.']].map(([t, m, a, b]) => h('div', {}, h('span', { class: `nh-loai ${m}` }, t), h('div', {}, h('strong', {}, a), b)))),
      h('div', { class: 'tp-nguoi-de-nghi' }, h('div', { class: 'tp-nguoi' }, h('span', { class: 'tp-avatar b' }, 'HN'), h('div', {}, h('div', { class: 'ten' }, 'Cán bộ đề xuất hoàn tác: Hà Nguyễn (giả)'), h('small', {}, 'Chuyên viên cao cấp · Phòng Pháp chế'))), chip('🔒 Phiên xác thực an toàn', 'ok'))),
    muc('Mô phỏng xuất PDF có dấu: tuỳ chọn + con dấu đỏ + tem ký số', 'tp-pdf-bo-cuc tp-tep-pdf tp-con-dau (.tron .nguyet-ky .tat) tp-tem-ky-so tp-thong-so tp-so-seri tp-cong-tac tp-gat[data-bat-tat]', 'mô phỏng xuất file PDF có dấu đỏ CAAV',
      h('div', { class: 'tp-pdf-bo-cuc' },
        nhom(h('div', { class: 'tp-the tp-tep-pdf' }, h('span', { class: 'tp-bieu-tuong loi' }, BT('bao_cao')), h('div', { class: 'ten-tep' }, 'Mau_01_BC_CHK_v2.5_Signed.pdf', h('small', {}, '1.42 MB · PDF/A-1b · đã khóa chỉnh sửa')), chip('Signature Panel', 'ok')),
          h('div', { class: 'tp-giay-khung' }, h('div', { class: 'tp-trang' }, h('h4', {}, 'Báo cáo tổng hợp vi phạm hành chính'), h('p', {}, 'Căn cứ Nghị định (giả) …, Cảng vụ báo cáo chi tiết hành vi như sau:'), h('table', {}, h('thead', {}, h('tr', {}, ['STT', 'Hành vi', 'Mức phạt (VNĐ)'].map((t) => h('th', {}, t)))), h('tbody', {}, h('tr', {}, h('td', {}, '01'), h('td', {}, 'Sử dụng thiết bị điện tử phát sóng (giả)'), h('td', { style: 'text-align:right' }, '4.000.000')))),
            h('div', { class: 'chu-ky' }, h('div', {}), h('div', { class: 'phai' }, h('b', {}, 'GIÁM ĐỐC CẢNG VỤ'), h('br'), h('i', {}, '(Đã ký điện tử)'), h('div', { class: 'tp-con-dau', id: 'tp-dau-do' }, h('span', { class: 'tron' }, 'CẢNG VỤ HKMT (GIẢ)'), h('span', { class: 'nguyet-ky' })), h('div', { class: 'tp-tem-ky-so', id: 'tp-tem-ky' }, h('span', { class: 'qr', style: 'width:30px;height:30px;display:inline-block' }), h('span', {}, 'CAAV E-SIGN · Hợp lệ', h('br'), 'Ký số bởi: (giả)'))))))),
        nhom(h('div', { class: 'tp-the' }, h('div', { class: 'tp-the-dau' }, h('span', { class: 'tp-bieu-tuong loi' }, '✎'), h('h3', {}, 'Tùy chọn đóng dấu & chữ ký số')),
          h('div', { class: 'tp-nhom-truong', style: 'display:grid;gap:8px' }, h('div', { class: 'tp-cong-tac' }, h('div', { class: 'chu' }, 'Hiển thị dấu đỏ cơ quan'), h('button', { type: 'button', class: 'tp-gat', role: 'switch', 'aria-checked': 'true', 'aria-label': 'Dấu đỏ', 'data-bat-tat': '#tp-dau-do' })), h('div', { class: 'tp-cong-tac' }, h('div', { class: 'chu' }, 'Nhúng tem QR xác thực chữ ký số'), h('button', { type: 'button', class: 'tp-gat', role: 'switch', 'aria-checked': 'true', 'aria-label': 'Tem QR', 'data-bat-tat': '#tp-tem-ky' })))),
          h('div', { class: 'tp-the' }, h('h3', {}, 'Thông số tệp đầu ra'), h('dl', { class: 'tp-thong-so' }, [['Định dạng', 'PDF/A-1b (lưu trữ lâu dài)'], ['Độ phân giải', '300 DPI'], ['Bảo mật', 'Khóa chỉnh sửa (read-only)']].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))))),
          h('div', { class: 'tp-the' }, h('h3', {}, 'Nhật ký xác thực chứng thư số'), h('dl', { class: 'tp-kv' }, h('div', {}, h('dt', {}, 'Đơn vị cấp'), h('dd', {}, 'VGCA (giả)')), h('div', {}, h('dt', {}, 'Số serial'), h('dd', {}, h('span', { class: 'tp-so-seri' }, '5401-8829-GIA'))), h('div', {}, h('dt', {}, 'Hiệu lực'), h('dd', {}, '01/01/2026 – 01/01/2027'))), h('div', { style: 'margin-top:10px' }, h('button', { type: 'button', class: 'tp-nut lon' }, 'Kiểm tra toàn vẹn Hash SHA-256')))))));
}

// ============================== Trang ==============================
const TAB = [['nen', 'Nền tảng', nenTang], ['nhap', 'Nhập liệu', nhapLieu], ['soan', 'Soạn mẫu phôi', soanMau], ['phien', 'Phiên bản & hoàn tác', () => nhom(phienBan(), hopNhat())], ['kiem', 'Kiểm toán & PDF', kiemToan]];

const CSS = ['co-ban', 'soan-thao', 'phien-ban'];
/** Chỉ nạp 3 tệp CSS của kho khi vào trang này (cùng nguồn, CSP không đổi). */
function napCss() {
  for (const t of CSS) {
    const href = new URL(`../thanh-phan/${t}.css`, import.meta.url).href;
    if (![...document.querySelectorAll('link[rel=stylesheet]')].some((l) => l.href === href)) document.head.append(h('link', { rel: 'stylesheet', href }));
  }
}

export async function hien(ctx, main) {
  napCss();
  const goc = h('div', { 'data-tab-goc': '' });
  goc.append(
    h('div', { class: 'tp-trang-dau' },
      h('div', { class: 'tp-duong-dan' }, h('a', { href: '#/tong_quan' }, 'Trang chủ'), h('span', { class: 'ngan hien-tai' }, 'Kho thành phần')),
      h('h2', {}, 'Kho thành phần giao diện'),
      h('p', { class: 'mo-ta' }, 'Chỉ quản trị thấy. Thành phần dựng lại từ 18 màn Stitch, dùng biến của giao diện nên đúng ở cả 4 giao diện (đổi ở menu tài khoản). Ví dụ dùng dữ liệu giả. Danh mục + cách dùng: THANH-PHAN.md.')),
    h('div', { class: 'tp-tab', role: 'tablist', 'data-dieu-khien': '' }, TAB.map(([ma, ten], i) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(i === 0), 'data-tab': ma }, ten))),
    h('div', { style: 'height:14px' }),
    ...TAB.map(([ma, , dung], i) => { const k = h('div', { 'data-tab-khung': ma }, dung()); k.hidden = i !== 0; return k; }));
  main.append(goc);
  khoiTaoThanhPhan(goc);
}
