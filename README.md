# ALINA Herbal Sauna & Steam Bath

Responsive website for ALINA Herbal Sauna & Steam Bath, featuring its services and prices, sauna herbs, refreshments, contact details, and Ngong location. The public website loads services, FAQs, and business details from Supabase and saves booking requests there.

## Preview

Run `npm run dev` and open `http://127.0.0.1:8080` to preview the site. The development server uses Node.js built-ins, serves only on localhost, and requires no package installation. Set the `PORT` environment variable to use a different port. The site uses local images from `assets/`.

## Connect Supabase

1. Create a Supabase project.
2. In the Supabase SQL Editor, run [`supabase-schema.sql`](./supabase-schema.sql). It creates and seeds the public content tables and the private inquiry table, with row-level security enabled.
3. Copy the project URL and the publishable key (or legacy anon key) from the project's API settings into [`supabase-config.js`](./supabase-config.js). These values are intended for public browser use. **Never put a secret key, service-role key, or database password in this file.**
4. Serve the site over HTTP or deploy it to a static host. The site will load active services/prices, FAQs, opening hours, location, and WhatsApp details from Supabase. Booking and contact requests will be saved in the `inquiries` table.
5. To update the public content, edit the `services`, `faqs`, and `business_settings` tables in Supabase. Review submitted requests in the Supabase dashboard; the public website cannot read or edit customer inquiries.

The checked-in config contains the public Supabase project URL and publishable key; these are intended for browser use. Never put a secret key, service-role key, or database password in the config. Run the schema against the configured project to enable live content and inquiry submissions. If Supabase is unreachable, the site keeps its original page content and displays a status message instead of silently claiming that a request was saved.

Visitors can also open a prefilled WhatsApp message from the inquiry form. They must press Send in WhatsApp; this option does not save the request to Supabase. The separate booking form submission continues to save requests in the `inquiries` table.
