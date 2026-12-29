/* =========================================================
   tutor-glossary.js – Từ khó trong bài giảng, giải thích bằng lời dễ hiểu
   Nhóm tự soạn, không phải trích nguyên văn giáo trình.
   names: tên chính trước, các cách gọi khác sau.
   ========================================================= */
(function () {
  "use strict";

  window.AGRI_TUTOR_GLOSSARY = [
    // Cây lúa
    { names: ["đòng", "làm đòng", "đòng lúa"], text: "Bông lúa non còn nằm trong bẹ lá, chưa trỗ ra ngoài." },
    { names: ["bón đón đòng", "đón đòng"], text: "Bón phân đúng lúc cây lúa bắt đầu có đòng, để bông to và nhiều hạt chắc." },
    { names: ["trỗ", "lúa trỗ", "trổ bông", "trỗ bông"], text: "Lúc bông lúa thoát ra khỏi bẹ lá." },
    { names: ["ngậm sữa"], text: "Giai đoạn sau trỗ, bên trong hạt lúa còn lỏng và trắng như sữa." },
    { names: ["chín sáp"], text: "Giai đoạn sau ngậm sữa, hạt đã đặc lại nhưng còn mềm như sáp." },
    { names: ["đẻ nhánh"], text: "Cây lúa mọc thêm nhánh từ gốc. Nhánh khỏe về sau cho bông." },
    { names: ["dảnh", "dảnh lúa", "dảnh mạ"], text: "Một thân cây lúa hoặc cây mạ. Cấy 2 dảnh/bụi nghĩa là mỗi bụi cấy 2 cây mạ." },
    { names: ["mạ", "cây mạ"], text: "Cây lúa non được gieo dày ở một chỗ, đủ tuổi thì đem cấy ra ruộng." },
    { names: ["mạ sân"], text: "Mạ gieo trên lớp bùn mỏng trải trên nilon hoặc nền phẳng. Đủ tuổi thì lật từng mảng đem cấy." },
    { names: ["mạ khay"], text: "Mạ gieo trong khay đựng đất, thường dùng cho máy cấy." },
    { names: ["cấy giặm", "cấy dặm"], text: "Cấy thêm mạ vào chỗ cây bị chết hoặc quá thưa." },
    { names: ["sạ", "gieo sạ"], text: "Gieo hạt giống thẳng xuống ruộng, không qua bước làm mạ và cấy." },
    { names: ["sạ hàng"], text: "Gieo hạt thành từng hàng đều nhau bằng công cụ kéo tay hoặc máy." },
    { names: ["sạ lan"], text: "Vãi hạt đều khắp mặt ruộng, không theo hàng." },
    { names: ["khử lẫn"], text: "Nhổ bỏ cây khác giống và lúa cỏ mọc lẫn trong ruộng để thóc thu về không bị lẫn." },
    { names: ["lúa cỏ", "lúa ma"], text: "Lúa dại mọc lẫn trong ruộng, tranh dinh dưỡng với lúa trồng và rụng hạt sớm nên vụ sau lại mọc." },
    { names: ["lúa lai"], text: "Giống tạo ra bằng cách lai hai dòng lúa khác nhau. Hạt thu được không nên giữ làm giống cho vụ sau." },
    { names: ["lúa thuần"], text: "Giống có đặc điểm ổn định qua các vụ, khác với lúa lai." },

    // Cây ngô
    { names: ["trỗ cờ", "cờ ngô", "trổ cờ"], text: "Lúc cụm hoa đực (gọi là cờ) mọc ra ở ngọn cây ngô." },
    { names: ["phun râu", "râu ngô"], text: "Lúc râu ngô mọc ra ở đầu bắp để nhận phấn. Râu là một phần của hoa cái." },
    { names: ["rút cờ"], text: "Bỏ cụm hoa đực ở ngọn trên một số cây ngô khi cờ vừa nhú." },
    { names: ["thụ phấn bổ sung"], text: "Người trồng tự lấy phấn rắc thêm lên râu ngô để bắp ít bị khuyết hạt." },

    // Làm đất, chăm sóc
    { names: ["phơi ải", "cày ải", "ải"], text: "Cày lật đất lên rồi để khô một thời gian, giúp đất tơi xốp và giảm mầm sâu bệnh, cỏ dại." },
    { names: ["bánh lồng"], text: "Bánh sắt dạng lồng lắp vào máy kéo, dùng để đi và đánh bùn trên ruộng nước." },
    { names: ["vun gốc"], text: "Kéo đất phủ vào quanh gốc để cây đứng vững và rễ phát triển." },
    { names: ["tủ gốc"], text: "Phủ rơm rạ, cỏ khô hoặc cây phân xanh quanh gốc để giữ ẩm và hạn chế cỏ dại." },
    { names: ["bấm ngọn"], text: "Ngắt phần ngọn để cây ra thêm cành hoặc cành khỏe hơn." },
    { names: ["hãm ngọn"], text: "Cắt ngọn khi cây đạt chiều cao mong muốn, để cây không cao thêm và dễ chăm sóc." },
    { names: ["tạo hình", "tạo tán"], text: "Cắt tỉa để cây có bộ khung thân và cành hợp lý, thoáng và dễ thu hái." },
    { names: ["cây che bóng"], text: "Cây trồng xen để che bớt nắng cho cây chính, thường gặp ở vườn cà phê và chè." },
    { names: ["cây thực sinh", "thực sinh"], text: "Cây trồng từ hạt, khác với cây ghép hoặc cây chiết." },
    { names: ["cây ghép", "ghép"], text: "Cây tạo ra bằng cách gắn chồi hoặc cành của giống tốt lên gốc của cây khác." },
    { names: ["tái canh"], text: "Trồng lại vườn cây mới trên đất đã trồng chính loại cây đó khi vườn cũ già cỗi." },
    { names: ["luân canh"], text: "Trồng luân phiên các loại cây khác nhau trên cùng mảnh đất qua các vụ." },
    { names: ["xen canh", "trồng xen"], text: "Trồng nhiều loại cây cùng lúc trên một mảnh đất." },

    // Phân bón
    { names: ["bón lót"], text: "Bón phân trước hoặc ngay khi gieo trồng, để cây có sẵn dinh dưỡng lúc mới lớn." },
    { names: ["bón thúc"], text: "Bón phân thêm khi cây đang lớn, thường chia thành nhiều lần." },
    { names: ["npk", "phân npk"], text: "Phân có đủ ba chất: đạm (N), lân (P) và kali (K). NPK 20-10-10 nghĩa là có 20% đạm, 10% lân và 10% kali, trong đó lân tính theo P2O5 và kali theo K2O." },
    { names: ["urê", "phân urê"], text: "Loại phân đạm phổ biến, chứa khoảng 46% đạm nguyên chất." },
    { names: ["kcl", "kali clorua"], text: "Loại phân kali phổ biến, chứa khoảng 60% K2O." },
    { names: ["phân chuồng"], text: "Phân gia súc, gia cầm, thường lẫn chất độn chuồng như rơm rạ." },
    { names: ["hoai mục", "phân hoai", "hoai"], text: "Phân đã ủ kỹ đến khi phân hủy, tơi và không còn mùi hôi. Dùng phân chưa hoai dễ làm hại rễ và mang mầm bệnh." },
    { names: ["phân xanh", "cây phân xanh"], text: "Cây (thường là họ đậu) được trồng rồi vùi xuống đất làm phân." },
    { names: ["compost", "phân compost"], text: "Phân hữu cơ làm từ rác thực vật, rơm rạ, phân chuồng đã ủ cho phân hủy." },
    { names: ["mùn", "chất mùn"], text: "Phần chất hữu cơ đã phân hủy trong đất, giúp đất tơi, giữ nước và giữ dinh dưỡng." },

    // Sâu bệnh, tiêu chuẩn
    { names: ["ipm", "quản lý dịch hại tổng hợp"], text: "Kết hợp nhiều cách để giữ sâu bệnh ở mức thấp: giống tốt, canh tác đúng, thiên địch, và chỉ dùng thuốc khi thật cần." },
    { names: ["thiên địch"], text: "Sinh vật có ích, ăn hoặc ký sinh lên sâu hại, ví dụ bọ rùa, nhện bắt mồi." },
    { names: ["tuyến trùng"], text: "Loài giun rất nhỏ sống trong đất, nhiều loại chích hút làm hỏng rễ cây." },
    { names: ["trichoderma", "nấm trichoderma"], text: "Loại nấm có ích, thường dùng để ủ phân và hạn chế nấm bệnh trong đất." },
    { names: ["béc phun"], text: "Đầu vòi của bình phun thuốc, quyết định tia thuốc to hay mịn." },
    { names: ["vietgap"], text: "Bộ tiêu chuẩn thực hành sản xuất nông nghiệp tốt của Việt Nam, để nông sản an toàn và truy được nguồn gốc." }
  ];
})();
