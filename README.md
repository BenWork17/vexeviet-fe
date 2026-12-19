# VeXeViet Frontend (`vexeviet-fe`)

Kho mã nguồn Frontend dạng Turborepo monorepo cho nền tảng đặt vé xe khách liên tỉnh, lập lịch trình du lịch nội địa và điều hành vận tải. Kho mã nguồn gồm 2 ứng dụng Next.js 14 App Router độc lập là ứng dụng hành khách (`apps/web`) và cổng quản trị dành cho quản trị viên cùng đối tác nhà xe (`apps/admin`), chia sẻ 4 gói nội bộ (`@vexeviet/types`, `@vexeviet/api-client`, `@vexeviet/ui`, `@vexeviet/config`) và kết nối trực tiếp tới hệ thống microservices [vexeviet-be](https://github.com/BenWork17/vexeviet-be).

## Bản demo trực tuyến

Bạn có thể truy cập trực tiếp môi trường production đang vận hành qua các đường dẫn sau:

| Phân hệ | Đường dẫn truy cập | Nền tảng triển khai |
| :--- | :--- | :--- |
| Ứng dụng hành khách (`apps/web`) | https://vexere.phangiabao.cv (dự phòng: https://vexeviet-web.vercel.app) | Vercel |
| Cổng quản trị và nhà xe (`apps/admin`) | https://admin-vexere.phangiabao.cv (dự phòng: https://vexeviet-admin.vercel.app) | Vercel |
| Backend API Gateway (`vexeviet-be`) | https://vexeviet-api-8752.onrender.com | Render Docker |
| Tài liệu OpenAPI 3.0 (Swagger UI) | https://vexeviet-api-8752.onrender.com/api/docs | Express và Swagger UI |

Backend demo chạy trên gói Render Free kèm lịch ping `/health` mỗi 12 phút. Nếu container vừa khởi động lại, request đầu tiên có thể mất 30-50 giây để phản hồi.

### Tài khoản kiểm thử

Bạn có thể đăng nhập bằng 3 tài khoản mẫu đã nạp sẵn trên cơ sở dữ liệu production:

| Vai trò | Email | Mật khẩu | Ứng dụng sử dụng |
| :--- | :--- | :--- | :--- |
| Quản trị viên (`ADMIN`) | `admin@vexeviet.com` | `Admin@123456` | `apps/admin` (toàn sàn 25 nhà xe) |
| Đối tác nhà xe (`OPERATOR`) | `phuongtrang@vexeviet.com` | `Password@123` | `apps/admin` (chỉ dữ liệu nhà xe Phương Trang) |
| Hành khách (`CUSTOMER`) | `customer@vexeviet.com` | `Password@123` | `apps/web` (đặt vé, quản lý chuyến đi, đánh giá) |

## Kiến trúc ứng dụng

Hai ứng dụng web dùng chung tầng gọi API (`@vexeviet/api-client`), hợp đồng kiểu dữ liệu (`@vexeviet/types`) và bộ component nền (`@vexeviet/ui`). Mọi request nghiệp vụ đều đi qua API Gateway của `vexeviet-be` kèm mã truy vết `X-Request-Id`; riêng bản đồ du lịch ở `/travel` tải trực tiếp vector/raster tile từ OpenFreeMap, Esri và CARTO trên trình duyệt.

```mermaid
flowchart LR
  User["Trình duyệt (Desktop / Mobile PWA)"]
  Web["apps/web (:8081)\nNext.js 14 App Router"]
  Admin["apps/admin (:8082)\nNext.js 14 App Router"]
  Shared["Workspace Packages\n@vexeviet/api-client, types, ui, config"]
  Gateway["vexeviet-be API Gateway (:3000)\n/api/v1/* + X-Request-Id"]
  Tiles["OpenFreeMap / Esri / CARTO\nMapLibre GL Basemaps"]

  User --> Web
  User --> Admin
  Web --> Shared
  Admin --> Shared
  Shared --> Gateway
  Web --> Tiles
```

### Công nghệ chính

Các phiên bản dưới đây được đối chiếu trực tiếp từ `package.json` của workspace gốc, `apps/web` và `apps/admin`:

| Lớp công nghệ | Thư viện và phiên bản | Phạm vi áp dụng |
| :--- | :--- | :--- |
| Framework web | Next.js `14.1`, React `18.2`, TypeScript `5.3` | `apps/web`, `apps/admin` |
| Giao diện và kiểu dáng | Tailwind CSS `4.1`, Radix UI, Framer Motion `12`, Lucide React | Toàn workspace |
| Trạng thái và dữ liệu | Redux Toolkit `2.11`, TanStack Query `5.90`, Axios `1.13` | `apps/web`, `@vexeviet/api-client` |
| Biểu mẫu và xác thực dữ liệu | React Hook Form `7.71`, Zod `3.23` | `apps/web` |
| Bản đồ và PWA | MapLibre GL `6`, `@ducanh2912/next-pwa` `10.2`, `react-qr-code` | `apps/web` (`/travel`, vé ngoại tuyến) |
| Kiểm thử và monorepo | Vitest `1.2`, Playwright `1.41`, Turborepo `1.12`, pnpm `8` | Toàn workspace |

## Phạm vi tính năng

Mỗi phân hệ tập trung giải quyết một luồng nghiệp vụ tách biệt, hạn chế trùng lặp giao diện và phân quyền rõ ràng ngay từ tầng định tuyến.

### Ứng dụng hành khách (`apps/web`)

Ứng dụng hành khách bao phủ toàn bộ vòng đời chuyến đi, từ tra cứu tuyến, chọn chỗ, thanh toán đến lập lịch trình du lịch tại điểm đến.

| Phân hệ và đường dẫn | Chức năng đang vận hành | Chi tiết kỹ thuật |
| :--- | :--- | :--- |
| Tìm kiếm chuyến xe (`/`, `/search`) | Tìm tuyến một chiều và khứ hồi trên 63 tỉnh thành; xem dải giá thấp nhất 7 ngày; lọc theo khung giờ, giá, tiện ích, nhà xe và 4 dòng xe (`STANDARD`, `VIP`, `LIMOUSINE`, `SLEEPER`). | Gọi `/api/v1/search/routes` và `/api/v1/routes/min-prices`, đồng bộ bộ lọc qua query string. |
| Sơ đồ ghế 2D và 3D (`/routes/[id]`) | Cho phép khách vãng lai xem sơ đồ trước khi đăng nhập; hiển thị đúng 7 mẫu xe vật lý (`SLEEPER_42`, `SLEEPER_34`, `LIMOUSINE_20`, `LIMOUSINE_22`, `LIMOUSINE_34`, `VIP_29`, `STANDARD_45`); chuyển góc nhìn 2D/3D cho xe giường nằm 2 tầng và gợi ý vị trí ngồi. | Bộ layout trong `SeatMap/layouts/`, thành phần CSS 3D không phụ thuộc WebGL (`SeatMap3D`) và `SmartSeatRecommenderBar`. |
| Thanh toán và vé điện tử (`/booking/*`, `/trip-share/[token]`) | Khoá giữ ghế có thời hạn; chọn điểm đón/trả; áp dụng mã giảm giá; thanh toán qua VNPay hoặc chuyển khoản VietQR; xuất thẻ lên xe kèm mã QR và tạo liên kết chia sẻ hành trình. | Tích hợp `/api/v1/seats/hold`, `/api/v1/vouchers/validate`, `/api/v1/payments`, PWA offline cache và token chia sẻ ký HMAC. |
| Tra cứu và trung tâm chuyến đi (`/booking/lookup`, `/profile`) | Tra cứu vé không cần đăng nhập theo mã đặt chỗ `VXV...`, số điện thoại hoặc email; quản lý vé qua giao diện 5 tab và gửi đánh giá nhà xe sau chuyến đi. | Gọi `/api/v1/bookings/lookup`, `/api/v1/bookings/my` và `/api/v1/reviews`. |
| Bản đồ du lịch và trợ lý AI (`/travel`, `/explore`, Chatbot AI) | Khám phá 59 điểm đến với 1.194 địa điểm trên 3 miền (17 trung tâm du lịch lớn có 50 địa điểm mỗi nơi); chọn 3 nền bản đồ miễn phí (OpenFreeMap Liberty, Esri Topo, Esri Satellite); lập lịch trình theo ngày nối thẳng sang trang đặt vé và hỏi đáp qua nút Chatbot AI toàn cục. | Dữ liệu vùng chia 36 mô-đun trong `travel-assistant/data/regions/`, MapLibre GL 6 và gọi Hybrid RAG `/api/v1/travel/rag/ask`. |

### Cổng quản trị và đối tác nhà xe (`apps/admin`)

Cổng vận hành áp dụng giao diện bảng điều khiển theo bố cục Horizon trên bảng màu thương hiệu VeXeViet và tách phạm vi dữ liệu theo vai trò trong JWT.

| Phân hệ và đường dẫn | Chức năng đang vận hành | Chi tiết kỹ thuật |
| :--- | :--- | :--- |
| Bảng điều khiển phân tích (`/dashboard`) | `ADMIN` theo dõi số liệu toàn sàn 25 nhà xe; `OPERATOR` chỉ xem tuyến, đơn vé và doanh thu của đơn vị mình. Hiển thị KPI, biểu đồ doanh thu, đặt vé, phân bổ loại xe và bảng theo dõi nhanh. | Bộ biểu đồ SVG tự xây dựng trong `apps/admin/src/components/charts/` (không kéo thêm thư viện chart nặng). |
| Quản lý tuyến và đặt vé (`/routes`, `/bookings`) | Tìm kiếm và lọc đa trạng thái; mở ngăn kéo chi tiết (detail drawer); xác nhận hoặc huỷ vé hàng loạt; thêm ghi chú nội bộ và khoá ghế bảo trì theo từng chuyến. | Gọi nhóm API `/api/v1/bookings/admin/*` và `/api/v1/seats/admin/*`. |
| Thanh toán và đối soát (`/payments`) | Theo dõi trạng thái giao dịch VNPay và VietQR; phát hiện đơn lệch trạng thái giữa thanh toán và đặt vé (`Reconciliation`); đồng bộ lại trạng thái đơn và hoàn tiền (`ADMIN`). | Gọi `/api/v1/payments/admin/reconciliation`, `/resync` và `/refund`. |
| Nhà xe, ảnh CDN và kiểm toán (`/operators`, `/operator-images`, `/users`, `/reviews`, `/audit-logs`) | Tải lên, thay thế và xoá ảnh đại diện, ảnh nội thất, ảnh ngoại thất đội xe lên Cloudinary CDN; quản lý tài khoản; phản hồi đánh giá; tra cứu nhật ký kiểm toán và điều hướng nhanh bằng `Ctrl+K`. | Gọi `/api/v1/uploads`, `/api/v1/audit-logs` và thành phần `CommandBar`. |

## Giao diện hệ thống

Ảnh chụp màn hình dưới đây được ghi nhận trực tiếp từ hai ứng dụng đã triển khai trong thư mục `docs/screenshots/`.

### Ứng dụng hành khách (`apps/web`)

Trang chủ tìm kiếm tuyến xe liên tỉnh và lối vào bản đồ du lịch:

![Trang chủ đặt vé VeXeViet](./docs/screenshots/web-home.jpg)

Màn hình kết quả tìm kiếm kèm bộ lọc khung giờ, giá, nhà xe và loại xe:

![Tìm kiếm và lọc chuyến xe](./docs/screenshots/web-search.jpg)

Trang chi tiết chuyến xe và sơ đồ chọn ghế theo thời gian thực:

![Chi tiết chuyến xe và sơ đồ chọn ghế](./docs/screenshots/web-seatmap.jpg)

### Cổng quản trị và nhà xe (`apps/admin`)

Bảng điều khiển dành cho quản trị viên (`ADMIN`) với số liệu tổng hợp toàn hệ thống:

![Dashboard quản trị hệ thống](./docs/screenshots/admin-dashboard.jpg)

Bảng điều khiển dành cho đối tác nhà xe (`OPERATOR`) giới hạn theo phạm vi đơn vị:

![Dashboard vận hành nhà xe](./docs/screenshots/operator-dashboard.jpg)

Màn hình quản lý danh sách đặt vé, biểu đồ phân tích và trạng thái thanh toán:

![Quản lý danh sách đặt vé](./docs/screenshots/admin-bookings.jpg)

Màn hình quản lý hồ sơ, mạng lưới tuyến và kho ảnh của 25 đối tác nhà xe:

![Quản lý đối tác nhà xe](./docs/screenshots/admin-operators.jpg)

## Cấu trúc monorepo

```text
vexeviet-fe/
├── apps/
│   ├── web/                 # (:8081) Ứng dụng hành khách (Next.js 14 App Router + PWA)
│   └── admin/               # (:8082) Cổng quản trị ADMIN và đối tác OPERATOR
├── packages/
│   ├── types/               # (@vexeviet/types) Kiểu dữ liệu và hợp đồng API dùng chung
│   ├── api-client/          # (@vexeviet/api-client) HTTP client, chuẩn hoá lỗi, X-Request-Id
│   ├── ui/                  # (@vexeviet/ui) Thành phần giao diện cơ sở và tiện ích CSS
│   └── config/              # (@vexeviet/config) Cấu hình TypeScript và ESLint dùng chung
├── docs/
│   ├── design/              # Đặc tả luồng đặt vé, bố cục ghế và thiết kế giao diện
│   ├── guides/              # Hướng dẫn tích hợp API, giữ ghế và thanh toán
│   ├── screenshots/         # Ảnh chụp màn hình thực tế của 2 ứng dụng
│   └── testing/             # Tài liệu kiểm thử API, vé điện tử và xử lý lỗi
└── archive/
    └── mobile/              # Bản thử nghiệm Expo/React Native (tách khỏi luồng build mặc định)
```

## Khởi chạy môi trường phát triển

Bạn cần chuẩn bị các công cụ sau trước khi cài đặt:

- `Node.js >= 20.0.0` (theo trường `engines` trong `package.json`).
- `pnpm >= 8.0.0` (workspace khoá `pnpm@8.15.0`).
- Một máy chủ `vexeviet-be` đang chạy ở `http://localhost:3000`, hoặc trỏ thẳng `NEXT_PUBLIC_API_URL` sang bản backend demo.

Thực hiện lần lượt các bước dưới đây tại thư mục gốc `vexeviet-fe`:

1. Cài đặt toàn bộ phụ thuộc của monorepo:

```bash
pnpm install
```

2. Tạo tệp cấu hình cục bộ từ tệp mẫu:

```bash
cp .env.example .env.local
```

3. Kiểm tra hoặc điều chỉnh giá trị trong `.env.local` theo bảng biến môi trường bên dưới, rồi khởi chạy máy chủ phát triển:

```bash
pnpm dev          # Chạy song song cả web (:8081) và admin (:8082)
pnpm dev:web      # Chỉ chạy apps/web tại http://localhost:8081
pnpm dev:admin    # Chỉ chạy apps/admin tại http://localhost:8082
```

### Biến môi trường

Toàn bộ khoá cấu hình được khai báo trong `.env.example`. Khoá `GEMINI_API_KEY` cho Chatbot AI chỉ cấu hình ở backend (`vexeviet-be/.env`), không đặt trên frontend.

| Biến môi trường | Bắt buộc | Giá trị mặc định (`.env.example`) | Công dụng |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Có | `http://localhost:3000` | Địa chỉ gốc của `vexeviet-be` API Gateway (không kèm hậu tố `/api/v1`). |
| `NEXT_PUBLIC_USE_MOCK` | Không | `false` | Bật dữ liệu giả lập cục bộ khi không kết nối backend; luôn giữ `false` khi chạy tích hợp thật. |
| `NEXT_PUBLIC_USE_MOCK_PAYMENT` | Không | `false` | Cho phép dùng cổng thanh toán giả lập cục bộ khi kiểm thử giao diện. |
| `FRONTEND_PAYMENT_RESULT_URL` | Không | `http://localhost:8081/payment/result` | Đường dẫn nhận kết quả trả về sau khi hoàn tất thanh toán. |

## Kiểm tra chất lượng mã nguồn

Workspace hiện có 17 tệp kiểm thử đơn vị đang hoạt động (16 tệp trong `apps/web` và 1 tệp trong `packages/ui`). Bạn có thể chạy các lệnh kiểm tra sau từ thư mục gốc:

| Lệnh | Tác vụ thực thi | Phạm vi |
| :--- | :--- | :--- |
| `pnpm typecheck` | Kiểm tra kiểu tĩnh TypeScript (`tsc --noEmit`) | Toàn bộ `apps/*` và `packages/*` |
| `pnpm lint` | Kiểm tra quy tắc ESLint | Toàn bộ `apps/*` và `packages/*` |
| `pnpm test:unit` | Chạy bộ unit test bằng Vitest | `apps/web` và `packages/ui` |
| `pnpm test:e2e` | Chạy kiểm thử end-to-end bằng Playwright | `apps/web` |
| `pnpm build` | Biên dịch bản production cho packages và Next.js apps | Toàn workspace |
| `pnpm format` | Định dạng mã nguồn bằng Prettier | `apps/**` và `packages/**` |

## Tài liệu liên quan

Các đặc tả chi tiết và hướng dẫn tích hợp nằm trong thư mục `docs/` và kho mã nguồn backend đi kèm:

- [Thiết kế luồng đặt vé](docs/design/BOOKING-FLOW-DESIGN.md): cấu trúc các bước chọn chuyến, nhập thông tin hành khách và xác nhận đơn.
- [Đặc tả bố cục 7 mẫu sơ đồ ghế](docs/design/BUS-SEAT-LAYOUTS.md): quy ước tầng, hàng, cột và đánh số ghế theo từng dòng xe.
- [Hướng dẫn luồng đặt vé và thanh toán Frontend](docs/guides/FE-BOOKING-PAYMENT-FLOW.md): trình tự gọi API từ giữ ghế đến xác nhận thanh toán.
- [Hướng dẫn tích hợp Backend API](docs/guides/FRONTEND-INTEGRATION.md): chuẩn xác thực JWT, header và xử lý phản hồi lỗi.
- [Cơ chế giữ ghế tạm thời](docs/guides/SEAT-HOLDING-GUIDE.md): luồng khoá ghế có thời hạn và giải phóng khi hết phiên.
- [Hướng dẫn kiểm thử Frontend](docs/testing/TESTING-GUIDE.md): quy trình chạy kiểm thử đơn vị và kiểm thử luồng người dùng.
- [Kho mã nguồn Backend (`vexeviet-be`)](https://github.com/BenWork17/vexeviet-be): API Gateway, 4 microservices, Prisma schema và cấu hình Docker/Render.
