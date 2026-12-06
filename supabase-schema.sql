create table if not exists public.services (
  slug text primary key,
  category text not null check (category in ('sauna', 'massage', 'body', 'care')),
  service_name text not null check (char_length(btrim(service_name)) between 1 and 100),
  price_label text not null check (char_length(btrim(price_label)) between 1 and 40),
  inquire_only boolean not null default false,
  display_order integer not null default 0,
  is_active boolean not null default true
);

create table if not exists public.faqs (
  slug text primary key,
  question text not null check (char_length(btrim(question)) between 1 and 200),
  answer text not null check (char_length(btrim(answer)) between 1 and 2000),
  display_order integer not null default 0,
  is_active boolean not null default true
);

create table if not exists public.business_settings (
  id boolean primary key default true check (id),
  location text not null check (char_length(btrim(location)) between 1 and 200),
  map_url text not null,
  weekday_hours text not null,
  saturday_hours text not null,
  phone_display text not null,
  whatsapp_phone text not null check (whatsapp_phone ~ '^[0-9]{8,15}$')
);

create table if not exists public.inquiries (
  id bigint generated always as identity primary key,
  customer_name text not null check (char_length(btrim(customer_name)) between 2 and 100),
  phone text not null check (char_length(btrim(phone)) between 7 and 30),
  service text not null check (char_length(btrim(service)) between 1 and 100),
  preferred_date date,
  message text not null check (char_length(btrim(message)) between 5 and 2000),
  status text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  created_at timestamptz not null default now()
);

alter table public.services enable row level security;
alter table public.faqs enable row level security;
alter table public.business_settings enable row level security;
alter table public.inquiries enable row level security;

revoke all on public.services, public.faqs, public.business_settings, public.inquiries
  from anon, authenticated;

drop policy if exists "Public can read active services" on public.services;
create policy "Public can read active services"
  on public.services for select to anon, authenticated
  using (is_active);

drop policy if exists "Public can read active FAQs" on public.faqs;
create policy "Public can read active FAQs"
  on public.faqs for select to anon, authenticated
  using (is_active);

drop policy if exists "Public can read business settings" on public.business_settings;
create policy "Public can read business settings"
  on public.business_settings for select to anon, authenticated
  using (id);

drop policy if exists "Public can submit inquiries" on public.inquiries;
create policy "Public can submit inquiries"
  on public.inquiries for insert to anon, authenticated
  with check (
    char_length(btrim(customer_name)) between 2 and 100
    and char_length(btrim(phone)) between 7 and 30
    and char_length(btrim(service)) between 1 and 100
    and (preferred_date is null or preferred_date >= current_date)
    and char_length(btrim(message)) between 5 and 2000
    and status = 'new'
  );

grant select on public.services, public.faqs, public.business_settings to anon, authenticated;
grant insert (customer_name, phone, service, preferred_date, message)
  on public.inquiries to anon, authenticated;

insert into public.services (slug, category, service_name, price_label, inquire_only, display_order)
values
  ('sauna-session', 'sauna', 'Sauna session', 'KSh 300', false, 1),
  ('steam-bath', 'sauna', 'Steam bath', 'KSh 400', false, 2),
  ('swedish-massage', 'massage', 'Swedish massage', 'KSh 1,500', false, 1),
  ('back-massage', 'massage', 'Back massage', 'KSh 500', false, 2),
  ('leg-massage', 'massage', 'Leg massage', 'KSh 500', false, 3),
  ('body-scrub', 'body', 'Body scrub', 'KSh 1,200', false, 1),
  ('herbal-wrap', 'body', 'Herbal wrap', 'KSh 2,000', false, 2),
  ('detox', 'body', 'Detox', 'KSh 1,500', false, 3),
  ('facial-treatment', 'care', 'Facial treatment', 'KSh 1,500', false, 1),
  ('pedicure', 'care', 'Pedicure', 'Enquire on WhatsApp', true, 2),
  ('blood-pressure-check', 'care', 'Blood pressure check', 'Enquire on WhatsApp', true, 3),
  ('blood-sugar-measurement', 'care', 'Blood sugar measurement', 'Enquire on WhatsApp', true, 4)
on conflict (slug) do update set
  category = excluded.category,
  service_name = excluded.service_name,
  price_label = excluded.price_label,
  inquire_only = excluded.inquire_only,
  display_order = excluded.display_order,
  is_active = true;

insert into public.faqs (slug, question, answer, display_order)
values
  ('herbs', 'Which herbs do you use?', 'The fresh herbs shown on this page are the ones we use in our herbal sauna ritual. Contact us if you would like more details before visiting.', 1),
  ('booking', 'Should I book ahead?', 'Please contact ALINA to check current availability and arrange your visit. We’ll confirm the details with you directly.', 2),
  ('what-to-bring', 'What should I bring?', 'Get in touch before your visit and we’ll let you know what to bring and what to expect at the venue.', 3),
  ('heat-suitability', 'Is sauna or steam suitable for everyone?', 'Heat and steam may not be suitable for everyone. If you are pregnant or have a health concern, speak with a qualified healthcare professional before using the sauna or steam bath.', 4)
on conflict (slug) do update set
  question = excluded.question,
  answer = excluded.answer,
  display_order = excluded.display_order,
  is_active = true;

insert into public.business_settings (id, location, map_url, weekday_hours, saturday_hours, phone_display, whatsapp_phone)
values (
  true,
  'Ngong, opposite BE Energy petrol station',
  'https://www.google.com/maps/search/?api=1&query=BE+Energy+Petrol+Station+Ngong',
  'Monday–Friday: 7:00 am–9:00 pm',
  'Saturday: 7:00 am–7:00 pm',
  '+254 183 653 506',
  '254183653506'
)
on conflict (id) do update set
  location = excluded.location,
  map_url = excluded.map_url,
  weekday_hours = excluded.weekday_hours,
  saturday_hours = excluded.saturday_hours,
  phone_display = excluded.phone_display,
  whatsapp_phone = excluded.whatsapp_phone;
