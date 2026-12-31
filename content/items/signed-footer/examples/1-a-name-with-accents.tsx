"use client";

import { SignedFooter } from "@/components/ui/some-uiux/signed-footer/signed-footer";

export const title = "A name with accents";

const noNav = (_href: string, e: { preventDefault: () => void }) => e.preventDefault();

export default function Example() {
  return (
    <div lang="vi" className="overflow-hidden rounded-2xl border">
      <SignedFooter
        name="Nguyễn Thảo Vy"
        href="#dau-trang"
        tagline="Ảnh cưới và ảnh gia đình, chụp bằng ánh sáng có sẵn."
        columns={[
          {
            title: "Ảnh",
            links: [
              { label: "Đám cưới", href: "#cuoi" },
              { label: "Gia đình", href: "#gia-dinh" },
              { label: "Phố buổi sớm", href: "#pho" },
            ],
          },
          {
            title: "Liên hệ",
            links: [
              { label: "Đặt lịch chụp", href: "#dat-lich" },
              { label: "Bảng giá", href: "#gia" },
              { label: "Câu hỏi thường gặp", href: "#hoi-dap" },
            ],
          },
        ]}
        copyright="© 2026 Nguyễn Thảo Vy"
        onNavigate={noNav}
        className="border-t-0"
      />
    </div>
  );
}
