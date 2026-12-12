# Nguồn ảnh câu đố Đuổi hình bắt chữ

Tất cả ảnh trong thư mục này do chính dự án tạo ra trên máy nhà, bằng máy vẽ FLUX.2 klein 4B (ComfyUI, `truyen-tranh\may-ve`). Ảnh không lấy từ internet, không lấy từ chương trình truyền hình nào. Câu đố trong `js/games/duoi-hinh-data.js` cũng tự nghĩ ra.

- Việc vẽ: `tools/viec-anh-do.json`, mỗi ảnh một lời mô tả "Realistic photograph of …".
- Chuyển ảnh: `tools/chuyen_anh_do.ps1`, ra ảnh jpg 360x360.
- Ngày tạo: 12/12/2026.

## Đợt 2 (12/12/2026)
- 64 ảnh mới cho bộ 150 câu (`data/bo-cau/duoi-hinh/co-ban.json`), cùng máy vẽ FLUX.2 klein trên máy nhà, ảnh giống thật, không lấy từ internet. Việc vẽ: `tools/viec-anh-do-2.json`; vẽ lại do sai vật: `viec-anh-do-3.json` (mũi tên), `viec-anh-do-4.json` (cái móc chữ S).
- Đã soát bằng mắt từng ảnh. Máy vẽ không ra đúng "cái cuốc" (ra xẻng) nên bỏ ảnh này, 2 câu CUỐC ĐẤT, CUỐC XE thay bằng CHIM SÂU, GHẾ GỖ.

## Đợt 3 — tranh thành ngữ cho bản điền chữ (12/12/2026 tối)
- Thư mục `tn/`: mỗi câu thành ngữ 1 bức tranh hoạt hình, cùng máy vẽ FLUX.2 klein trên máy nhà, không lấy ảnh mạng, không chép hình chương trình hay trang nào.
- Việc vẽ: `tools/tao_viec_thanh_ngu.py` → `tools/viec-thanh-ngu.json` (mỗi câu 2 bản seed 23/61); chọn bản và chuyển ảnh: `tools/chon_tranh.ps1`.
- Đã soát bằng mắt: nhìn tranh phải đoán ra đúng câu; bức nào vẽ sai ý thì vẽ lại bằng lời tả khác.
