/* ============================================================================
   HƯỚNG DẪN TÙY CHỈNH NHANH (Không cần biết lập trình)
   ----------------------------------------------------------------------------
   1. Mật mã mở khóa: sửa 8 chữ số ở dòng "passcode" (mặc định "02032008").
   2. Đổi chữ: chỉ sửa phần chữ nằm BÊN TRONG DẤU NGOẶC KÉP " ... "
      (giữ nguyên dấu ngoặc kép, dấu phẩy và các dấu ngoặc [ ] { }).
   3. Đổi ảnh người yêu: chép 6 tấm ảnh (.jpg / .png / .webp) vào thư mục
      "images/", rồi sửa tên file ở dòng "image:", ví dụ:
         image: "images/anh-1.jpg",
   4. Thêm nhạc Giáng Sinh riêng: chép file .mp3 vào thư mục "music/" rồi ghi
      tên file vào dòng "customMusic:", ví dụ:
         customMusic: "music/giang-sinh.mp3",
      Nếu để trống "" thì web tự phát bản hòa tấu Hộp Nhạc Giáng Sinh tích hợp
      ngay khi người yêu nhập đúng mật mã (chạy mượt cả trên iPhone).
   ============================================================================ */

window.NOEL_CONFIG = {
  // Mật mã 8 chữ số để mở cây thông Giáng Sinh
  passcode: "02032008",
  lockTitle: "Mùa Đông Của Riêng Hai Ta",
  lockSubtitle: "Nhập mật mã kỷ niệm gồm 8 chữ số để thắp sáng cây thông & bật nhạc",
  lockHint: "Gợi ý nhỏ: ngày đặc biệt của chúng mình ♥",

  pageTitle: "Đêm Đông Ánh Sao 3D — Gửi Người Thương",
  headline: "Merry Christmas",
  recipient: "Gửi người thương của anh",

  // Để trống "" để dùng bản hòa tấu Giáng Sinh tự động tích hợp sẵn,
  // hoặc điền đường dẫn file .mp3 của bạn (ví dụ "music/noel.mp3")
  customMusic: "",

  // 6 Hộp quà 3D với 6 kiểu dáng hộp & chất liệu riêng biệt quanh gốc cây
  gifts: [
    {
      id: 1,
      tag: "Món quà #1",
      date: "Kỷ niệm đầu tiên",
      title: "Khoảnh khắc ánh mắt chạm nhau",
      image: "images/gift-1.svg",
      caption: "Thay bằng tấm ảnh đầu tiên của em tại đây ♥",
      message:
        "Giữa mùa đông lạnh giá, chỉ cần nhìn thấy nụ cười của em là cả thế giới quanh anh bỗng bừng sáng ấm áp. Cảm ơn em vì đã xuất hiện thật dịu dàng trong cuộc đời anh.",
      boxVariant: "crimson-tower"
    },
    {
      id: 2,
      tag: "Món quà #2",
      date: "Buổi tối ấm áp",
      title: "Ly cacao nóng và những câu chuyện nhỏ",
      image: "images/gift-2.svg",
      caption: "Một buổi hẹn hò đáng nhớ của tụi mình ♥",
      message:
        "Anh thích nhất cảm giác cùng em ngồi cạnh nhau, kể những chuyện vu vơ chẳng đầu chẳng cuối mà vẫn thấy bình yên đến lạ. Mong mùa đông nào cũng có em ngồi kế bên như thế.",
      boxVariant: "emerald-round"
    },
    {
      id: 3,
      tag: "Món quà #3",
      date: "Bầu trời riêng",
      title: "Ngàn vì sao đêm nay chỉ sáng vì em",
      image: "images/gift-3.svg",
      caption: "Ảnh em cười rạng rỡ dưới ánh đèn ♥",
      message:
        "Chúc cô gái của anh luôn rạng rỡ, bình an và được yêu thương thật nhiều. Dù ngoài kia có bận rộn đến đâu, anh vẫn luôn là nơi bình yên để em tựa vào.",
      boxVariant: "gold-chest"
    },
    {
      id: 4,
      tag: "Món quà #4",
      date: "Đôi tay ấm mùa đông",
      title: "Giữ chặt tay nhau đi qua gió lạnh",
      image: "images/gift-4.svg",
      caption: "Tấm ảnh dễ thương nhất của em ♥",
      message:
        "Gió mùa đông có thổi mạnh thêm chút nữa cũng không sao, vì đã có bàn tay anh ở đây giữ ấm cho em rồi. Nhớ mặc thật ấm và giữ gìn sức khỏe nhé em yêu.",
      boxVariant: "rosegold-hex"
    },
    {
      id: 5,
      tag: "Món quà #5",
      date: "Những ngày lung linh",
      title: "Mỗi kỷ niệm đều là một món quà",
      image: "images/gift-5.svg",
      caption: "Khoảnh khắc ngọt ngào của hai đứa ♥",
      message:
        "Cảm ơn em đã luôn kiên nhẫn, bao dung và đồng hành cùng anh qua từng ngày nắng cũng như ngày mưa. Mỗi bức ảnh có em đều là báu vật mà anh nâng niu nhất.",
      boxVariant: "sapphire-star"
    },
    {
      id: 6,
      tag: "Món quà #6",
      date: "Giáng Sinh năm nay",
      title: "Điều ước dưới cây thông Noel",
      image: "images/gift-6.svg",
      caption: "Giáng Sinh ấm áp bên nhau ♥",
      message:
        "Nếu ông già Noel hỏi anh muốn điều ước gì cho năm mới, anh chỉ ước nụ cười của em luôn hiện diện trong mọi kế hoạch tương lai của chúng mình. Giáng Sinh an lành nhé, người anh thương!",
      boxVariant: "plaid-holly"
    }
  ],

  // 4 Lời chúc nhỏ khi bấm vào 4 chiếc tất vớ trên cây thông 3D
  stockingNotes: [
    "🧦 Chiếc tất nhỏ thì thầm: Hôm nay em xinh lắm, đừng quên mỉm cười thật tươi nhé!",
    "🧦 Tất len ấm áp: Chúc em một mùa đông luôn bình yên và được yêu thương thật nhiều ♥",
    "🧦 Tất đỏ gửi gắm: Có một người đang nhớ em rất nhiều ngay lúc này đó ✨",
    "🧦 Bí mật nhỏ: Mở đủ 6 hộp quà dưới gốc cây để thắp sáng lá thư bí mật trên ngôi sao nha!"
  ],

  // Lời chúc nhỏ khi bấm vào những quả châu đỏ, hồng, vàng, xanh trên cây thông 3D
  baubleNotes: [
    "✨ Quả châu may mắn: Chúc cô gái của anh luôn rạng rỡ như ánh sao đêm nay!",
    "💖 Lời chúc nhỏ: Mong mọi điều dịu dàng nhất đều tìm đến bên em mùa Giáng Sinh này.",
    "❄️ Mùa đông chẳng còn lạnh khi có em mỉm cười cạnh bên ♥",
    "🌟 Chúc em luôn khỏe mạnh, ăn ngon ngủ yên và ít phải muộn phiền nhé!",
    "🎀 Cảm ơn em vì đã luôn là điều tuyệt vời nhất trong năm của anh.",
    "✨ Giáng Sinh an lành! Chỉ cần em vui là anh cũng thấy ấm áp cả mùa đông.",
    "💌 Mỗi ngày bên em đều giống như một món quà Noel sớm vậy đó ♥",
    "🧣 Trời trở gió rồi, ra đường nhớ mặc thật ấm nhé người anh thương!",
    "🔔 Tiếng chuông ngân lên như lời chúc hai đứa mãi nắm tay thật chặt.",
    "🌷 Mong nụ cười xinh đẹp này sẽ luôn nở trên môi em mỗi ngày!",
    "⭐ Em chính là ngôi sao sáng nhất trong bầu trời của riêng anh.",
    "🎁 Điều ước đêm Noel: Năm nay, năm sau và thật nhiều năm nữa vẫn có nhau ♥"
  ],

  // Lá thư bí mật mở khóa sau khi mở đủ cả 6 hộp quà
  secretLetter: {
    badge: "Lá Thư Bí Mật Đêm Giáng Sinh",
    title: "Gửi người con gái anh thương nhất",
    paragraphs: [
      "Em à, cảm ơn em đã mở hết tất cả những hộp quà nhỏ quanh cây thông này. Mỗi bức ảnh là một mảnh ký ức lung linh, còn món quà lớn nhất đối với anh chính là có em ở hiện tại.",
      "Anh biết mình đôi lúc còn vụng về, nhưng tình cảm dành cho em thì luôn chân thành và trọn vẹn. Mong rằng không chỉ mùa Giáng Sinh năm nay, mà thật nhiều mùa đông sau nữa, anh vẫn được nắm tay em dưới ánh đèn rực rỡ như thế này.",
      "Chúc em một mùa Giáng Sinh thật ấm áp, bình an và ngập tràn hạnh phúc bên anh."
    ],
    signature: "Thương em thật nhiều ♥"
  }
};
