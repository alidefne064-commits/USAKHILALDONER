CREATE TABLE public.store_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  store_name text NOT NULL DEFAULT 'Hilal Döner',
  phone text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  delivery_area text NOT NULL DEFAULT '',
  working_hours text NOT NULL DEFAULT '',
  instagram_url text NOT NULL DEFAULT '',
  site_url text NOT NULL DEFAULT '',
  app_version text NOT NULL DEFAULT '1.0.0',
  release_note text NOT NULL DEFAULT '',
  is_open boolean NOT NULL DEFAULT true,
  delivery_fee numeric(10,2) NOT NULL DEFAULT 0,
  min_order numeric(10,2) NOT NULL DEFAULT 0,
  free_delivery_over numeric(10,2) NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.store_settings TO anon, authenticated;
GRANT ALL ON public.store_settings TO service_role;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read store settings" ON public.store_settings FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.categories TO anon, authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read categories" ON public.categories FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  price numeric(10,2) NOT NULL CHECK (price >= 0),
  image_url text NOT NULL DEFAULT '',
  is_available boolean NOT NULL DEFAULT true,
  is_popular boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX products_category_id_idx ON public.products (category_id);
GRANT SELECT ON public.products TO anon, authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read products" ON public.products FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL UNIQUE,
  name text NOT NULL DEFAULT '',
  addresses jsonb NOT NULL DEFAULT '[]'::jsonb,
  favorites jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.customers TO service_role;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.sessions (
  token_hash text PRIMARY KEY,
  role text NOT NULL CHECK (role IN ('manager','customer')),
  customer_id uuid REFERENCES public.customers(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessions_customer_id_idx ON public.sessions (customer_id);
GRANT ALL ON public.sessions TO service_role;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;

CREATE SEQUENCE public.order_no_seq START 1001;
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no integer NOT NULL UNIQUE DEFAULT nextval('public.order_no_seq'),
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  customer_name text NOT NULL DEFAULT '',
  customer_phone text NOT NULL DEFAULT '',
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  subtotal numeric(10,2) NOT NULL DEFAULT 0,
  delivery_fee numeric(10,2) NOT NULL DEFAULT 0,
  total numeric(10,2) NOT NULL DEFAULT 0,
  fulfillment text NOT NULL DEFAULT 'delivery' CHECK (fulfillment IN ('delivery','pickup')),
  payment text NOT NULL DEFAULT 'cash' CHECK (payment IN ('cash','card')),
  address text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'received' CHECK (status IN ('received','confirmed','preparing','on_the_way','completed','cancelled')),
  status_history jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER SEQUENCE public.order_no_seq OWNED BY public.orders.order_no;
CREATE INDEX orders_customer_idx ON public.orders (customer_id, created_at DESC);
CREATE INDEX orders_created_idx ON public.orders (created_at DESC);
GRANT ALL ON public.orders TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.order_no_seq TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  audience text NOT NULL CHECK (audience IN ('manager','customer')),
  customer_id uuid REFERENCES public.customers(id) ON DELETE CASCADE,
  order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_audience_idx ON public.notifications (audience, created_at DESC);
CREATE INDEX notifications_customer_idx ON public.notifications (customer_id, created_at DESC);
CREATE INDEX notifications_order_idx ON public.notifications (order_id);
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

INSERT INTO public.store_settings (id, store_name, phone, address, delivery_area, working_hours, instagram_url, app_version, release_note, delivery_fee, min_order, free_delivery_over)
VALUES (1, 'Hilal Döner', '0276 000 00 00', 'İsmetpaşa Cad. No: 12, Merkez / Uşak', 'Uşak Merkez', 'Her gün 10:00 – 23:00', 'https://www.instagram.com/hilaldoner', '1.0.0', 'İlk demo sürümü: online sipariş, sipariş takibi ve yönetici paneli.', 25, 150, 400);

INSERT INTO public.categories (id, name, sort_order) VALUES
  ('00000000-0000-4000-8000-000000000001', 'Dönerler', 1),
  ('00000000-0000-4000-8000-000000000002', 'Dürümler', 2),
  ('00000000-0000-4000-8000-000000000003', 'Porsiyonlar', 3),
  ('00000000-0000-4000-8000-000000000004', 'Menüler', 4),
  ('00000000-0000-4000-8000-000000000005', 'Yan Lezzetler', 5),
  ('00000000-0000-4000-8000-000000000006', 'İçecekler', 6),
  ('00000000-0000-4000-8000-000000000007', 'Tatlılar', 7);

INSERT INTO public.products (id, category_id, name, description, price, image_url, is_popular, sort_order) VALUES
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'Et Döner Ekmek Arası', 'Odun ateşinde pişmiş yaprak et döner, domates, soğan ve turşu ile çıtır ekmekte.', 180, '/menu/et-doner-ekmek.jpg', true, 1),
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'Tavuk Döner Ekmek Arası', 'Özel soslu tavuk döner, marul, domates ve turşu ile.', 120, '/menu/tavuk-doner-ekmek.jpg', false, 2),
  ('10000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000002', 'Et Döner Dürüm', 'Lavaşa sarılı yaprak et döner, domates, soğan ve maydanoz.', 220, '/menu/et-durum.jpg', true, 1),
  ('10000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000002', 'Tavuk Döner Dürüm', 'Lavaşa sarılı tavuk döner, patates ve özel sos.', 150, '/menu/tavuk-durum.jpg', true, 2),
  ('10000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000002', 'Zurna Dürüm (Et)', 'Bol etli, ekstra uzun lavaşta doyurucu et döner dürüm.', 290, '/menu/zurna-durum.jpg', false, 3),
  ('10000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000003', 'Pilav Üstü Et Döner', 'Tereyağlı pirinç pilavı üzerinde yaprak et döner, közlenmiş biber ve domates.', 320, '/menu/pilav-ustu-et.jpg', true, 1),
  ('10000000-0000-4000-8000-000000000007', '00000000-0000-4000-8000-000000000003', 'İskender', 'Pide üzerinde et döner, domates sosu, kızgın tereyağı ve yoğurt.', 380, '/menu/iskender.jpg', true, 2),
  ('10000000-0000-4000-8000-000000000008', '00000000-0000-4000-8000-000000000003', 'Porsiyon Tavuk Döner', 'Pilav ve salata eşliğinde porsiyon tavuk döner.', 240, '/menu/porsiyon-tavuk.jpg', false, 3),
  ('10000000-0000-4000-8000-000000000009', '00000000-0000-4000-8000-000000000004', 'Et Dürüm Menü', 'Et döner dürüm, patates kızartması ve ayran.', 290, '/menu/menu-et.jpg', true, 1),
  ('10000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000004', 'Tavuk Dürüm Menü', 'Tavuk döner dürüm, patates kızartması ve ayran.', 210, '/menu/menu-tavuk.jpg', false, 2),
  ('10000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000005', 'Patates Kızartması', 'Çıtır çıtır, bol porsiyon patates kızartması.', 80, '/menu/patates.jpg', false, 1),
  ('10000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000005', 'Mercimek Çorbası', 'Limon ve kıtır ekmek ile süzme mercimek çorbası.', 90, '/menu/corba.jpg', false, 2),
  ('10000000-0000-4000-8000-000000000013', '00000000-0000-4000-8000-000000000005', 'Çoban Salata', 'Domates, salatalık, biber, soğan; zeytinyağı ve limon ile.', 70, '/menu/salata.jpg', false, 3),
  ('10000000-0000-4000-8000-000000000014', '00000000-0000-4000-8000-000000000006', 'Ayran', 'Köpüklü yayık ayranı, 300 ml.', 30, '/menu/ayran.jpg', true, 1),
  ('10000000-0000-4000-8000-000000000015', '00000000-0000-4000-8000-000000000006', 'Kola', 'Kutu kola, 330 ml.', 50, '/menu/kola.jpg', false, 2),
  ('10000000-0000-4000-8000-000000000016', '00000000-0000-4000-8000-000000000006', 'Şalgam Suyu', 'Acılı veya acısız şalgam suyu, 300 ml.', 40, '/menu/salgam.jpg', false, 3),
  ('10000000-0000-4000-8000-000000000017', '00000000-0000-4000-8000-000000000006', 'Su', 'Pet şişe su, 500 ml.', 15, '/menu/su.jpg', false, 4),
  ('10000000-0000-4000-8000-000000000018', '00000000-0000-4000-8000-000000000007', 'Fırın Sütlaç', 'Üzeri kızarmış geleneksel fırın sütlaç.', 95, '/menu/sutlac.jpg', false, 1),
  ('10000000-0000-4000-8000-000000000019', '00000000-0000-4000-8000-000000000007', 'Künefe', 'Sıcak servis, Antep fıstıklı peynirli künefe.', 160, '/menu/kunefe.jpg', false, 2);

INSERT INTO public.customers (id, phone, name, addresses) VALUES
  ('20000000-0000-4000-8000-000000000001', '05550000000', 'Ayşe Yılmaz (Demo)', '[{"id":"adr-demo-1","title":"Ev","detail":"Kemalöz Mah. 3. Sokak No: 8 Daire: 4, Merkez / Uşak"}]'::jsonb);

INSERT INTO public.orders (id, customer_id, customer_name, customer_phone, items, subtotal, delivery_fee, total, fulfillment, payment, address, note, status, status_history, is_demo)
VALUES ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'Ayşe Yılmaz (Demo)', '05550000000',
  '[{"product_id":"10000000-0000-4000-8000-000000000003","name":"Et Döner Dürüm","price":220,"quantity":2},{"product_id":"10000000-0000-4000-8000-000000000014","name":"Ayran","price":30,"quantity":2}]'::jsonb,
  500, 0, 500, 'delivery', 'cash', 'Kemalöz Mah. 3. Sokak No: 8 Daire: 4, Merkez / Uşak', 'Soğansız olsun lütfen.', 'received',
  jsonb_build_array(jsonb_build_object('status','received','at', now())), true);

INSERT INTO public.notifications (audience, order_id, title, body) VALUES
  ('manager', '30000000-0000-4000-8000-000000000001', 'Yeni sipariş #1001', 'Ayşe Yılmaz (Demo) • 2 ürün çeşidi • 500,00 ₺ • Adrese teslim');