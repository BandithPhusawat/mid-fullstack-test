# Event Ticket Booking

ระบบจองตั๋วอีเวนต์ จองได้สูงสุด 4 ที่ต่อคนต่ออีเวนต์ และไม่มีการจองเกินแม้มีคนจองพร้อมกัน

| ส่วน | เทคโนโลยี |
| --- | --- |
| Frontend | Next.js 16 (App Router, Server Actions), React 19, Tailwind CSS 4 |
| Backend | Go 1.26 (`net/http`), pgx, goose (migration), JWT HS256, bcrypt |
| Database | PostgreSQL 17 |
| Infra | Docker Compose, Nginx |

## 1. วิธีติดตั้งและรันระบบ

ต้องมี Docker

```bash
cp .env.example .env    # ใส่ JWT_SECRET (openssl rand -base64 48)
docker compose up -d --build
```

| URL | |
| --- | --- |
| http://localhost | หน้าเว็บ |
| http://localhost/swagger/ | API docs (OpenAPI) |
| http://localhost/health | health check ของ backend |

- Migration และ seed รันอัตโนมัติตอน backend เริ่มทำงาน (goose, ไฟล์ SQL ฝังใน binary)
- Service เริ่มตามลำดับด้วย healthcheck: postgres → backend → frontend → nginx

## 2. วิธีรัน Test

| ฝั่ง | คำสั่ง | ใช้ทำอะไร |
| --- | --- | --- |
| Backend | `cd backend && go test ./...` | รันทั้งหมด (ต้องเปิด Docker) |
| Backend | `cd backend && go test -short ./...` | เฉพาะ unit test |
| Backend | `cd backend && go test -race ./...` | ตรวจ data race |
| Backend | `cd backend && go test -cover ./...` | ดู coverage |
| Backend | `cd backend && go test -v -run TestConcurrent ./cmd/api` | เฉพาะเทสจองพร้อมกัน |
| Frontend | `cd frontend && npm test` | รันทั้งหมด |
| Frontend | `cd frontend && npm run test:watch` | รันใหม่เมื่อแก้ไฟล์ |
| Frontend | `cd frontend && npm run test:coverage` | ดู coverage |

Backend (testify, testcontainers)

- Unit test: กฎการจอง/ยกเลิก, validation, JWT, middleware สิทธิ์, cursor, logger, recover
- Integration test: เปิด PostgreSQL 17 จริงใน Docker แล้วยิง HTTP ผ่าน router ตัวเดียวกับ production
  - 100 คนจองพร้อมกันบนอีเวนต์ 10 ที่ สำเร็จ 10 พอดี ที่เหลือได้ 409
  - ผู้ใช้คนเดียวส่ง 10 request พร้อมกัน จองได้ 4 ที่
  - ยกเลิกการจองเดียวกันพร้อมกัน 5 ครั้ง คืนที่นั่งครั้งเดียว

Frontend (Jest, Testing Library) ไฟล์เทสอยู่ในโฟลเดอร์ `__tests__` ข้างไฟล์ที่ทดสอบ

- `*.test.tsx` เทสแยกตาม component
- `*.flow.test.tsx` เทสตาม flow: สมัคร/เข้าสู่ระบบ, รายการ/ค้นหา, จอง, การจองของฉัน, admin

## 3. Seed Credential สำหรับทดสอบ

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@example.com | Admin@1234 |
| User | user@example.com | User@1234 |

มีอีเวนต์ตัวอย่าง 20 รายการ วันที่คำนวณจากวันที่รัน migration จึงอยู่ในอนาคตเสมอ

## 4. Architecture ภาพรวม

```
Browser -> Nginx :80 -> /api, /swagger, /health -> Backend (Go) x2 -> PostgreSQL
                     -> อื่นๆ                    -> Frontend (Next.js)
```

- Nginx เป็นทางเข้าเดียว frontend กับ API อยู่ domain เดียวกัน จึงไม่ต้องตั้ง CORS
- Backend 2 replica แบ่งโหลดแบบ round-robin ได้เพราะไม่เก็บ state (JWT) ดูได้จาก header `X-Instance-Id`
- Frontend ดึงข้อมูลและส่งฟอร์มฝั่ง server (Server Components, Server Actions) แล้วส่ง cookie ต่อให้ backend
- Backend แบ่งตาม feature (`auth`, `event`, `booking`) แต่ละ feature มี handler → service → repository

API

| Method | Path | สิทธิ์ |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | ทุกคน |
| GET | `/api/auth/me` | login |
| GET | `/api/events?q=&cursor=&limit=`, `/api/events/{id}` | ทุกคน |
| POST, PUT, DELETE | `/api/events`, `/api/events/{id}` | admin |
| POST | `/api/events/{id}/bookings` | login |
| GET | `/api/me/bookings` | login |
| POST | `/api/bookings/{id}/cancel` | เจ้าของการจอง |

ความปลอดภัย

- Token อยู่ใน cookie `httpOnly`, `SameSite=Lax` JavaScript อ่านไม่ได้
- Role กำหนดที่ server เท่านั้น ส่ง `role` มาตอนสมัครจะถูกปฏิเสธ
- จองหรือยกเลิกของคนอื่นได้ 404 ไม่บอกว่ามีอยู่จริง
- `?next=` หลัง login รับเฉพาะ path ภายในเว็บ (กัน open redirect)
- Request body จำกัด 1 MB และปฏิเสธ field ที่ไม่รู้จัก

## 5. วิธีป้องกันการจองเกิน และเหตุผล

ใช้ transaction และ row lock (`SELECT ... FOR UPDATE`) ที่แถวของอีเวนต์

```sql
BEGIN;
SELECT starts_at, available_seats FROM events WHERE id = $1 FOR UPDATE;
SELECT SUM(quantity) FROM bookings WHERE event_id = $1 AND user_id = $2 AND status = 'active';
-- ตรวจ: อีเวนต์ยังไม่เริ่ม, ที่นั่งพอ, รวมไม่เกิน 4 ที่
UPDATE events SET available_seats = available_seats - $3 WHERE id = $1;
INSERT INTO bookings (user_id, event_id, quantity) VALUES ($2, $1, $3);
COMMIT;
```

เหตุผล

- request ของอีเวนต์เดียวกันต่อคิวกัน จึงเห็นจำนวนที่นั่งล่าสุดเสมอ ล็อกเดียวคุมทั้งที่นั่งพอและโควตา 4 ที่
- ล็อกแถวเดียว อีเวนต์อื่นไม่ต้องรอ
- ล็อกอยู่ที่ database ใช้ได้กับ backend หลาย replica โดยไม่ต้องมี distributed lock
- ไม่ใช้ optimistic locking เพราะคนจองพร้อมกันมากจะชนกันบ่อยและต้อง retry
- มี `CHECK (available_seats BETWEEN 0 AND total_seats)` เป็นชั้นป้องกันสุดท้าย

การยกเลิกล็อกแถว booking (`FOR UPDATE`) ตรวจว่ายัง active และอีเวนต์ยังไม่เริ่ม แล้วคืนที่นั่งใน transaction เดียวกัน จึงคืนได้ครั้งเดียว

## 6. เหตุผลของ Index ที่สร้าง

| Index | เหตุผล |
| --- | --- |
| `users (lower(email))` unique | กันอีเมลซ้ำโดยไม่สนตัวพิมพ์ และใช้ตอน login |
| `events (starts_at, id)` | cursor pagination `ORDER BY starts_at, id` เร็วเท่ากันทุกหน้า ต่างจาก OFFSET |
| `events (name)` GIN pg_trgm | ค้นหาด้วย `ILIKE '%คำ%'` ที่ B-tree ใช้ไม่ได้ |
| `bookings (user_id, created_at DESC)` | หน้าการจองของฉัน เรียงล่าสุดก่อน |
| `bookings (event_id, user_id)` | รวมที่นั่งของผู้ใช้ตอนตรวจโควตา และตรวจการจองก่อนลบอีเวนต์ |

## 7. Trade-off และสิ่งที่จะปรับปรุงถ้ามีเวลาเพิ่ม

Trade-off

- เก็บ `available_seats` ในตาราง events (ซ้ำกับ bookings) แลกกับการอ่านรายการที่เร็ว
- อีเวนต์ที่คนแย่งจองมาก request ต่อคิวที่แถวเดียว แต่ transaction สั้นมาก
- Logout แค่ลบ cookie token ที่หลุดไปยังใช้ได้จนหมดอายุ (24 ชม.)
- อีเวนต์ที่มีการจองแล้วลบไม่ได้ (`ON DELETE RESTRICT`) เพื่อไม่ให้ประวัติการจองหาย
- Cursor pagination ไม่มีเลขหน้า มีแค่ถัดไปและกลับหน้าแรก
- ฟอร์ม admin ใช้เวลาประเทศไทย (UTC+7)

ถ้ามีเวลาเพิ่ม

- Redis สำหรับ cache รายการอีเวนต์และ rate limit การจอง
- Refresh token หรือ blacklist ให้ logout มีผลทันที
- ระบบคิวสำหรับอีเวนต์ที่คนแย่งจองมาก
- E2E test (Playwright) และ CI
- Deploy พร้อม HTTPS

## 8. รายการคะแนนพิเศษที่ทำ

- Nginx reverse proxy และ load balance backend 2 replica
- PostgreSQL: pg_trgm GIN index, expression index, CHECK constraint, cursor pagination
- Structured logging (`log/slog` แบบ JSON) พร้อม instance id และ log ของ nginx บอก replica ที่ตอบ
- Graceful shutdown และ healthcheck ทุก service
- Swagger UI / OpenAPI
- Integration test กับ database จริง และ concurrency test

## สมมติฐาน

- โควตา 4 ที่นับเฉพาะการจองที่ยัง active ยกเลิกแล้วได้คืน
- จองและยกเลิกได้เฉพาะก่อนอีเวนต์เริ่ม (backend เป็นผู้ตรวจ)
- Admin ลดที่นั่งได้ แต่ไม่น้อยกว่าที่จองไปแล้ว
