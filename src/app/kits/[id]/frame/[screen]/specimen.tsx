/** The kit's fonts on one sheet, in Vietnamese: capitals with stacked accents are what a font or a tight line cuts first. */
export function Specimen({ mono }: { mono: boolean }) {
  return (
    <main lang="vi" className="mx-auto flex max-w-4xl flex-col gap-10 px-6 py-16">
      <h1 className="font-heading text-[60px] leading-tight font-semibold tracking-tight">Mở cửa sổ, ngắm đường phố Huế. ẨM THỰC, NGHỀ GỖ, LỄ HỘI</h1>
      <h2 className="font-heading text-3xl leading-tight font-semibold">Những buổi chiều rực rỡ ở phố cổ Hội An</h2>
      <p className="max-w-2xl text-base leading-7">
        Quán nhỏ mở từ sáu giờ sáng, phục vụ phở, bún bò và cà phê sữa đá. Khách quen thường ngồi ở bậc thềm, kể chuyện cũ và đợi cơn mưa rào đi qua. <strong>Thứ Bảy đóng cửa lúc 21:30.</strong> <em>Nhớ gọi trước để giữ chỗ.</em>
      </p>
      <p className="max-w-2xl text-sm text-muted-foreground">Ặ Ẵ Ẩ Ẫ Ề Ể Ễ Ệ Ổ Ỗ Ộ Ở Ỡ Ợ Ử Ữ Ự Ỷ Ỹ Ỵ Đ · ặ ẵ ẩ ẫ ề ể ễ ệ ổ ỗ ộ ở ỡ ợ ử ữ ự ỷ ỹ ỵ đ · 0123456789 · 1.250.000 ₫</p>
      {mono && <pre className="overflow-x-auto rounded-lg border bg-muted p-4 font-mono text-sm leading-6">{'const lời_chào = "Xin chào, thế giới"; // 0O 1lI => !='}</pre>}
    </main>
  );
}
