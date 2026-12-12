/* ============================================================================
   HƯỚNG DẪN TÙY CHỈNH NHANH (Không cần biết lập trình)
   ----------------------------------------------------------------------------
   1. Mật mã mở khóa: sửa 8 chữ số ở dòng "passcode" (mặc định "19092026").
   2. Đổi chữ: chỉ sửa phần chữ nằm BÊN TRONG DẤU NGOẶC KÉP " ... "
      (giữ nguyên dấu ngoặc kép, dấu phẩy và các dấu ngoặc [ ] { }).
   3. Đổi ảnh người yêu: chép 9 tấm ảnh (.jpg / .png / .webp) vào thư mục
      "images/", rồi sửa tên file ở dòng "image:", ví dụ:
         image: "images/gift-1.jpg",
   4. Thêm nhạc Giáng Sinh riêng: chép file .mp3 vào thư mục "music/" rồi ghi
      tên file vào dòng "customMusic:", ví dụ:
         customMusic: "music/giang-sinh.mp3",
      Nếu để trống "" thì web tự phát bản hòa tấu Giáng Sinh tích hợp
      ngay khi người yêu nhập đúng mật mã (chạy mượt cả trên iPhone).
   ============================================================================ */

window.NOEL_CONFIG = {
  // Mật mã 8 chữ số để mở cây thông Giáng Sinh
  passcode: "19092026",
  lockTitle: "Mùa Đông Của Riêng Hai Ta",
  lockSubtitle: "Nhập mật mã kỷ niệm gồm 8 chữ số để thắp sáng cây thông & bật nhạc",
  lockHint: "Gợi ý nhỏ: ngày đặc biệt của anh và Nhung ♥",

  pageTitle: "Đêm Đông Ánh Sao - gửi bé Nhung của anh",
  headline: "Merry Christmas",
  recipient: "Gửi Nhung — người thương của anh ♥",

  // Để trống "" để dùng bản hòa tấu Giáng Sinh tự động tích hợp sẵn,
  // hoặc điền đường dẫn file .mp3 của bạn (ví dụ "music/noel.mp3")
  customMusic: "",

  // 9 Hộp quà 3D với 9 kiểu dáng hộp & chất liệu riêng biệt quanh gốc cây
  gifts: [
    {
      id: 1,
      tag: "Món quà #1",
      date: "Nét đáng yêu nhất",
      title: "Khoảnh khắc cute làm tim anh tan chảy",
      image: "images/gift-1.jpg",
      caption: "Em bé Nhung cute nhất hệ mặt trời của anh ♥",
      message:
        "Trong album của anh có rất nhiều hình, nhưng tấm ảnh nháy mắt tinh nghịch này lúc nào cũng khiến anh bật cười ngay lập tức. Dù một ngày có mệt đến đâu, chỉ cần nhìn thấy nét đáng yêu này của em là mọi muộn phiền đều tan biến hết.",
      boxVariant: "crimson-tower"
    },
    {
      id: 2,
      tag: "Món quà #2",
      date: "Sinh nhật đáng nhớ",
      title: "Ngày sinh nhật ngập tràn bất ngờ từ em",
      image: "images/gift-2.jpg",
      caption: "Cảm ơn em vì sinh nhật trọn vẹn nhất ♥",
      message:
        "Anh vẫn nhớ như in cảm giác hạnh phúc hôm sinh nhật mình, được đi cạnh em và vỡ òa trước từng món quà nhỏ đầy tâm huyết em bí mật chuẩn bị. Món quà lớn nhất ngày hôm đó chính là sự chu đáo và tình cảm em dành cho anh.",
      boxVariant: "emerald-round"
    },
    {
      id: 3,
      tag: "Món quà #3",
      date: "Khởi đầu của hai ta",
      title: "Cái nắm tay khi chính thức gọi nhau là người yêu",
      image: "images/gift-3.jpg",
      caption: "Bàn tay nhỏ mà anh muốn nắm suốt chặng đường dài ♥",
      message:
        "Khoảnh khắc đan chặt tay nhau và chính thức trở thành người yêu là giây phút anh trân trọng mãi về sau. Từ hôm ấy, mùa đông của anh không còn lạnh nữa vì đã có bàn tay nhỏ xíu này luôn ở ngay cạnh bên.",
      boxVariant: "gold-chest"
    },
    {
      id: 4,
      tag: "Món quà #4",
      date: "Buổi hẹn hò ngọt ngào",
      title: "Một buổi đi date đầy ắp tiếng cười",
      image: "images/gift-4.jpg",
      caption: "Đi đâu cũng vui, miễn là đi cùng em ♥",
      message:
        "Chỉ cần được ngồi cạnh em, chụp chung một kiểu ảnh chu môi đáng yêu như thế này thôi là đã thành một buổi hẹn hò hoàn hảo rồi. Anh luôn mong tụi mình sẽ còn thật nhiều buổi đi date bình yên và rộn rã tiếng cười như thế nữa.",
      boxVariant: "rosegold-hex"
    },
    {
      id: 5,
      tag: "Món quà #5",
      date: "Kèo Dookki dỗ dành",
      title: "Bữa Dookki ngọt hơn cả sốt tokbokki",
      image: "images/gift-5.jpg",
      caption: "Dỗ em bé Nhung hết dỗi bằng một nồi Dookki thật ngon ♥",
      message:
        "Nhớ hôm đó có cô bé giận dỗi làm anh phải cuống quýt tìm cách dỗ dành bằng một bữa Dookki thiệt no nê. Nhìn em vừa ăn ngon lành vừa cười tít mắt là anh thấy công sức dỗ em bé đáng yêu nhất quả đất này đều xứng đáng hết.",
      boxVariant: "sapphire-star"
    },
    {
      id: 6,
      tag: "Món quà #6",
      date: "Cô gái tuyệt vời nhất",
      title: "Người yêu xinh đẹp và dịu dàng của anh",
      image: "images/gift-6.jpg",
      caption: "Nhung xinh đẹp, đáng yêu và là điều tuyệt vời nhất với anh ♥",
      message:
        "Mỗi lần nhìn tấm ảnh này anh đều thầm cảm ơn vì cô gái xinh đẹp, dịu dàng và tuyệt vời đến thế lại chọn nắm tay anh. Với anh, em không chỉ là người yêu mà còn là nguồn động lực ấm áp nhất mỗi ngày.",
      boxVariant: "plaid-holly"
    },
    {
      id: 7,
      tag: "Món quà #7",
      date: "Món quà khung ảnh sinh nhật",
      title: "Hai đứa mình phiên bản hồi nhỏ",
      image: "images/gift-7.jpg",
      caption: "Khung ảnh tuổi thơ em tự tay làm tặng anh ♥",
      message:
        "Trong tất cả những món quà sinh nhật em tặng, anh xúc động nhất là khung ảnh ghép hai đứa mình hồi còn bé xíu này. Nhìn hai em bé nắm tay nhau ngây ngô như thể tụi mình đã có duyên tìm về bên nhau từ tận ngày xưa vậy.",
      boxVariant: "velvet-plum"
    },
    {
      id: 8,
      tag: "Món quà #8",
      date: "Ngày đầu rung động",
      title: "Nàng thơ từ những ngày đầu mới quen",
      image: "images/gift-8.jpg",
      caption: "Nàng thơ Nhung khiến anh thương thầm từ ánh nhìn đầu tiên ♥",
      message:
        "Từ những ngày đầu mới quen khi hai đứa còn chưa là người yêu, tấm ảnh dịu dàng như nàng thơ này đã làm tim anh lỡ mất một nhịp. Không ngờ cô gái anh từng rung động thầm kín ấy giờ lại trở thành người thương của riêng anh.",
      boxVariant: "frost-pearl"
    },
    {
      id: 9,
      tag: "Món quà #9",
      date: "Đêm study date đáng nhớ",
      title: "Thức trọn cả đêm học bài cùng nhau",
      image: "images/gift-9.jpg",
      caption: "Mệt nhưng vui vì có em đồng hành cả đêm ♥",
      message:
        "Nhớ đêm study date tụi mình thức trắng bên màn hình laptop cùng học bài. Có hơi buồn ngủ thật, nhưng cứ quay sang thấy Nhung vẫn ngồi cạnh cố gắng cùng anh là mọi áp lực đều tan biến hết. Chúc hai đứa mình luôn học thật tốt và đồng hành cùng nhau thật lâu nhé!",
      boxVariant: "amber-ribbon"
    }
  ],

  // 4 Lời chúc nhỏ khi bấm vào 4 chiếc tất vớ trên cây thông 3D
  stockingNotes: [
    "🧦 Chiếc tất nhỏ thì thầm: Hôm nay Nhung xinh lắm, đừng quên mỉm cười thật tươi nhé!",
    "🧦 Tất len ấm áp: Chúc em một mùa đông luôn bình yên và được yêu thương thật nhiều ♥",
    "🧦 Tất đỏ gửi gắm: Có một người đang nhớ em rất nhiều ngay lúc này đó ✨",
    "🧦 Bí mật nhỏ: Mở đủ 9 hộp quà dưới gốc cây để thắp sáng lá thư bí mật trên ngôi sao nha!"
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

  // Lá thư bí mật mở khóa sau khi mở đủ cả 9 hộp quà
  secretLetter: {
    badge: "Lá Thư Bí Mật Đêm Giáng Sinh",
    title: "Gửi Nhung — người con gái anh thương nhất",
    paragraphs: [
      "Nhung à, cảm ơn em đã mở hết tất cả những hộp quà nhỏ quanh cây thông này. Mỗi bức ảnh là một mảnh ký ức lung linh, còn món quà lớn nhất đối với anh chính là có em ở hiện tại.",
      "Anh biết mình đôi lúc còn vụng về, nhưng tình cảm dành cho em thì luôn chân thành và trọn vẹn. Mong rằng không chỉ mùa Giáng Sinh năm nay, mà thật nhiều mùa đông sau nữa, anh vẫn được nắm tay em dưới ánh đèn rực rỡ như thế này.",
      "Chúc em một mùa Giáng Sinh thật ấm áp, bình an và ngập tràn hạnh phúc bên anh."
    ],
    signature: "Thương em thật nhiều ♥"
  }
};
