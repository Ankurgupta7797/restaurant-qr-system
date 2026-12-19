# DineFlow — Restaurant Management System

A QR-based restaurant ordering starter application with a customer menu, admin dashboard, 20 unique table QR codes, order workflow and kitchen display. No online payment integration is included.

## Requirements
- Node.js 18 or newer
- Windows, macOS or Linux

## Run locally
1. Extract the ZIP.
2. Open this folder in VS Code or a terminal.
3. Run `npm install`
4. Run `npm start`
5. Open `http://localhost:3000`

## Screens
- `/admin.html` — Admin dashboard, orders, table QR management and menu management
- `/menu.html?table=...` — Customer menu. Open using a table's QR code.
- `/kitchen.html` — Kitchen display for accepted/preparing/ready orders

## Included functionality
- SQLite database is created automatically as `dineflow.sqlite`.
- First run seeds 20 tables with unique, random QR tokens.
- First run seeds sample menu categories and sample food items.
- QR PNGs are generated dynamically by `/api/qr/:id` and encode the current server URL and unique table token.
- Customer orders are stored in SQLite and pushed to admin/kitchen screens through Socket.IO.
- Admin can accept/reject orders, update status, add menu items, hide/show and delete menu items.
- Kitchen can move accepted orders to preparing, ready and served.
- There is no payment gateway, payment collection or checkout payment step.

## Important before production
This is a functional local starter, not a hardened public SaaS deployment. Before exposing it to the internet, add admin/kitchen authentication and role permissions, input rate limiting, CSRF/origin protections, audit logs, database backups, HTTPS, image upload/storage, and operational monitoring. Replace demo menu photos with restaurant-owned/licensed images. QR codes should be printed only after deploying to the final public domain. If the public domain changes, regenerate and reprint the QR codes.

## Notes
- The sample menu photos load from Unsplash and require internet access. Replace their URLs with your own image URLs in Menu Management or directly in the database.
- Database file: `dineflow.sqlite` (created automatically in the project root).
