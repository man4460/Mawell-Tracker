This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## ฐานข้อมูล

ใช้ไฟล์ SQLite เดียวที่ `data/mawell.db` (กำหนดทับด้วย env `MAWELL_DB`) เก็บทั้งบัญชีผู้ใช้และธุรกรรมการเงิน โดยแยกส่วนตัว/บริษัทด้วยคอลัมน์ `book`

**ครั้งแรกที่รวมฐานข้อมูล** ระบบจะ:

1. **สำรอง** ไฟล์ `.db` เก่าที่พบ (เช่น `data/auth.db`, `data/personal.db`, `data/company.db` และถ้ายังมีอยู่ โฟลเดอร์ `../finance-tracker/finance.db`, `../mawell-company/mawell-company.db`) ไปที่ `data/db-backups/pre-unify-<วันเวลา>/`
2. นำเข้าข้อมูลจากแหล่งเหล่านั้นเข้า `mawell.db`

**สำคัญ:** อย่าลบโฟลเดอร์หรือไฟล์ฐานข้อมูลเก่าก่อนรันแอปให้ migrate สำเร็จอย่างน้อยหนึ่งครั้ง — ไม่เช่นนั้นจะไม่มีแหล่งให้นำเข้า

**ถ้าข้อมูลหาย:** แอปกู้คืนให้อัตโนมัติไม่ได้ ต้องพึ่งสำรอง เช่น โฟลเดอร์ `data/db-backups/` บนเครื่อง, Time Machine, หรือถังขยะ แล้วนำไฟล์ `.db` กลับมาวางตามต้องการก่อนขอความช่วยเหลือด้านเทคนิค
