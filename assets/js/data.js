/* Merhi Precious Metals Trading: everything the page says and sells. Edit here; the page redraws itself. */
window.MT = window.MT || {};
(function (MT) {
  MT.OZ = 31.1034768; // grams in a troy ounce

  MT.contact = { wa: "96171141017", phone: "+961 71 141 017", email: "info@merhi.investment", lat: 33.56239674, lng: 35.38937276 };

  /* Where the live price comes from. The page asks its own /api/spot first (a small relay with a short cache),
     then the source directly; if neither answers it shows the last price it knew and says so. */
  MT.feed = { own: "/api/spot", direct: "https://api.gold-api.com/price/", every: 15000 };
  MT.snapshot = { xau: 3617.73, xag: 42.62, at: "2026-12-28T00:45:00Z" };

  /* The catalogue. Counts are the ones on merhi.trading; the sizes are a sample of each range.
     g = fine weight in grams, f = fineness, w = what is struck on the piece. */
  const bar = (id, cat, m, w, g, f) => ({ id, cat, m, w, g, f, kind: "bar" });
  const coin = (id, w, g, f) => ({ id, cat: "coins", m: "au", w, g, f, kind: "coin" });
  MT.categories = [
    { id: "local", count: 11 }, { id: "swiss", count: 14 }, { id: "coins", count: 4 }, { id: "silver", count: 6 }
  ];
  MT.products = [
    bar("L025", "local", "au", "0.25 g", 0.25, 0.9999), bar("L05", "local", "au", "0.5 g", 0.5, 0.9999),
    bar("L1", "local", "au", "1 g", 1, 0.9999), bar("L2", "local", "au", "2.5 g", 2.5, 0.9999),
    bar("L5", "local", "au", "5 g", 5, 0.9999), bar("L10", "local", "au", "10 g", 10, 0.9999),
    bar("LOZ", "local", "au", "1 oz", MT.OZ, 0.9999),
    bar("S1", "swiss", "au", "1 g", 1, 0.9999), bar("S5", "swiss", "au", "5 g", 5, 0.9999),
    bar("S10", "swiss", "au", "10 g", 10, 0.9999), bar("S20", "swiss", "au", "20 g", 20, 0.9999),
    bar("SOZ", "swiss", "au", "1 oz", MT.OZ, 0.9999), bar("S50", "swiss", "au", "50 g", 50, 0.9999),
    bar("S100", "swiss", "au", "100 g", 100, 0.9999), bar("S250", "swiss", "au", "250 g", 250, 0.9999),
    coin("C8", "7.98 g", 7.98, 0.9167), coin("C4", "3.99 g", 3.99, 0.9167),
    coin("C2", "1.99 g", 1.99, 0.9167), coin("COZ", "1 oz", MT.OZ, 0.9999),
    bar("AOZ", "silver", "ag", "1 oz", MT.OZ, 0.999), bar("A50", "silver", "ag", "50 g", 50, 0.999),
    bar("A100", "silver", "ag", "100 g", 100, 0.999), bar("A250", "silver", "ag", "250 g", 250, 0.999),
    bar("A500", "silver", "ag", "500 g", 500, 0.999), bar("A1K", "silver", "ag", "1 kg", 1000, 0.999)
  ];

  MT.calc = [
    { id: "m24", m: "au", f: 1 }, { id: "m22", m: "au", f: 0.9167 }, { id: "m21", m: "au", f: 0.875 },
    { id: "m18", m: "au", f: 0.75 }, { id: "mAg", m: "ag", f: 0.999 }
  ];
  MT.quick = [[1, "g"], [5, "g"], [10, "g"], [1, "oz"], [100, "g"], [1, "kg"]];
  MT.pay = ["OMT Pay", "Whish", "Visa", "Mastercard"];

  MT.words = {
    en: {
      navMarket: "Live market", navCalc: "Calculator", navProducts: "Products", navAbout: "About", navContact: "Contact", menu: "Menu", skip: "Skip intro",
      heroKicker: "Precious metals · Hlaliyeh, Saida",
      heroTitle: "Gold and silver at the live price.",
      heroLead: "Bars, ounces and coins from Merhi. Watch the market move as it happens, work out what any weight is worth, and order on WhatsApp in a minute.",
      ctaMarket: "See live prices", ctaWa: "Order on WhatsApp",
      rGoldOz: "Gold / ounce", rGoldG: "Gold 24K / gram", rSilverOz: "Silver / ounce",
      stampLive: "Live · updated {t}", stampWait: "Connecting to the market…", stampOld: "Last known price · {t}",
      barTag: "One ounce of fine gold right now: {v}", barHint: "Drag to turn · tap for a full turn",
      mkKicker: "Live market", mkTitle: "The price, as it moves.",
      mkLead: "Gold and silver spot prices in US dollars, refreshed every few seconds. No chart tools to learn: just the number, per ounce, per gram and per kilo.",
      gold: "Gold", silver: "Silver", perOz: "per ounce", perG: "per gram", perKg: "per kilo", since: "since you opened this page", collecting: "The line draws itself as the price moves.",
      karatsLabel: "Gold per gram, by karat",
      mkNote: "Spot prices from gold-api.com, shown for guidance. Your final price is confirmed by Merhi.",
      calcKicker: "Calculator", calcTitle: "What is it worth today?",
      calcLead: "Pick the metal, type the weight, and the value follows the live price. Buying or selling, you arrive knowing the number.",
      s1a: "Choose", s1b: "A bar, an ounce or a coin, in gold or silver.",
      s2a: "Confirm", s2b: "Send it on WhatsApp. Merhi confirms the final price and availability.",
      s3a: "Receive", s3b: "Collect in Hlaliyeh, Saida, or have it delivered insured.",
      calcMetal: "Metal", calcWeight: "Weight", calcWa: "Ask for this on WhatsApp", calcSum: "{w} × {p} per gram",
      calcNote: "Metal value at the live spot price. Bars and coins carry a small minting premium on top.",
      m24: "Gold 24K", m22: "22K", m21: "21K", m18: "18K", mAg: "Silver", uG: "g", uOz: "oz", uKg: "kg",
      m24Long: "24K gold", m22Long: "22K gold", m21Long: "21K gold", m18Long: "18K gold", mAgLong: "silver",
      prKicker: "Products", prTitle: "Bars, ounces and coins.",
      prLead: "Every piece shows what its metal is worth at this moment. Tap one to order it.",
      cat_local: "Local ounce gold", cat_swiss: "Swiss gold", cat_coins: "Gold coins", cat_silver: "Imported silver", items: "{n} items",
      prNote: "The sizes here are a sample of the catalogue. Values are the metal at the live spot price; the shop price, with its premium, is confirmed on WhatsApp.",
      value: "Metal value now", order: "Order", goldBar: "{w} gold bar", silverBar: "{w} silver bar", goldCoin: "Gold coin, {w}", fine: "Fineness {f}",
      abKicker: "About Merhi", abTitle: "A trusted name in precious metals.",
      abP1: "Merhi for Precious Metals Trading buys and sells gold and silver from Hlaliyeh, Saida: local ounces, Swiss bars, coins and imported silver.",
      abP2: "Prices follow the world market, purity is certified, and every order is confirmed with you directly before it is paid for.",
      payLabel: "Pay with",
      t1a: "Certified purity", t1b: "Pieces come from trusted suppliers, many with their purity certificate.",
      t2a: "Live, open pricing", t2b: "Prices follow the world spot price, and you can see it right here.",
      t3a: "Insured delivery", t3b: "Orders are shipped insured and tracked, or collected in Saida.",
      t4a: "Buyback", t4b: "Merhi buys certain products back at the market rate of the day.",
      fqKicker: "Questions", fqTitle: "Good to know.",
      q1: "How are prices set?", a1: "Gold and silver follow the world spot price, which moves through the day. This site shows that price live; Merhi confirms the final price of your piece when you order.",
      q2: "Are the products authentic?", a2: "Products come from trusted suppliers with a guarantee of authenticity, and many carry a purity certificate that meets international standards.",
      q3: "How do payment and delivery work?", a3: "You can pay with OMT Pay, Whish, Visa or Mastercard. Orders are shipped insured with tracking, or you can collect in Hlaliyeh, Saida.",
      q4: "Can I sell my gold or silver back?", a4: "Yes, for certain products. The buyback price is based on the market rate at the time of the sale.",
      ctKicker: "Visit or message", ctTitle: "Hlaliyeh, Saida.",
      ctLead: "Message Merhi on WhatsApp for today's price on any piece, or pass by the shop.",
      ctWhere: "Address", ctAddress: "Hlaliyeh, Saida, Lebanon", ctPhone: "Phone and WhatsApp", ctMail: "Email", ctMap: "Open in Google Maps",
      ftLine: "Gold and silver at the live price, from Saida.", ftDemo: "Demo preview, not yet the official website. Logo redrawn for this preview.",
      shQty: "Quantity", shGet: "Receive it", getPick: "Collect in Saida", getShip: "Insured delivery", shPay: "Pay with", shTotal: "Metal value now",
      shSend: "Send order on WhatsApp", shNote: "Merhi replies with the final price and availability before anything is paid.",
      waAsk: "Hello Merhi, I would like today's price for gold and silver.",
      waOrder: "Hello Merhi, I would like to order:\n• {q} × {name} ({fine})\nReceive: {get}\nPay with: {pay}\nMetal value at the live price: {v} (gold {xau}/oz, silver {xag}/oz, {t})\nPlease confirm the final price and availability.",
      waCalc: "Hello Merhi, I am asking about {w} of {metal}. Value at the live price: {v} ({t}). What is your price today?"
    },
    ar: {
      navMarket: "السوق المباشر", navCalc: "الحاسبة", navProducts: "المنتجات", navAbout: "من نحن", navContact: "تواصل", menu: "القائمة", skip: "تخطَّ المقدّمة",
      heroKicker: "معادن ثمينة · الهلالية، صيدا",
      heroTitle: "ذهب وفضة بالسعر المباشر.",
      heroLead: "سبائك وأونصات وعملات ذهبية من مرعي. تابع حركة السوق لحظة بلحظة، احسب قيمة أي وزن، واطلب عبر واتساب خلال دقيقة.",
      ctaMarket: "شاهد الأسعار المباشرة", ctaWa: "اطلب عبر واتساب",
      rGoldOz: "الذهب / أونصة", rGoldG: "ذهب 24 / غرام", rSilverOz: "الفضة / أونصة",
      stampLive: "مباشر · آخر تحديث {t}", stampWait: "جارٍ الاتصال بالسوق…", stampOld: "آخر سعر معروف · {t}",
      barTag: "أونصة الذهب الصافي الآن: {v}", barHint: "اسحب للتدوير · انقر لدورة كاملة",
      mkKicker: "السوق المباشر", mkTitle: "السعر كما يتحرّك.",
      mkLead: "أسعار الذهب والفضة العالمية بالدولار الأميركي، تتحدّث كل بضع ثوانٍ. بلا أدوات رسوم معقّدة: الرقم فقط، للأونصة وللغرام وللكيلو.",
      gold: "الذهب", silver: "الفضة", perOz: "للأونصة", perG: "للغرام", perKg: "للكيلو", since: "منذ فتحت هذه الصفحة", collecting: "الخط يرسم نفسه مع حركة السعر.",
      karatsLabel: "سعر غرام الذهب حسب العيار",
      mkNote: "الأسعار العالمية من gold-api.com وهي للاستدلال. السعر النهائي يؤكّده مرعي.",
      calcKicker: "الحاسبة", calcTitle: "كم تساوي اليوم؟",
      calcLead: "اختر المعدن واكتب الوزن، والقيمة تتبع السعر المباشر. سواء كنت تشتري أو تبيع، تصل وأنت تعرف الرقم.",
      s1a: "اختر", s1b: "سبيكة أو أونصة أو عملة، ذهباً أو فضة.",
      s2a: "أكّد", s2b: "أرسل طلبك عبر واتساب، ومرعي يؤكّد السعر النهائي والتوفّر.",
      s3a: "استلم", s3b: "استلم من الهلالية في صيدا، أو يصلك الطلب بتوصيل مؤمَّن.",
      calcMetal: "المعدن", calcWeight: "الوزن", calcWa: "اسأل عن هذا عبر واتساب", calcSum: "{w} × {p} للغرام",
      calcNote: "قيمة المعدن بالسعر العالمي المباشر. يُضاف على السبائك والعملات هامش بسيط للسكّ.",
      m24: "ذهب 24", m22: "22", m21: "21", m18: "18", mAg: "فضة", uG: "غ", uOz: "أونصة", uKg: "كغ",
      m24Long: "ذهب عيار 24", m22Long: "ذهب عيار 22", m21Long: "ذهب عيار 21", m18Long: "ذهب عيار 18", mAgLong: "فضة",
      prKicker: "المنتجات", prTitle: "سبائك وأونصات وعملات.",
      prLead: "كل قطعة تُظهر قيمة معدنها في هذه اللحظة. اضغط على القطعة لطلبها.",
      cat_local: "أونصات ذهب محلية", cat_swiss: "ذهب سويسري", cat_coins: "عملات ذهبية", cat_silver: "فضة مستوردة", items: "{n} صنف",
      prNote: "الأوزان المعروضة عيّنة من الكتالوج. القيم هي قيمة المعدن بالسعر العالمي المباشر، وسعر المحل مع هامشه يُؤكَّد عبر واتساب.",
      value: "قيمة المعدن الآن", order: "اطلب", goldBar: "سبيكة ذهب {w}", silverBar: "سبيكة فضة {w}", goldCoin: "عملة ذهبية، {w}", fine: "العيار {f}",
      abKicker: "عن مرعي", abTitle: "اسم موثوق في المعادن الثمينة.",
      abP1: "مرعي لتجارة المعادن الثمينة يبيع ويشتري الذهب والفضة من الهلالية في صيدا: أونصات محلية، سبائك سويسرية، عملات ذهبية وفضة مستوردة.",
      abP2: "الأسعار تتبع السوق العالمي، والعيار موثَّق، وكل طلب يُؤكَّد معك مباشرة قبل الدفع.",
      payLabel: "ادفع عبر",
      t1a: "عيار موثَّق", t1b: "القطع من مورّدين موثوقين، وكثير منها مع شهادة العيار.",
      t2a: "تسعير مباشر وواضح", t2b: "الأسعار تتبع السعر العالمي، وتراه هنا أمامك.",
      t3a: "توصيل مؤمَّن", t3b: "تُشحن الطلبات مؤمَّنة مع تتبّع، أو تُستلم من صيدا.",
      t4a: "إعادة الشراء", t4b: "يشتري مرعي بعض المنتجات منك بسعر السوق في يومه.",
      fqKicker: "أسئلة", fqTitle: "ما يهمّك معرفته.",
      q1: "كيف تُحدَّد الأسعار؟", a1: "الذهب والفضة يتبعان السعر العالمي الذي يتغيّر خلال اليوم. الموقع يعرض هذا السعر مباشرة، ومرعي يؤكّد السعر النهائي لقطعتك عند الطلب.",
      q2: "هل المنتجات أصلية؟", a2: "المنتجات من مورّدين موثوقين مع ضمان الأصالة، وكثير منها يحمل شهادة عيار مطابقة للمعايير العالمية.",
      q3: "كيف يتمّ الدفع والتوصيل؟", a3: "يمكنك الدفع عبر OMT Pay أو Whish أو Visa أو Mastercard. تُشحن الطلبات مؤمَّنة مع تتبّع، أو تستلمها من الهلالية في صيدا.",
      q4: "هل أستطيع بيع ذهبي أو فضّتي؟", a4: "نعم، لبعض المنتجات. سعر إعادة الشراء يعتمد على سعر السوق وقت البيع.",
      ctKicker: "زُرنا أو راسلنا", ctTitle: "الهلالية، صيدا.",
      ctLead: "راسل مرعي عبر واتساب لمعرفة سعر اليوم لأي قطعة، أو تفضّل إلى المحل.",
      ctWhere: "العنوان", ctAddress: "الهلالية، صيدا، لبنان", ctPhone: "الهاتف وواتساب", ctMail: "البريد الإلكتروني", ctMap: "افتح في خرائط Google",
      ftLine: "ذهب وفضة بالسعر المباشر، من صيدا.", ftDemo: "نسخة تجريبية، وليست الموقع الرسمي بعد. الشعار أُعيد رسمه لهذه النسخة.",
      shQty: "الكمية", shGet: "طريقة الاستلام", getPick: "استلام من صيدا", getShip: "توصيل مؤمَّن", shPay: "الدفع عبر", shTotal: "قيمة المعدن الآن",
      shSend: "أرسل الطلب عبر واتساب", shNote: "يردّ مرعي بالسعر النهائي والتوفّر قبل أي دفع.",
      waAsk: "مرحباً مرعي، أودّ معرفة سعر اليوم للذهب والفضة.",
      waOrder: "مرحباً مرعي، أودّ طلب:\n• {q} × {name} ({fine})\nالاستلام: {get}\nالدفع عبر: {pay}\nقيمة المعدن بالسعر المباشر: {v} (الذهب {xau} للأونصة، الفضة {xag} للأونصة، {t})\nالرجاء تأكيد السعر النهائي والتوفّر.",
      waCalc: "مرحباً مرعي، أسأل عن {w} من {metal}. القيمة بالسعر المباشر: {v} ({t}). ما سعركم اليوم؟"
    }
  };
})(window.MT);
