/* =========================================================
   lesson-images.js – Dữ liệu hình ảnh minh họa cho 33 bài giảng
   ========================================================= */
(function () {
  "use strict";

  window.AGRI_LESSON_IMAGES = [
    // Giáo trình 1: Kỹ thuật canh tác lúa (Bài 1–5)
    {
      lessonId: "l7",
      order: 1,
      sectionMatch: "3. Làm đất vụ Hè Thu",
      src: "../assets/images/lessons/rice/Bai_01_May_lam_dat_ruong_lua.jpg",
      width: 1000,
      height: 667,
      alt: "Máy kéo bánh lồng đang cày xới và làm đất trên ruộng lúa",
      caption: "Hình 1.1. Làm đất ruộng lúa bằng máy cơ giới."
    },
    {
      lessonId: "l8",
      order: 1,
      sectionMatch: "2. Cấy ở phía Bắc",
      src: "../assets/images/lessons/rice/Bai_02_Cay_ma_bang_tay.jpg",
      width: 960,
      height: 720,
      alt: "Nông dân đang cấy mạ lúa bằng tay trên ruộng ngập nước nông",
      caption: "Hình 2.1. Kỹ thuật cấy mạ bằng tay trên ruộng lúa."
    },
    {
      lessonId: "l9",
      order: 1,
      sectionMatch: "2. Quản lý nước trên lúa cấy",
      src: "../assets/images/lessons/rice/Bai_03_Ong_theo_doi_muc_nuoc.webp",
      width: 1200,
      height: 900,
      alt: "Ống nhựa đục lỗ cắm trên ruộng lúa để theo dõi mực nước tưới ngập khô xen kẽ",
      caption: "Hình 3.1. Ống theo dõi mực nước ruộng lúa phục vụ tưới ngập khô xen kẽ."
    },
    {
      lessonId: "l10",
      order: 1,
      sectionMatch: "3. Thời điểm bón cho lúa sạ",
      src: "../assets/images/lessons/rice/Bai_04_Bon_phan_cho_lua.jpg",
      width: 1200,
      height: 800,
      alt: "Nông dân rải phân bón thúc cho ruộng lúa đang giai đoạn đẻ nhánh",
      caption: "Hình 4.1. Bón phân thúc cho cây lúa theo từng giai đoạn sinh trưởng."
    },
    {
      lessonId: "l11",
      order: 1,
      sectionMatch: "2. Thu hoạch",
      src: "../assets/images/lessons/rice/Bai_05_May_gat_dap_lien_hop.jpg",
      width: 1024,
      height: 643,
      alt: "Máy gặt đập liên hợp đang thu hoạch lúa chín trên cánh đồng",
      caption: "Hình 5.1. Thu hoạch lúa bằng máy gặt đập liên hợp."
    },
    {
      lessonId: "l11",
      order: 2,
      sectionMatch: "3. Sấy và bảo quản",
      src: "../assets/images/lessons/rice/Bai_05_Phoi_thoc.jpg",
      width: 620,
      height: 420,
      alt: "Thóc sau thu hoạch được trải đều trên sân phơi dưới nắng",
      caption: "Hình 5.2. Phơi thóc sau thu hoạch để đạt độ ẩm bảo quản an toàn."
    },

    // Giáo trình 2: Kỹ thuật trồng và chăm sóc cà chua (Bài 6–10)
    {
      lessonId: "l12",
      order: 1,
      sectionMatch: "2. Điều kiện ngoại cảnh",
      src: "../assets/images/lessons/tomato/Bai_06_Ca_chua_ngoai_dong.jpg",
      width: 2048,
      height: 1367,
      alt: "Ruộng cà chua sinh trưởng khỏe mạnh ngoài đồng dưới ánh sáng tự nhiên",
      caption: "Hình 6.1. Ruộng cà chua phát triển trong điều kiện ngoại cảnh phù hợp."
    },
    {
      lessonId: "l13",
      order: 1,
      sectionMatch: "2. Tiêu chuẩn cây giống xuất vườn",
      src: "../assets/images/lessons/tomato/Bai_07_Cay_giong_ca_chua.jpg",
      width: 1000,
      height: 1000,
      alt: "Cây giống cà chua thân mập, lá xanh khỏe đạt tiêu chuẩn xuất vườn",
      caption: "Hình 7.1. Cây giống cà chua khỏe mạnh đạt tiêu chuẩn xuất vườn."
    },
    {
      lessonId: "l14",
      order: 1,
      sectionMatch: "3. Tưới nước",
      src: "../assets/images/lessons/tomato/Bai_08_Tuoi_nho_giot.jpg",
      width: 1200,
      height: 686,
      alt: "Hệ thống dây tưới nhỏ giọt đặt dọc theo gốc cây cà chua trên luống",
      caption: "Hình 8.1. Hệ thống tưới nhỏ giọt tiết kiệm nước cho cây cà chua."
    },
    {
      lessonId: "l15",
      order: 1,
      sectionMatch: "1. Làm giàn",
      src: "../assets/images/lessons/tomato/Bai_09_Gian_chu_A.jpg",
      width: 1024,
      height: 768,
      alt: "Giàn tre hình chữ A nâng đỡ thân cây cà chua trên luống",
      caption: "Hình 9.1. Giàn chữ A trong canh tác cà chua."
    },
    {
      lessonId: "l15",
      order: 2,
      sectionMatch: "2. Tỉa nhánh, tỉa hoa, quả, lá gốc",
      src: "../assets/images/lessons/tomato/Bai_09_Tia_choi_nach.jpg",
      width: 2000,
      height: 1226,
      alt: "Thao tác tỉa bỏ chồi nách mọc ở kẽ lá thân chính cây cà chua",
      caption: "Hình 9.2. Kỹ thuật tỉa chồi nách trên cây cà chua."
    },
    {
      lessonId: "l16",
      order: 1,
      sectionMatch: "2. Sâu, bệnh thường gặp",
      src: "../assets/images/lessons/tomato/Bai_10_Suong_mai_ca_chua.jpg",
      width: 1024,
      height: 682,
      alt: "Triệu chứng bệnh mốc sương gây đốm thối nâu trên quả và lá cà chua",
      caption: "Hình 10.1. Triệu chứng bệnh sương mai trên lá và quả cà chua."
    },
    {
      lessonId: "l16",
      order: 2,
      sectionMatch: "4. Thu hoạch",
      src: "../assets/images/lessons/tomato/Bai_10_Thu_hoach_ca_chua.jpg",
      width: 1024,
      height: 683,
      alt: "Thu hái quả cà chua chín đỏ đặt vào sọt thu hoạch tại vườn",
      caption: "Hình 10.2. Thu hoạch quả cà chua khi đạt độ chín thương phẩm."
    },

    // Giáo trình 3: Kỹ thuật trồng ngô (Bài 11–14)
    {
      lessonId: "l17",
      order: 1,
      sectionMatch: "1. Cấu tạo cây ngô",
      src: "../assets/images/lessons/corn/Bai_11_Rau_ngo_va_co_ngo.jpg",
      width: 1600,
      height: 1164,
      alt: "Hoa đực (cờ ngô) và hoa cái (râu ngô) trên cây ngô đang giai đoạn trỗ",
      caption: "Hình 11.1. Râu ngô và cờ ngô trong cấu tạo sinh sản của cây ngô."
    },
    {
      lessonId: "l18",
      order: 1,
      sectionMatch: "4. Làm đất",
      src: "../assets/images/lessons/corn/Bai_12_Dat_len_luong.jpg",
      width: 512,
      height: 384,
      alt: "Đất trồng được cày bừa tơi xốp và lên luống thoát nước",
      caption: "Hình 12.1. Làm đất lên luống thoát nước chuẩn bị trồng ngô."
    },
    {
      lessonId: "l19",
      order: 1,
      sectionMatch: "3. Xử lý và gieo hạt",
      src: "../assets/images/lessons/corn/Bai_13_Gieo_hat_ngo.jpg",
      width: 1200,
      height: 675,
      alt: "Gieo hạt giống ngô theo hàng và hốc đúng khoảng cách trên luống",
      caption: "Hình 13.1. Gieo hạt ngô đúng mật độ và khoảng cách trên luống."
    },
    {
      lessonId: "l20",
      order: 1,
      sectionMatch: "4. Thụ phấn bổ sung",
      src: "../assets/images/lessons/corn/Bai_14_Thu_phan_bo_sung.jpg",
      width: 1941,
      height: 1048,
      alt: "Thực hiện thụ phấn bổ sung bằng cách rung phấn từ cờ ngô vào râu ngô",
      caption: "Hình 14.1. Thụ phấn bổ sung giúp bắp ngô kết hạt đầy đặn."
    },

    // Giáo trình 4: Kỹ thuật tái canh cà phê (Bài 15–20)
    {
      lessonId: "l21",
      order: 1,
      sectionMatch: "2. Kỹ thuật làm đất",
      src: "../assets/images/lessons/coffee/Bai_15_Lam_dat_vuon_ca_phe.png",
      width: 750,
      height: 500,
      alt: "Cày xới, thu gom rễ cây cũ và chuẩn bị đất vườn tái canh cà phê",
      caption: "Hình 15.1. Cày xới, vệ sinh tàn dư và làm đất vườn cà phê tái canh."
    },
    {
      lessonId: "l22",
      order: 1,
      sectionMatch: "1. Cây giống thực sinh",
      src: "../assets/images/lessons/coffee/Bai_16_Vuon_uom_ca_phe.png",
      width: 1020,
      height: 680,
      alt: "Vườn ươm cây giống cà phê trong bầu dưới mái che lưới",
      caption: "Hình 16.1. Vườn ươm cây giống cà phê đạt chuẩn trước khi xuất vườn."
    },
    {
      lessonId: "l23",
      order: 1,
      sectionMatch: "2. Cây che bóng",
      src: "../assets/images/lessons/coffee/Bai_17_Cay_che_bong.jpg",
      width: 960,
      height: 720,
      alt: "Cây che bóng tán cao trồng xen trong vườn cà phê",
      caption: "Hình 17.1. Hệ thống cây che bóng giúp điều hòa tiểu khí hậu vườn cà phê."
    },
    {
      lessonId: "l24",
      order: 1,
      sectionMatch: "1. Tưới nước",
      src: "../assets/images/lessons/coffee/Bai_18_Tuoi_goc_ca_phe.jpg",
      width: 1000,
      height: 656,
      alt: "Tưới nước trực tiếp vào bồn gốc cây cà phê trong mùa khô",
      caption: "Hình 18.1. Tưới nước giữ ẩm cho gốc cà phê vào mùa khô."
    },
    {
      lessonId: "l25",
      order: 1,
      sectionMatch: "2. Rệp sáp hại quả",
      src: "../assets/images/lessons/coffee/Bai_19_Rep_sap_ca_phe.jpg",
      width: 1083,
      height: 670,
      alt: "Rệp sáp trắng bám thành chùm gây hại trên cuống và quả cà phê",
      caption: "Hình 19.1. Rệp sáp gây hại trên chùm quả cà phê."
    },
    {
      lessonId: "l26",
      order: 1,
      sectionMatch: "1. Bệnh gỉ sắt",
      src: "../assets/images/lessons/coffee/Bai_20_Benh_gi_sat.jpg",
      width: 737,
      height: 581,
      alt: "Các đốm bào tử màu vàng cam của bệnh gỉ sắt ở mặt dưới lá cà phê",
      caption: "Hình 20.1. Triệu chứng bệnh gỉ sắt trên lá cà phê."
    },

    // Giáo trình 5: Nông nghiệp hữu cơ (Bài 21–28)
    {
      lessonId: "l27",
      order: 1,
      sectionMatch: "1. Khái niệm",
      src: "../assets/images/lessons/organic/Bai_21_Nong_trai_huu_co.webp",
      width: 1000,
      height: 750,
      alt: "Toàn cảnh nông trại canh tác theo phương pháp hữu cơ đa dạng sinh học",
      caption: "Hình 21.1. Mô hình nông trại sản xuất nông nghiệp hữu cơ bền vững."
    },
    {
      lessonId: "l28",
      order: 1,
      sectionMatch: "3. Hệ sinh vật đất",
      src: "../assets/images/lessons/organic/Bai_22_Giun_dat_va_mun.jpg",
      width: 974,
      height: 630,
      alt: "Giun đất khỏe mạnh trong lớp đất giàu mùn hữu cơ tơi xốp",
      caption: "Hình 22.1. Giun đất và chất hữu cơ mùn giúp cải tạo độ phì nhiêu của đất."
    },
    {
      lessonId: "l29",
      order: 1,
      sectionMatch: "4. Ủ phân chuồng",
      src: "../assets/images/lessons/organic/Bai_23_Dao_tron_phan_u.jpg",
      width: 680,
      height: 398,
      alt: "Đảo trộn đống ủ phân hữu cơ giúp cung cấp oxy cho vi sinh vật phân giải",
      caption: "Hình 23.1. Đảo trộn đống ủ phân hữu cơ giúp tăng tốc độ phân hủy hiếu khí."
    },
    {
      lessonId: "l30",
      order: 1,
      sectionMatch: "3. Xen canh",
      src: "../assets/images/lessons/organic/Bai_24_Xen_canh_ngo_dau.jpg",
      width: 640,
      height: 480,
      alt: "Cây ngô trồng xen canh với cây họ đậu giúp che phủ đất và cố định đạm",
      caption: "Hình 24.1. Mô hình trồng xen canh cây ngô và cây họ đậu."
    },
    {
      lessonId: "l31",
      order: 1,
      sectionMatch: "5. Thu hái và chế biến",
      src: "../assets/images/lessons/organic/Bai_25_Hai_che.jpg",
      width: 1600,
      height: 895,
      alt: "Người trồng chè thu hái búp chè non trên nương chè hữu cơ",
      caption: "Hình 25.1. Thu hái búp chè hữu cơ đúng quy cách (1 tôm 2 lá)."
    },
    {
      lessonId: "l32",
      order: 1,
      sectionMatch: "1. Điều kiện sản xuất",
      src: "../assets/images/lessons/organic/Bai_26_Luong_rau_huu_co.webp",
      width: 800,
      height: 533,
      alt: "Các luống rau xanh được canh tác sạch theo tiêu chuẩn hữu cơ",
      caption: "Hình 26.1. Luống rau sản xuất theo quy trình nông nghiệp hữu cơ."
    },
    {
      lessonId: "l33",
      order: 1,
      sectionMatch: "3. Ký sinh và bắt mồi",
      src: "../assets/images/lessons/organic/Bai_27_Bo_rua_an_rep.jpg",
      width: 1920,
      height: 1440,
      alt: "Bọ rùa thiên địch đang ăn rệp muội trên thân lá cây trồng",
      caption: "Hình 27.1. Thiên địch bọ rùa tiêu diệt rệp hại cây trồng."
    },
    {
      lessonId: "l33",
      order: 2,
      sectionMatch: "4. Biện pháp vật lý",
      src: "../assets/images/lessons/organic/Bai_27_Bay_dinh_vang.jpg",
      width: 1000,
      height: 1000,
      alt: "Bẫy dính màu vàng treo trong vườn để thu hút và bẫy côn trùng gây hại",
      caption: "Hình 27.2. Sử dụng bẫy dính màu vàng để thu hút và kiểm soát côn trùng."
    },
    {
      lessonId: "l34",
      order: 1,
      sectionMatch: "4. Yêu cầu chung",
      src: "../assets/images/lessons/organic/Bai_28_Truy_xuat_nguon_goc.jpg",
      width: 700,
      height: 467,
      alt: "Tem nhãn mã QR truy xuất nguồn gốc gắn trên sản phẩm nông sản đạt chuẩn",
      caption: "Hình 28.1. Ghi chép nhật ký và tem truy xuất nguồn gốc nông sản đạt chuẩn."
    },

    // 04 Bài giảng liên quan
    {
      lessonId: "l1",
      order: 1,
      sectionMatch: "4. Quản lý nước và sâu bệnh",
      src: "../assets/images/lessons/related/LQ_01_Tham_dong_lua.jpg",
      width: 2560,
      height: 1920,
      alt: "Nông dân kiểm tra mực nước và tình hình sâu bệnh trên ruộng lúa",
      caption: "Hình LQ01.1. Kiểm tra đồng ruộng định kỳ để quản lý nước và sâu bệnh."
    },
    {
      lessonId: "l2",
      order: 1,
      sectionMatch: "Rầy nâu",
      compareGroup: "lq02-pests",
      src: "../assets/images/lessons/related/LQ_02_Sau_cuon_la.jpg",
      width: 900,
      height: 545,
      alt: "Sâu cuốn lá nhỏ và lá lúa bị cuốn thành ống dọc",
      caption: "Hình LQ02.1. Sâu cuốn lá nhỏ và triệu chứng lá lúa bị cuốn ống."
    },
    {
      lessonId: "l2",
      order: 2,
      sectionMatch: "Rầy nâu",
      compareGroup: "lq02-pests",
      src: "../assets/images/lessons/related/LQ_02_Ray_nau.jpg",
      width: 1024,
      height: 961,
      alt: "Rầy nâu mật độ cao bám quanh gốc lúa chích hút nhựa cây",
      caption: "Hình LQ02.2. Rầy nâu tập trung chích hút quanh gốc cây lúa."
    },
    {
      lessonId: "l3",
      order: 1,
      sectionMatch: "Chăm sóc",
      src: "../assets/images/lessons/related/LQ_03_Ca_chua_vu_dong.jpg",
      width: 2048,
      height: 1536,
      alt: "Vườn cà chua vụ Đông được làm giàn gọn gàng và phát triển tốt",
      caption: "Hình LQ03.1. Vườn cà chua vụ Đông được làm giàn và chăm sóc đúng kỹ thuật."
    },
    {
      lessonId: "l5",
      order: 1,
      sectionMatch: "Bón cách gốc",
      src: "../assets/images/lessons/related/LQ_04_Bon_thuc_cho_ngo.jpg",
      width: 1920,
      height: 1600,
      alt: "Bón phân thúc dọc theo hàng ngô kết hợp vun gốc",
      caption: "Hình LQ04.1. Bón phân thúc kết hợp vun gốc cho cây ngô."
    },

    // 01 Bài giảng ngoài giáo trình (Khác)
    {
      lessonId: "l4",
      order: 1,
      sectionMatch: "Chuồng trại",
      src: "../assets/images/lessons/other/Khac_01_Ga_tha_vuon.jpg",
      width: 768,
      height: 540,
      alt: "Đàn gà thả vườn khỏe mạnh trong khu vực có lưới quây an toàn sinh học",
      caption: "Hình K01.1. Mô hình chăn nuôi gà thả vườn có lưới quây an toàn sinh học."
    }
  ];
})();
