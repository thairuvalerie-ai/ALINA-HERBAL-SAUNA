# ALINA Herbal Sauna & Steam Bath

Responsive website for ALINA Herbal Sauna & Steam Bath, featuring its services and prices, sauna herbs, refreshments, contact details, and Ngong location. The public website loads services, FAQs, and business details from Supabase and sends booking requests to WhatsApp.

## Preview

Run `npm run dev` and open `http://127.0.0.1:8080` to preview the site. The development server uses Node.js built-ins, serves only on localhost, and requires no package installation. Set the `PORT` environment variable to use a different port. The site uses local images from `assets/`.

## HostAfrica/cPanel

Upload `index.html`, `assets/`, `database.js`, `supabase-config.js`, and `.htaccess` to `public_html`. The site is static and does not need Node.js on the hosting account. The Apache rules disable directory listings and block development files and the unrelated `images/` folder; keep `images/.htaccess` if uploading that folder. Do not upload `.git/` or `.vscode/`.

## Connect Supabase

1. Create a Supabase project.
2. In the Supabase SQL Editor, run [`supabase-schema.sql`](./supabase-schema.sql). It creates and seeds the public content tables and the private inquiry table, with row-level security enabled.
3. Copy the project URL and the publishable key (or legacy anon key) from the project's API settings into [`supabase-config.js`](./supabase-config.js). These values are intended for public browser use. **Never put a secret key, service-role key, or database password in this file.**
4. Serve the site over HTTP or deploy it to a static host. The site will load active services/prices, FAQs, opening hours, location, and WhatsApp details from Supabase.
5. To update the public content, edit the `services`, `faqs`, and `business_settings` tables in Supabase.

The checked-in config contains the public Supabase project URL and publishable key; these are intended for browser use. Never put a secret key, service-role key, or database password in the config. Run the schema against the configured project to enable live content. If Supabase is unreachable, the site keeps its original page content and displays a status message.

The inquiry form opens a prefilled WhatsApp message with the visitor's details. They must review and press Send in WhatsApp; requests are not saved to Supabase.
