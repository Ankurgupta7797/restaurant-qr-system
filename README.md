# DineFlow Restaurant Management v2

## Features
- 20 unique table QR codes.
- Customer name and mobile number gate before menu access.
- Today's offers and combo offers controlled by Admin.
- Menu categories, food images, cart quantity +/- controls and order notes.
- Admin order Kanban: New, Accepted, Preparing, Ready, Served, Completed, Rejected.
- Kitchen Kanban: Accepted, Preparing, Ready, Served.
- Bill generation on order completion and printable bill page.
- Finance & Tax Settings for business details, GSTIN, CGST/SGST/IGST, other tax, service charge, discount and invoice prefix.
- Printed invoices show a saved tax calculation snapshot; later setting changes do not rewrite already-generated bills.
- No online payment gateway.

## Requirements
- Node.js 18 or newer (Node 22 recommended).

## Install and run
1. Extract this ZIP.
2. Open the `dineflow-pro` folder in VS Code.
3. Run `npm install`.
4. Run `npm run dev` (or `npm start`).
5. Open `http://localhost:3000`.

## Important
This version uses a local JSON data file (`dineflow-data.json`) instead of a native SQLite module. This avoids the Python / node-gyp build dependency that caused the previous installation error. The JSON file is created automatically on first run. Back it up to preserve local restaurant data.

## Admin pages
- Admin: `http://localhost:3000/admin.html`
- Kitchen: `http://localhost:3000/kitchen.html`
- Finance & Tax: Admin sidebar → Finance & Tax.
- Customer: scan one of the generated table QR codes.

For QR codes, open Admin > Tables & QR and download or print the unique code for each table.


## Added customer order follow-up and waiter alerts
- Customer's active order is saved in the same browser session after placing an order.
- Customer can track the current status and add extra items to the same open order.
- Call waiter button sends a live alert to the Admin panel; admin can mark it attended.
- Admin Orders Kanban uses compact ticket cards. Click a ticket to open its detail modal, update status, add/remove items and save changes.
- Bill printing uses an embedded same-page frame and an 80mm thermal receipt layout. Select the installed thermal printer in the browser print dialog.


## Compact local POS layout and order history
- Admin and kitchen screens use a denser, system-font layout with reduced outer margins, header height, card padding and gaps.
- Admin and kitchen Kanban boards wrap into multiple columns instead of requiring horizontal scrolling on standard desktop widths.
- Admin sidebar includes **Order History**, with from/to date filters and search by customer name, mobile, table or order number.
- Open an order from history to inspect its full items and details.
- The order history is stored in the local JSON data file alongside the existing order records.
