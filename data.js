// FORNACE: a fictional Neapolitan wood-fired pizzeria (Lumou sector demo). No address, no phone number.
// "LumOU DB" (Supabase). The anon key is public by design; RLS lets anon read available rows and insert orders only.
window.DB = {
  url: "https://hjlxuihsfsmnypzvrpwr.supabase.co",
  key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhqbHh1aWhzZnNtbnlwenZycHdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMTUwMjMsImV4cCI6MjExMTg5MTAyM30.Y1mDdNGX3MtqXDED7kO2zLrP9juIHU2zxB2YaG1a4V4",
  schema: "fornace",
};

// Contact for the accessibility statement and privacy page. A placeholder is never shown.
window.SITE = { email: "hello@example.com", a11yChecked: "2026-12-18" };
window.isPlaceholder = (s) => !s || /example|sample|placeholder|test@|הדוגמה|примерн|المثال/i.test(String(s));

// Fallback for fornace.menu (the site works before setup.sql is run).
// category: pizza (the switcher; img = 1..4 = img/pz<n>), antipasti, dolci. accent: text-safe on #1C1917.
const L = (en, he, ru, ar) => ({ en, he, ru, ar });
window.MENU = [
  { slug: "margherita", sort: 1, category: "pizza", price: 58, img: 1, accent: "#E8644A", available: true,
    name: L("Margherita", "מרגריטה", "Маргарита", "مارغريتا"),
    note: L("San Marzano, fior di latte, basil", "עגבניות סן מרצאנו, פיור די לאטה, בזיליקום", "Сан-Марцано, фьор-ди-латте, базилик", "طماطم سان مارزانو، فيور دي لاتي، ريحان"),
    desc: L("The one we judge ourselves by. Tomato crushed by hand, milk mozzarella torn just before the oven, basil added as it comes out.",
      "הפיצה שלפיה אנחנו בוחנים את עצמנו. עגבנייה מרוסקת ביד, מוצרלה טרייה שנקרעת רגע לפני התנור, ובזיליקום כשהיא יוצאת.",
      "Пицца, по которой мы судим о себе. Томаты, раздавленные вручную, моцарелла, порванная прямо перед печью, и базилик на выходе.",
      "البيتزا التي نحكم بها على أنفسنا. طماطم مهروسة باليد، وموزاريلا طازجة تُقطَّع قبل الفرن مباشرة، وريحان عند خروجها.") },
  { slug: "diavola", sort: 2, category: "pizza", price: 68, img: 2, accent: "#EE6B6B", available: true,
    name: L("Diavola al miele", "דיאבולה אל מיילה", "Дьявола с мёдом", "ديافولا بالعسل"),
    note: L("Spicy salami, honey, chilli", "סלמי חריף, דבש, צ'ילי", "Острая салями, мёд, чили", "سلامي حار، عسل، فلفل حار"),
    desc: L("Spicy salami that curls and crisps in the heat, then a thin line of wildflower honey to calm it down.",
      "סלמי חריף שמתקפל ומתפצפץ בחום, ואז קו דק של דבש פרחי בר שמרגיע אותו.",
      "Острая салями закручивается и хрустит в жару, а тонкая нить цветочного мёда смягчает остроту.",
      "سلامي حار يلتف ويتقرمش في الحرارة، ثم خيط رفيع من عسل الأزهار البرية يهدّئه.") },
  { slug: "burrata", sort: 3, category: "pizza", price: 74, img: 3, accent: "#EFE2C6", available: true,
    name: L("Burrata", "בוראטה", "Буррата", "بوراتا"),
    note: L("Burrata, cherry tomatoes, basil", "בוראטה, עגבניות שרי, בזיליקום", "Буррата, черри, базилик", "بوراتا، طماطم كرزية، ريحان"),
    desc: L("Baked with tomato and cherry tomatoes, then a whole burrata opened in the middle at the pass, cold against the hot crust.",
      "נאפית עם עגבניות ועגבניות שרי, ואז בוראטה שלמה נפתחת במרכז ליד הדלפק, קרה מול הבצק החם.",
      "Печём с томатами и черри, а на раздаче кладём в центр целую буррату: холодную рядом с горячим бортиком.",
      "تُخبز مع الطماطم والطماطم الكرزية، ثم تُفتح بوراتا كاملة في الوسط عند التقديم، باردة أمام العجين الساخن.") },
  { slug: "bosco", sort: 4, category: "pizza", price: 72, img: 4, accent: "#C99A6B", available: true,
    name: L("Bosco", "בוסקו", "Боско", "بوسكو"),
    note: L("Mushrooms, thyme, parmesan, truffle oil", "פטריות, טימין, פרמזן, שמן כמהין", "Грибы, тимьян, пармезан, трюфельное масло", "فطر، زعتر، بارميزان، زيت الكمأة"),
    desc: L("A white pizza: roasted wild mushrooms, thyme and shaved parmesan, finished with a few drops of truffle oil.",
      "פיצה לבנה: פטריות יער צלויות, טימין ופרמזן מגורר, ובסוף כמה טיפות של שמן כמהין.",
      "Белая пицца: запечённые лесные грибы, тимьян и стружка пармезана, в конце несколько капель трюфельного масла.",
      "بيتزا بيضاء: فطر بري محمّص وزعتر وبارميزان مبشور، وفي النهاية بضع قطرات من زيت الكمأة.") },
  { slug: "focaccia", sort: 10, category: "antipasti", price: 24, available: true, name: L("Focaccia al rosmarino", "פוקאצ'ה רוזמרין", "Фокачча с розмарином", "فوكاتشيا بإكليل الجبل"), note: L("From the same dough, sea salt", "מאותו בצק, מלח ים", "Из того же теста, морская соль", "من العجين نفسه، ملح بحري") },
  { slug: "arancini", sort: 11, category: "antipasti", price: 32, available: true, name: L("Arancini", "ארנצ'יני", "Аранчини", "أرانتشيني"), note: L("Three, saffron risotto, mozzarella", "שלושה, ריזוטו זעפרן, מוצרלה", "Три штуки, ризотто с шафраном, моцарелла", "ثلاث قطع، ريزوتو بالزعفران، موزاريلا") },
  { slug: "finocchio", sort: 12, category: "antipasti", price: 36, available: true, name: L("Fennel and orange salad", "סלט שומר ותפוז", "Салат из фенхеля и апельсина", "سلطة الشمر والبرتقال"), note: L("Olives, mint, lemon", "זיתים, נענע, לימון", "Оливки, мята, лимон", "زيتون، نعناع، ليمون") },
  { slug: "olive", sort: 13, category: "antipasti", price: 22, available: true, name: L("Warm olives", "זיתים חמים", "Тёплые оливки", "زيتون دافئ"), note: L("Orange peel, fennel seed", "קליפת תפוז, זרעי שומר", "Апельсиновая цедра, семена фенхеля", "قشر البرتقال، بذور الشمر") },
  { slug: "tiramisu", sort: 20, category: "dolci", price: 34, available: true, name: L("Tiramisù", "טירמיסו", "Тирамису", "تيراميسو"), note: L("Made every morning", "מוכן בכל בוקר", "Готовим каждое утро", "يُحضَّر كل صباح") },
  { slug: "cannolo", sort: 21, category: "dolci", price: 22, available: true, name: L("Cannolo", "קנולו", "Канноло", "كانولو"), note: L("Ricotta, pistachio, filled to order", "ריקוטה, פיסטוק, ממולא בהזמנה", "Рикотта, фисташка, начиняем при заказе", "ريكوتا، فستق، يُحشى عند الطلب") },
  { slug: "gelato", sort: 22, category: "dolci", price: 26, available: true, name: L("Fior di latte gelato", "ג'לאטו פיור די לאטה", "Джелато фьор-ди-латте", "جيلاتو فيور دي لاتي"), note: L("Olive oil, sea salt", "שמן זית, מלח ים", "Оливковое масло, морская соль", "زيت زيتون، ملح بحري") },
];

// Oven clip (k1): 121 frames, packed 8 per atlas (4 x 2). d = 1920x1080 frames, m = 1080x1080 square crops on the pizza.
window.OVEN = { frames: 121, per: 8, cols: 4, d: [1920, 1080], m: [1080, 1080] };
