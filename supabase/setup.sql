-- FORNACE (Lumou sector demo: pizza). Schema "fornace" in "LumOU DB".
-- Run once in the Supabase SQL editor. Safe to re-run.
-- After running: Project Settings > API > Exposed schemas: add "fornace".
--   menu: public read of available rows; only lumoriuriya@gmail.com writes (the admin).
--   orders: anon may INSERT only (the pickup form); only the admin reads, updates or deletes.

create schema if not exists fornace;

create table if not exists fornace.menu (
  slug        text primary key check (slug ~ '^[a-z0-9_-]{2,40}$'),
  sort        integer not null default 0,
  category    text not null default 'pizza' check (category in ('pizza', 'antipasti', 'dolci')),
  price       numeric(6,2) not null check (price >= 0),          -- ILS, VAT included
  img         integer check (img is null or img between 1 and 4), -- pizza photo img/pz<n>
  accent      text check (accent is null or accent ~ '^#[0-9A-Fa-f]{6}$'),
  name        jsonb not null,                                     -- {"en","he","ru","ar"}
  note        jsonb not null default '{}'::jsonb,
  "desc"      jsonb not null default '{}'::jsonb,
  available   boolean not null default true,
  updated_at  timestamptz not null default now()
);
alter table fornace.menu enable row level security;

create table if not exists fornace.orders (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  name        text not null check (char_length(name) between 1 and 120),
  email       text not null check (char_length(email) <= 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  pickup_time text not null check (pickup_time ~ '^(18|19|20|21|22):(00|15|30|45)$|^23:00$'),
  items       jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 40),
  total       numeric(8,2) not null check (total >= 0 and total < 100000),
  note        text check (note is null or char_length(note) <= 1000),
  consent     boolean not null check (consent),
  lang        text check (lang is null or lang in ('he', 'en', 'ru', 'ar')),
  status      text not null default 'new' check (status in ('new', 'baking', 'collected'))
);
alter table fornace.orders enable row level security;

drop policy if exists "menu public read" on fornace.menu;
create policy "menu public read" on fornace.menu for select to anon, authenticated
  using (available or lower(auth.jwt() ->> 'email') = 'lumoriuriya@gmail.com');
drop policy if exists "menu admin write" on fornace.menu;
create policy "menu admin write" on fornace.menu for all to authenticated
  using (lower(auth.jwt() ->> 'email') = 'lumoriuriya@gmail.com')
  with check (lower(auth.jwt() ->> 'email') = 'lumoriuriya@gmail.com');

drop policy if exists "orders anon insert" on fornace.orders;
create policy "orders anon insert" on fornace.orders for insert to anon, authenticated with check (consent and status = 'new');
drop policy if exists "orders admin read" on fornace.orders;
create policy "orders admin read" on fornace.orders for select to authenticated
  using (lower(auth.jwt() ->> 'email') = 'lumoriuriya@gmail.com');
drop policy if exists "orders admin update" on fornace.orders;
create policy "orders admin update" on fornace.orders for update to authenticated
  using (lower(auth.jwt() ->> 'email') = 'lumoriuriya@gmail.com')
  with check (lower(auth.jwt() ->> 'email') = 'lumoriuriya@gmail.com');
drop policy if exists "orders admin delete" on fornace.orders;
create policy "orders admin delete" on fornace.orders for delete to authenticated
  using (lower(auth.jwt() ->> 'email') = 'lumoriuriya@gmail.com');

grant usage on schema fornace to anon, authenticated;
revoke all on fornace.menu, fornace.orders from anon, authenticated;
grant select on fornace.menu to anon, authenticated;
grant insert, update, delete on fornace.menu to authenticated;
grant insert (name, email, pickup_time, items, total, note, consent, lang) on fornace.orders to anon, authenticated;
grant select, update (status), delete on fornace.orders to authenticated;

-- seed (same as data.js; only fills empty rows)
insert into fornace.menu (slug, sort, category, price, img, accent, name, note, "desc") values
  ('margherita', 1, 'pizza', 58, 1, '#E8644A', '{"en":"Margherita","he":"מרגריטה","ru":"Маргарита","ar":"مارغريتا"}', '{"en":"San Marzano, fior di latte, basil","he":"עגבניות סן מרצאנו, פיור די לאטה, בזיליקום","ru":"Сан-Марцано, фьор-ди-латте, базилик","ar":"طماطم سان مارزانو، فيور دي لاتي، ريحان"}', '{"en":"The one we judge ourselves by. Tomato crushed by hand, milk mozzarella torn just before the oven, basil added as it comes out.","he":"הפיצה שלפיה אנחנו בוחנים את עצמנו. עגבנייה מרוסקת ביד, מוצרלה טרייה שנקרעת רגע לפני התנור, ובזיליקום כשהיא יוצאת.","ru":"Пицца, по которой мы судим о себе. Томаты, раздавленные вручную, моцарелла, порванная прямо перед печью, и базилик на выходе.","ar":"البيتزا التي نحكم بها على أنفسنا. طماطم مهروسة باليد، وموزاريلا طازجة تُقطَّع قبل الفرن مباشرة، وريحان عند خروجها."}'),
  ('diavola', 2, 'pizza', 68, 2, '#EE6B6B', '{"en":"Diavola al miele","he":"דיאבולה אל מיילה","ru":"Дьявола с мёдом","ar":"ديافولا بالعسل"}', '{"en":"Spicy salami, honey, chilli","he":"סלמי חריף, דבש, צ''ילי","ru":"Острая салями, мёд, чили","ar":"سلامي حار، عسل، فلفل حار"}', '{"en":"Spicy salami that curls and crisps in the heat, then a thin line of wildflower honey to calm it down.","he":"סלמי חריף שמתקפל ומתפצפץ בחום, ואז קו דק של דבש פרחי בר שמרגיע אותו.","ru":"Острая салями закручивается и хрустит в жару, а тонкая нить цветочного мёда смягчает остроту.","ar":"سلامي حار يلتف ويتقرمش في الحرارة، ثم خيط رفيع من عسل الأزهار البرية يهدّئه."}'),
  ('burrata', 3, 'pizza', 74, 3, '#EFE2C6', '{"en":"Burrata","he":"בוראטה","ru":"Буррата","ar":"بوراتا"}', '{"en":"Burrata, cherry tomatoes, basil","he":"בוראטה, עגבניות שרי, בזיליקום","ru":"Буррата, черри, базилик","ar":"بوراتا، طماطم كرزية، ريحان"}', '{"en":"Baked with tomato and cherry tomatoes, then a whole burrata opened in the middle at the pass, cold against the hot crust.","he":"נאפית עם עגבניות ועגבניות שרי, ואז בוראטה שלמה נפתחת במרכז ליד הדלפק, קרה מול הבצק החם.","ru":"Печём с томатами и черри, а на раздаче кладём в центр целую буррату: холодную рядом с горячим бортиком.","ar":"تُخبز مع الطماطم والطماطم الكرزية، ثم تُفتح بوراتا كاملة في الوسط عند التقديم، باردة أمام العجين الساخن."}'),
  ('bosco', 4, 'pizza', 72, 4, '#C99A6B', '{"en":"Bosco","he":"בוסקו","ru":"Боско","ar":"بوسكو"}', '{"en":"Mushrooms, thyme, parmesan, truffle oil","he":"פטריות, טימין, פרמזן, שמן כמהין","ru":"Грибы, тимьян, пармезан, трюфельное масло","ar":"فطر، زعتر، بارميزان، زيت الكمأة"}', '{"en":"A white pizza: roasted wild mushrooms, thyme and shaved parmesan, finished with a few drops of truffle oil.","he":"פיצה לבנה: פטריות יער צלויות, טימין ופרמזן מגורר, ובסוף כמה טיפות של שמן כמהין.","ru":"Белая пицца: запечённые лесные грибы, тимьян и стружка пармезана, в конце несколько капель трюфельного масла.","ar":"بيتزا بيضاء: فطر بري محمّص وزعتر وبارميزان مبشور، وفي النهاية بضع قطرات من زيت الكمأة."}'),
  ('focaccia', 10, 'antipasti', 24, null, null, '{"en":"Focaccia al rosmarino","he":"פוקאצ''ה רוזמרין","ru":"Фокачча с розмарином","ar":"فوكاتشيا بإكليل الجبل"}', '{"en":"From the same dough, sea salt","he":"מאותו בצק, מלח ים","ru":"Из того же теста, морская соль","ar":"من العجين نفسه، ملح بحري"}', '{}'),
  ('arancini', 11, 'antipasti', 32, null, null, '{"en":"Arancini","he":"ארנצ''יני","ru":"Аранчини","ar":"أرانتشيني"}', '{"en":"Three, saffron risotto, mozzarella","he":"שלושה, ריזוטו זעפרן, מוצרלה","ru":"Три штуки, ризотто с шафраном, моцарелла","ar":"ثلاث قطع، ريزوتو بالزعفران، موزاريلا"}', '{}'),
  ('finocchio', 12, 'antipasti', 36, null, null, '{"en":"Fennel and orange salad","he":"סלט שומר ותפוז","ru":"Салат из фенхеля и апельсина","ar":"سلطة الشمر والبرتقال"}', '{"en":"Olives, mint, lemon","he":"זיתים, נענע, לימון","ru":"Оливки, мята, лимон","ar":"زيتون، نعناع، ليمون"}', '{}'),
  ('olive', 13, 'antipasti', 22, null, null, '{"en":"Warm olives","he":"זיתים חמים","ru":"Тёплые оливки","ar":"زيتون دافئ"}', '{"en":"Orange peel, fennel seed","he":"קליפת תפוז, זרעי שומר","ru":"Апельсиновая цедра, семена фенхеля","ar":"قشر البرتقال، بذور الشمر"}', '{}'),
  ('tiramisu', 20, 'dolci', 34, null, null, '{"en":"Tiramisù","he":"טירמיסו","ru":"Тирамису","ar":"تيراميسو"}', '{"en":"Made every morning","he":"מוכן בכל בוקר","ru":"Готовим каждое утро","ar":"يُحضَّر كل صباح"}', '{}'),
  ('cannolo', 21, 'dolci', 22, null, null, '{"en":"Cannolo","he":"קנולו","ru":"Канноло","ar":"كانولو"}', '{"en":"Ricotta, pistachio, filled to order","he":"ריקוטה, פיסטוק, ממולא בהזמנה","ru":"Рикотта, фисташка, начиняем при заказе","ar":"ريكوتا، فستق، يُحشى عند الطلب"}', '{}'),
  ('gelato', 22, 'dolci', 26, null, null, '{"en":"Fior di latte gelato","he":"ג''לאטו פיור די לאטה","ru":"Джелато фьор-ди-латте","ar":"جيلاتو فيور دي لاتي"}', '{"en":"Olive oil, sea salt","he":"שמן זית, מלח ים","ru":"Оливковое масло, морская соль","ar":"زيت زيتون، ملح بحري"}', '{}')
on conflict (slug) do nothing;
notify pgrst, 'reload schema';
