<div align="center">
  <img src="apps/web/public/icons/icon-512x512.svg" alt="Logo VeXeViet" width="84" height="84" />
  <h1>VeXeViet Frontend</h1>
  <p>
    <strong>Nền tảng đặt vé xe khách liên tỉnh, bản đồ du lịch 59 điểm đến, Camera 360° thực tế và cổng điều hành nhà xe.</strong>
  </p>
  <p>
    Monorepo Turborepo gồm 2 ứng dụng Next.js 14 App Router độc lập (<code>apps/web</code> cho hành khách và <code>apps/admin</code> cho quản trị viên cùng đối tác nhà xe), dùng chung 4 gói workspace TypeScript và kết nối trực tiếp tới microservices <a href="https://github.com/BenWork17/vexeviet-be">vexeviet-be</a>.
  </p>

  <p>
    <a href="https://vexere.phangiabao.cv"><img src="https://img.shields.io/badge/Web_Demo-vexere.phangiabao.cv-EA580C?logo=vercel&logoColor=white" alt="VeXeViet Web Production" /></a>
    <a href="https://admin-vexere.phangiabao.cv"><img src="https://img.shields.io/badge/Admin_Demo-admin--vexere.phangiabao.cv-1E293B?logo=vercel&logoColor=white" alt="VeXeViet Admin Production" /></a>
    <img src="https://img.shields.io/badge/Next.js-14.1_App_Router-000000?logo=nextdotjs&logoColor=white" alt="Next.js 14.1" />
    <img src="https://img.shields.io/badge/React-18.2-61DAFB?logo=react&logoColor=black" alt="React 18.2" />
    <img src="https://img.shields.io/badge/TypeScript-5.3-3178C6?logo=typescript&logoColor=white" alt="TypeScript 5.3" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4.1-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4.1" />
    <img src="https://img.shields.io/badge/Turborepo-pnpm_8-EF4444?logo=turborepo&logoColor=white" alt="Turborepo pnpm 8" />
  </p>

  <p>
    <a href="#tính-năng-chính">Tính năng</a> ·
    <a href="#giao-diện-ứng-dụng">Giao diện</a> ·
    <a href="#demo-trực-tuyến">Demo trực tuyến</a> ·
    <a href="#cài-đặt-nhanh">Cài đặt nhanh</a> ·
    <a href="#kiến-trúc-hệ-thống">Kiến trúc</a> ·
    <a href="#biên-dịch-và-kiểm-thử">Kiểm thử</a> ·
    <a href="#khắc-phục-sự-cố">Sự cố</a>
  </p>
</div>

<p align="center">
  <img src="docs/screenshots/web-home.jpg" alt="Trang chủ đặt vé xe khách liên tỉnh VeXeViet" width="100%" />
  <br />
  <em>Ứng dụng hành khách VeXeViet (apps/web): tìm tuyến liên tỉnh trên 63 tỉnh thành, sơ đồ chọn ghế 2D/3D, bản đồ du lịch 1.194 địa danh, Camera 360° và trợ lý AI toàn cục.</em>
</p>

---

## Tính năng chính

VeXeViet Frontend tách biệt trải nghiệm hành khách và công cụ vận hành doanh nghiệp trên cùng một tầng hợp đồng API (`@vexeviet/api-client`, `@vexeviet/types`):

- **Tìm kiếm tuyến xe và dải giá 7 ngày**: Tra cứu hành trình một chiều hoặc khứ hồi giữa 63 tỉnh thành, xem giá thấp nhất từng ngày qua `/api/v1/routes/min-prices`, lọc theo khung giờ xuất bến, mức giá, nhà xe, tiện ích và 4 dòng xe (`STANDARD`, `VIP`, `LIMOUSINE`, `SLEEPER`).
- **Sơ đồ chọn ghế 2D và 3D theo 7 mẫu xe thực tế**: Hỗ trợ xem ghế không cần đăng nhập, tự nhận diện bố cục vật lý của `SLEEPER_42`, `SLEEPER_34`, `LIMOUSINE_20`, `LIMOUSINE_22`, `LIMOUSINE_34`, `VIP_29` và `STANDARD_45`; chuyển đổi góc nhìn 2D/3D cho xe giường nằm 2 tầng kèm bộ gợi ý vị trí ngồi (`SmartSeatRecommenderBar`).
- **Giữ chỗ có thời hạn, thanh toán VNPay / VietQR và vé PWA ngoại tuyến**: Khoá ghế tạm thời qua Redis lock, chọn điểm đón/trả chi tiết, kiểm tra mã giảm giá (`/api/v1/vouchers/validate`), thanh toán VNPay hoặc chuyển khoản VietQR, lưu thẻ lên xe mã QR xem ngoại tuyến (`@ducanh2912/next-pwa`), tra cứu mã `VXV...` không cần đăng nhập và tạo liên kết chia sẻ chuyến đi ký HMAC (`/trip-share/[token]`).
- **Trang Khám phá tối giản và 39 góc Camera 360° chuẩn hướng**: Bố cục thẻ ảnh ít chữ theo nguyên tắc phân tầng thông tin, 39 góc Street View 360° và Bay 3D cho 12 điểm đến trọng điểm (đã hiệu chỉnh góc ngẩng `cbp=12` và toạ độ danh thắng), khung nhìn kính nổi chiếm trên 90% viewport cùng modal chia 3 tab (`Tổng quan`, `Điểm nổi bật`, `Mẹo & Di chuyển`).
- **Bản đồ du lịch 59 điểm đến (1.194 địa danh) và Chatbot AI Hybrid RAG**: Hiển thị 3 lớp bản đồ nền miễn phí bằng MapLibre GL 6 (OpenFreeMap Liberty, Esri Topo, Esri Satellite) không cần API key; phân bố đều 3 miền (17 trung tâm du lịch lớn đạt 50 địa điểm mỗi nơi), lập lịch trình nhiều ngày nối thẳng sang trang đặt vé và hỏi đáp qua nút **Trợ lý AI** nổi toàn cục kết nối `/api/v1/travel/rag/ask`.
- **Cổng quản trị và đối tác nhà xe (`apps/admin`)**: Phân quyền tách biệt theo JWT (`ADMIN` quản trị toàn sàn 25 nhà xe; `OPERATOR` chỉ thao tác trên tuyến, khoá ghế bảo trì, đơn vé và doanh thu của đơn vị), bố cục Horizon với bộ biểu đồ SVG tự xây dựng, ngăn kéo chi tiết, đối soát thanh toán lệch trạng thái (`Reconciliation`), quản lý ảnh đội xe trên Cloudinary CDN, nhật ký kiểm toán và thanh lệnh nhanh `Ctrl+K`.

### Ma trận ứng dụng và phân hệ

| Phân hệ | Đường dẫn chính | Đối tượng sử dụng | Điểm nổi bật kỹ thuật |
|---|---|---|---|
| **Đặt vé hành khách** (`apps/web`) | `/`, `/search`, `/routes/[id]`, `/booking/*` | Hành khách (`CUSTOMER` và khách vãng lai) | Next.js 14 App Router, Redux Toolkit + TanStack Query, sơ đồ 2D/3D, VNPay + VietQR, PWA offline QR |
| **Khám phá & Camera 360°** (`apps/web`) | `/explore`, `/trip-share/[token]` | Hành khách tìm cảm hứng chuyến đi | 12 điểm đến, 39 góc 360° (`cbp=12` + Bay 3D), gợi ý AI theo vibe, Sổ tay hành trình lưu URL/localStorage |
| **Bản đồ du lịch & AI** (`apps/web`) | `/travel`, Chatbot AI toàn cục | Hành khách lập lịch trình nhiều ngày | MapLibre GL 6, 59 điểm đến / 1.194 địa điểm chia 36 mô-đun vùng, phân trang 15 thẻ, Hybrid RAG AI |
| **Cổng điều hành** (`apps/admin`) | `/dashboard`, `/bookings`, `/routes`, `/payments`, `/operators`, `/audit-logs` | Quản trị viên (`ADMIN`) & Nhà xe (`OPERATOR`) | Biểu đồ SVG không phụ thuộc thư viện nặng, detail drawer, đối soát thanh toán, tải ảnh Cloudinary, `Ctrl+K` |

---

## Giao diện ứng dụng

### Ứng dụng hành khách (`apps/web`)

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/web-explore.jpg" alt="Trang Khám phá Việt Nam tối giản thiên về hình ảnh" />
      <br />
      <strong>Khám phá Việt Nam (<code>/explore</code>)</strong>
      <br />
      <sub>Hero ảnh tràn viền, thanh lọc gọn 2 hàng, dải Vibe AI cuộn ngang và thẻ điểm đến ít chữ tránh nhiễu thông tin.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/web-cam360.jpg" alt="Trình xem Camera 360 độ Cầu Rồng Đà Nẵng" />
      <br />
      <strong>Camera 360° thực tế & Bay 3D (39 góc chuẩn)</strong>
      <br />
      <sub>Khung nhìn Cầu Rồng Đà Nẵng trên 90% diện tích, HUD kính mờ nổi, chuyển nhanh 3-4 góc biểu tượng và đặt vé ngay.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/web-travel.jpg" alt="Bản đồ du lịch Việt Nam 59 điểm đến và 1.194 địa danh" />
      <br />
      <strong>Bản đồ du lịch Việt Nam (<code>/travel</code>)</strong>
      <br />
      <sub>59 điểm đến với 1.194 địa điểm trên 3 nền bản đồ màu sắc (MapLibre GL), lập lịch trình nhiều ngày và nút Chat AI.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/web-search.jpg" alt="Màn hình tìm kiếm và lọc chuyến xe liên tỉnh" />
      <br />
      <strong>Tìm kiếm và lọc chuyến xe (<code>/search</code>)</strong>
      <br />
      <sub>Lọc nhanh theo khung giờ xuất bến, giá vé, loại xe, tiện ích, dải giá 7 ngày và đánh giá thực tế của nhà xe.</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/screenshots/web-seatmap.jpg" alt="Chi tiết hành trình và sơ đồ chọn ghế theo thời gian thực" width="76%" />
      <br />
      <strong>Chi tiết chuyến xe và sơ đồ chọn ghế thời gian thực (<code>/routes/[id]</code>)</strong>
      <br />
      <sub>Hỗ trợ 7 bố cục ghế vật lý, chuyển góc nhìn 2D/3D giường nằm 2 tầng, chọn điểm đón/trả và khoá ghế tức thì.</sub>
    </td>
  </tr>
</table>

### Cổng quản trị và đối tác nhà xe (`apps/admin`)

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/admin-dashboard.jpg" alt="Dashboard quản trị hệ thống ADMIN theo bố cục Horizon" />
      <br />
      <strong>Dashboard Quản trị hệ thống (<code>ADMIN</code>)</strong>
      <br />
      <sub>Tổng hợp doanh thu toàn sàn 25 nhà xe, biểu đồ cột đặt vé, phân bổ loại xe, xu hướng ngày và lịch vận hành.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/operator-dashboard.jpg" alt="Dashboard đối tác nhà xe OPERATOR phân quyền theo đơn vị" />
      <br />
      <strong>Dashboard Đối tác nhà xe (<code>OPERATOR</code>)</strong>
      <br />
      <sub>Tự động khoanh vùng số liệu tuyến đường, doanh thu và đơn vé thuộc riêng đơn vị theo JWT.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/admin-bookings.jpg" alt="Quản lý danh sách đặt vé, biểu đồ và trạng thái thanh toán" />
      <br />
      <strong>Quản lý đơn vé và đối soát thanh toán</strong>
      <br />
      <sub>Lọc đa điều kiện, ngăn kéo chi tiết, xác nhận hoặc huỷ vé hàng loạt và phát hiện giao dịch lệch trạng thái.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/admin-operators.jpg" alt="Quản lý hồ sơ và kho ảnh của 25 đối tác nhà xe" />
      <br />
      <strong>Quản lý 25 đối tác nhà xe và kho ảnh CDN</strong>
      <br />
      <sub>Quản trị hồ sơ thương hiệu, tải lên/thay thế ảnh nội thất và ngoại thất đội xe trực tiếp lên Cloudinary.</sub>
    </td>
  </tr>
</table>

---

## Demo trực tuyến

Bạn có thể mở trực tiếp bản production đang vận hành và kiểm thử đầy đủ 3 vai trò:

| Phân hệ | Đường dẫn chính | Đường dẫn dự phòng | Hạ tầng |
|---|---|---|---|
| **Ứng dụng hành khách** (`apps/web`) | https://vexere.phangiabao.cv | https://vexeviet-web.vercel.app | Vercel |
| **Cổng quản trị & nhà xe** (`apps/admin`) | https://admin-vexere.phangiabao.cv | https://vexeviet-admin.vercel.app | Vercel |
| **Backend API Gateway** (`vexeviet-be`) | https://vexeviet-api-8752.onrender.com | https://vexeviet-api-8752.onrender.com/health | Render Docker |
| **Tài liệu OpenAPI 3.0** (Swagger UI) | https://vexeviet-api-8752.onrender.com/api/docs | https://vexeviet-api-8752.onrender.com/api/docs.json | Express + Swagger UI |

### Tài khoản dùng thử

| Vai trò | Email đăng nhập | Mật khẩu | Ứng dụng áp dụng |
|---|---|---|---|
| **Quản trị hệ thống** (`ADMIN`) | `admin@vexeviet.com` | `Admin@123456` | `apps/admin` (toàn sàn 25 nhà xe) |
| **Đối tác nhà xe** (`OPERATOR`) | `phuongtrang@vexeviet.com` | `Password@123` | `apps/admin` (riêng nhà xe Phương Trang) |
| **Hành khách** (`CUSTOMER`) | `customer@vexeviet.com` | `Password@123` | `apps/web` (đặt vé, quản lý chuyến, đánh giá) |

---

## Cài đặt nhanh

Bạn cần chuẩn bị **Node.js `>= 20.0.0`**, **pnpm `>= 8.0.0`** (workspace khoá `pnpm@8.15.0`) và một máy chủ `vexeviet-be` đang chạy ở `http://localhost:3000` (hoặc trỏ thẳng tới API demo).

1. Cài đặt toàn bộ phụ thuộc của monorepo:
   ```bash
   pnpm install
   ```
2. Sao chép tệp cấu hình mẫu sang `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
3. Kiểm tra các biến môi trường trong `.env.local` (lưu ý: `GEMINI_API_KEY` cho Chatbot AI chỉ đặt tại `vexeviet-be/.env`, không đặt ở frontend):

   | Biến môi trường | Bắt buộc | Mặc định (`.env.example`) | Công dụng |
   |---|---|---|---|
   | `NEXT_PUBLIC_API_URL` | Có | `http://localhost:3000` | Địa chỉ gốc của `vexeviet-be` API Gateway (không kèm `/api/v1`) |
   | `NEXT_PUBLIC_USE_MOCK` | Không | `false` | Giữ `false` để tích hợp trực tiếp Backend thật |
   | `NEXT_PUBLIC_USE_MOCK_PAYMENT` | Không | `false` | Bật cổng thanh toán giả lập cục bộ khi kiểm thử UI |
   | `FRONTEND_PAYMENT_RESULT_URL` | Không | `http://localhost:8081/payment/result` | Đường dẫn nhận kết quả trả về sau khi thanh toán |

4. Khởi chạy máy chủ phát triển:
   ```bash
   pnpm dev          # Chạy song song cả web (:8081) và admin (:8082)
   pnpm dev:web      # Chỉ chạy apps/web tại http://localhost:8081
   pnpm dev:admin    # Chỉ chạy apps/admin tại http://localhost:8082
   ```

---

## Kiến trúc hệ thống

```mermaid
flowchart LR
  subgraph CLIENT["Trình duyệt (Desktop & Mobile PWA)"]
    UI["Hành khách / Nhà xe / Quản trị viên"]
  end

  subgraph FE["VeXeViet Frontend Monorepo (Turborepo + pnpm 8)"]
    WEB["apps/web (:8081)\nNext.js 14 + Redux + TanStack Query + PWA"]
    ADMIN["apps/admin (:8082)\nNext.js 14 + Horizon SVG Charts + Ctrl+K"]
    PKG["Shared Workspace Packages\n@vexeviet/api-client | types | ui | config"]
  end

  subgraph EXT["Dịch vụ bên ngoài & Backend"]
    GW["vexeviet-be API Gateway (:3000)\n/api/v1/* + X-Request-Id + Hybrid RAG"]
    MAP["OpenFreeMap / Esri / CARTO\nMapLibre GL 6 Vector & Raster Tiles"]
    SV["Google Street View 360° Embed\ncbp=12 + Allow Accelerometer/Gyro"]
  end

  UI --> WEB
  UI --> ADMIN
  WEB --> PKG
  ADMIN --> PKG
  PKG -->|"REST JSON + JWT + X-Request-Id"| GW
  WEB -->|"Client Tiles (/travel)"| MAP
  WEB -->|"39 Scenic Angles (/explore)"| SV
```

### Cấu trúc dự án

```text
vexeviet-fe/
├── apps/
│   ├── web/                              # (:8081) Ứng dụng hành khách (Next.js 14 App Router + PWA)
│   │   └── src/
│   │       ├── app/(marketing)/          # /, /search, /routes/[id], /explore, /travel, /trip-share/[token]
│   │       ├── app/(checkout)/           # /booking/* (passenger-info, payment, vietqr, ticket, success)
│   │       ├── components/features/
│   │       │   ├── ai-chatbot/           # Nút nổi Chatbot AI toàn cục kết nối Hybrid RAG
│   │       │   ├── booking/SeatMap/      # 7 sơ đồ ghế vật lý + SeatMap3D + SmartSeatRecommenderBar
│   │       │   ├── explore/              # Giao diện /explore tối giản + camera-3d/ (39 góc 360°)
│   │       │   └── travel-assistant/     # Bản đồ MapLibre GL + 36 mô-đun dữ liệu vùng (1.194 địa điểm)
│   │       └── lib/data/destinations/    # Toạ độ & góc cam 360° cho 12 điểm đến (north/central/south)
│   └── admin/                            # (:8082) Cổng quản trị ADMIN & đối tác OPERATOR
│       └── src/
│           ├── app/(admin)/              # /dashboard, /bookings, /routes, /payments, /operators, /audit-logs
│           └── components/charts/        # Bộ biểu đồ SVG không phụ thuộc thư viện ngoài
├── packages/
│   ├── types/                            # (@vexeviet/types) Kiểu dữ liệu và hợp đồng API dùng chung
│   ├── api-client/                       # (@vexeviet/api-client) HTTP client, chuẩn hoá lỗi, X-Request-Id
│   ├── ui/                               # (@vexeviet/ui) Thành phần giao diện cơ sở và tiện ích CSS
│   └── config/                           # (@vexeviet/config) Cấu hình TypeScript và ESLint dùng chung
├── docs/
│   ├── design/                           # Đặc tả luồng đặt vé, 7 bố cục sơ đồ ghế và thiết kế
│   ├── guides/                           # Hướng dẫn tích hợp API, giữ ghế và thanh toán
│   ├── screenshots/                      # 10 ảnh chụp màn hình thực tế của 2 ứng dụng
│   └── testing/                          # Tài liệu kiểm thử API, vé điện tử và xử lý lỗi
└── archive/
    └── mobile/                           # Bản thử nghiệm Expo/React Native (tách khỏi luồng build mặc định)
```

---

## Biên dịch và kiểm thử

Workspace hiện có **17 tệp kiểm thử đơn vị** (`16` tệp trong `apps/web` và `1` tệp trong `packages/ui`, tổng `104` test case bằng Vitest) cùng cấu hình Playwright cho kiểm thử trình duyệt.

1. Kiểm tra kiểu tĩnh TypeScript trên toàn monorepo:
   ```bash
   pnpm typecheck
   ```
2. Kiểm tra quy tắc ESLint:
   ```bash
   pnpm lint
   ```
3. Chạy bộ kiểm thử đơn vị (Vitest) và kiểm thử trình duyệt (Playwright):
   ```bash
   pnpm test:unit
   pnpm test:e2e
   ```
4. Biên dịch bản production cho toàn bộ packages và 2 ứng dụng Next.js:
   ```bash
   pnpm build
   ```

---

## Khắc phục sự cố

<details>
<summary><strong>Trình duyệt vẫn hiển thị giao diện cũ sau khi deploy bản mới lên Vercel</strong></summary>

1. Ứng dụng `apps/web` đăng ký Service Worker PWA (`@ducanh2912/next-pwa`) để lưu cache thẻ lên xe ngoại tuyến.
2. Nhấn **`Ctrl + Shift + R`** (hoặc xoá dữ liệu site trong DevTools → Application → Service Workers → Unregister) để trình duyệt nạp bundle mới.

</details>

<details>
<summary><strong>Gọi API bị lỗi 404 hoặc CORS khi chạy cục bộ</strong></summary>

1. Kiểm tra `NEXT_PUBLIC_API_URL` trong `.env.local` chỉ ghi địa chỉ gốc `http://localhost:3000`, **không** thêm hậu tố `/api/v1`.
2. Đảm bảo `vexeviet-be` đang chạy cổng `3000` và biến `CORS_ORIGINS` của backend đã bao gồm `http://localhost:8081,http://localhost:8082`.
3. Khởi động lại `pnpm dev` sau khi sửa tệp `.env.local`.

</details>

<details>
<summary><strong>Lần gọi đầu tiên tới bản Demo mất 30-50 giây mới trả dữ liệu</strong></summary>

1. Backend demo chạy trên Render Free Container và có thể ngủ khi vượt thời gian chờ giữa hai chu kỳ `keep-alive.yml`.
2. Đợi container hoàn tất khởi động nguội hoặc mở nhanh `https://vexeviet-api-8752.onrender.com/health` trước khi tải lại trang.

</details>

<details>
<summary><strong>Chatbot AI trên trang chủ hoặc <code>/travel</code> báo fallback thay vì trả lời từ Gemini</strong></summary>

1. Khoá `GEMINI_API_KEY` nằm hoàn toàn ở phía backend (`vexeviet-be/.env`), không cấu hình trên frontend.
2. Kiểm tra trạng thái bộ chỉ mục RAG tại endpoint `GET /api/v1/travel/rag/status` trên backend và chạy `pnpm rag:index` trong `vexeviet-be` nếu chưa nạp vector.

</details>

---

## Tài liệu chuyên sâu và đóng góp

- [Thiết kế luồng đặt vé](docs/design/BOOKING-FLOW-DESIGN.md) · [Đặc tả 7 mẫu sơ đồ ghế](docs/design/BUS-SEAT-LAYOUTS.md) · [Luồng đặt vé và thanh toán Frontend](docs/guides/FE-BOOKING-PAYMENT-FLOW.md) · [Tích hợp Backend API](docs/guides/FRONTEND-INTEGRATION.md) · [Cơ chế giữ ghế tạm thời](docs/guides/SEAT-HOLDING-GUIDE.md) · [Hướng dẫn kiểm thử](docs/testing/TESTING-GUIDE.md) · [Kho mã nguồn Backend (`vexeviet-be`)](https://github.com/BenWork17/vexeviet-be)

Dự án áp dụng quy trình **GitHub Flow**:

1. Tách nhánh mới từ `main` (`feat/...`, `fix/...`, `docs/...`), đặt tên nhánh và tiêu đề commit bằng ASCII theo chuẩn Conventional Commits.
2. Chạy đủ `pnpm typecheck`, `pnpm lint`, `pnpm test:unit` và `pnpm build` không phát sinh lỗi hay cảnh báo trước khi mở Pull Request.
3. Không sửa trực tiếp các tệp nền ngoài phạm vi (`globals.css`, `package.json`, `pnpm-lock.yaml`) khi không cần thêm phụ thuộc mới.
