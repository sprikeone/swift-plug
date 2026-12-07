# SWIFT PLUG — Customer + Owner websites

This package contains two separate static websites that share Supabase:
- `customer/` — public storefront, basket and WhatsApp ordering
- `admin/` — login-free product and order management
- `database/setup.sql` — tables, storage bucket and policies
- `assets/logo/` — place your logo here

## Important security warning
The admin side has **no login**, as requested. The included SQL therefore permits anonymous visitors to add/edit/delete products and read/update orders. Anyone who finds the admin URL could change your catalogue or view customer orders. Do not use these open policies for a real public business. A secure production admin needs authentication or a protected server-side admin service.

## 1. Configure Supabase
1. Open your Supabase project.
2. Run all of `database/setup.sql` in SQL Editor.
3. Open Project Settings → API.
4. Copy the Project URL and the `anon` / publishable key.
5. Open `shared/config.js` and replace the two placeholder values.
   - Never put a `service_role` key in these files.

The SQL creates a public `product-images` storage bucket. Product images are stored there and their public URLs are saved with product records.

## 2. Add your logo
Your supplied SWIFT PLUG KIAMBU logo is already included as `assets/logo/swift-plug-logo.png`. A compact matching symbol is also included as `assets/logo/swift-plug-mark.jpg` for the header and admin bar.
If your logo has another filename or format, update `LOGO_PATH` in:
- `customer/app.js`
- `admin/app.js`

A text SWIFT PLUG logo appears if the image is missing.

## 3. Run locally
Use VS Code:
1. Open the extracted `SWIFT-PLUG` folder.
2. Install the VS Code extension **Live Server** if needed.
3. Right-click `customer/index.html` → Open with Live Server.
4. Open `admin/index.html` separately for the owner dashboard.

You can deploy the `customer` and `admin` folders as two separate Netlify sites. Both use the same Supabase project. Deploy the `assets` and `shared` folders with each site, or copy them into each site root as described below.

## 4. Deploying separate sites
For easiest static deployment, each site folder needs access to the shared files:
- Copy `shared/` into both `customer/` and `admin/` folders before deploying, OR adjust the script paths and deploy the whole parent folder with suitable site configuration.
- The simplest option is to deploy the complete `SWIFT-PLUG` folder as one site first, then use `/customer/` and `/admin/` paths.
- For two separate Netlify sites, copy `shared/` and `assets/` into each deployment folder.

## 5. Order flow
The customer basket saves a pending order to the `orders` table with product names, quantities, prices and image URLs, then opens WhatsApp with the order summary. The customer still needs to press Send in WhatsApp. The owner dashboard shows the order snapshots and photos.

The WhatsApp click-to-chat link cannot attach product images automatically. Images are saved with the order in Supabase and shown in the admin dashboard.

## 6. Notes
- No customer account or login is required.
- No admin login is included, intentionally.
- This package uses the Supabase browser client from its official CDN; an internet connection is needed.
- The included sample products are examples. Replace them with your real products and stock.
- Test with a separate test order before sharing the store publicly.
