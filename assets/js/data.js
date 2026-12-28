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

  MT.chart = { xau: "OANDA:XAUUSD", xag: "OANDA:XAGUSD", frames: [["15", "15m"], ["60", "1H"], ["240", "4H"], ["D", "1D"]] };

  MT.words = {
    en: {
      navMarket: "Prices", navCalc: "Calculator", navProducts: "Products", navAbout: "About", navContact: "Contact", menu: "Menu", themeBtn: "Light or dark",
      heroKicker: "Precious metals · Saida", heroTitle: "Gold and silver at the live price", heroLead: "Bars, ounces and coins. Order on WhatsApp.",
      ctaMarket: "Live prices", ctaWa: "WhatsApp",
      rGoldOz: "Gold / ounce", rGoldG: "Gold 24K / gram", rSilverOz: "Silver / ounce",
      stampLive: "Live · {t}", stampWait: "Connecting…", stampOld: "Last price · {t}", blockGold: "1 kg of gold now", blockSilver: "1 kg of silver now",
      mkTitle: "Live prices", gold: "Gold", silver: "Silver", perOz: "per ounce", perG: "per gram", perKg: "per kilo", since: "this visit",
      karatsLabel: "Gold per gram", mkNote: "World spot price. Merhi confirms your final price.", chartBy: "Chart by TradingView", chartOff: "The chart could not load. Prices above are still live.",
      calcTitle: "Calculator", calcMetal: "Metal", calcWeight: "Weight", calcValue: "Value now", calcWa: "Ask on WhatsApp", calcSum: "{w} × {p} per gram",
      calcNote: "Metal value only, before the minting premium.",
      m24: "Gold 24K", m22: "22K", m21: "21K", m18: "18K", mAg: "Silver", uG: "g", uOz: "oz", uKg: "kg",
      m24Long: "24K gold", m22Long: "22K gold", m21Long: "21K gold", m18Long: "18K gold", mAgLong: "silver",
      prTitle: "Products", cat_local: "Local ounce gold", cat_swiss: "Swiss gold", cat_coins: "Gold coins", cat_silver: "Imported silver", items: "{n} items",
      prNote: "Sample sizes. Metal value shown; shop price on WhatsApp.",
      order: "Order", goldBar: "{w} gold bar", silverBar: "{w} silver bar", goldCoin: "Gold coin, {w}", fine: "{f}",
      abTitle: "About Merhi", abP1: "Merhi buys and sells gold and silver in Hlaliyeh, Saida.",
      t1a: "Certified", t1b: "Purity certificate with the piece", t2a: "Insured delivery", t2b: "Tracked, or collect in Saida", t3a: "Buyback", t3b: "At the market rate of the day", t4a: "Pay with",
      fqTitle: "FAQ",
      q1: "How are prices set?", a1: "They follow the world spot price. Merhi confirms your final price when you order.",
      q2: "Are the products authentic?", a2: "Yes. They come from trusted suppliers, many with a purity certificate.",
      q3: "How do I pay and receive?", a3: "OMT Pay, Whish, Visa or Mastercard. Insured delivery, or collect in Saida.",
      q4: "Can I sell back to Merhi?", a4: "Yes, for certain products, at the market rate of the day.",
      ctTitle: "Visit us", ctWhere: "Address", ctAddress: "Hlaliyeh, Saida, Lebanon", ctPhone: "Phone and WhatsApp", ctMail: "Email", ctMap: "Google Maps",
      ftDemo: "Demo preview, not yet the official website. Logo redrawn.",
      shQty: "Quantity", shGet: "Receive", getPick: "Collect in Saida", getShip: "Insured delivery", shPay: "Pay with", shTotal: "Metal value now",
      shSend: "Send on WhatsApp", shNote: "Merhi confirms the final price before you pay.",
      waAsk: "Hello Merhi, I would like today's price for gold and silver.",
      waOrder: "Hello Merhi, I would like to order:\n• {q} × {name} ({fine})\nReceive: {get}\nPay with: {pay}\nMetal value at the live price: {v} (gold {xau}/oz, silver {xag}/oz, {t})\nPlease confirm the final price and availability.",
      waCalc: "Hello Merhi, I am asking about {w} of {metal}. Value at the live price: {v} ({t}). What is your price today?"
    },
    ar: {
      navMarket: "الأسعار", navCalc: "الحاسبة", navProducts: "المنتجات", navAbout: "عن مرعي", navContact: "تواصل", menu: "القائمة", themeBtn: "فاتح أو داكن",
      heroKicker: "معادن ثمينة · صيدا", heroTitle: "ذهب وفضة بالسعر المباشر", heroLead: "سبائك، أونصات وعملات. اطلب عبر واتساب.",
      ctaMarket: "الأسعار المباشرة", ctaWa: "واتساب",
      rGoldOz: "الذهب / أونصة", rGoldG: "ذهب 24 / غرام", rSilverOz: "الفضة / أونصة",
      stampLive: "مباشر · {t}", stampWait: "جارٍ الاتصال…", stampOld: "آخر سعر · {t}", blockGold: "كيلو الذهب الآن", blockSilver: "كيلو الفضة الآن",
      mkTitle: "الأسعار المباشرة", gold: "الذهب", silver: "الفضة", perOz: "للأونصة", perG: "للغرام", perKg: "للكيلو", since: "هذه الزيارة",
      karatsLabel: "غرام الذهب", mkNote: "السعر العالمي. مرعي يؤكّد سعرك النهائي.", chartBy: "الرسم البياني من TradingView", chartOff: "تعذّر تحميل الرسم البياني. الأسعار أعلاه ما زالت مباشرة.",
      calcTitle: "الحاسبة", calcMetal: "المعدن", calcWeight: "الوزن", calcValue: "القيمة الآن", calcWa: "اسأل عبر واتساب", calcSum: "{w} × {p} للغرام",
      calcNote: "قيمة المعدن فقط، قبل هامش السكّ.",
      m24: "ذهب 24", m22: "22", m21: "21", m18: "18", mAg: "فضة", uG: "غ", uOz: "أونصة", uKg: "كغ",
      m24Long: "ذهب عيار 24", m22Long: "ذهب عيار 22", m21Long: "ذهب عيار 21", m18Long: "ذهب عيار 18", mAgLong: "فضة",
      prTitle: "المنتجات", cat_local: "أونصات ذهب محلية", cat_swiss: "ذهب سويسري", cat_coins: "عملات ذهبية", cat_silver: "فضة مستوردة", items: "{n} صنف",
      prNote: "أوزان نموذجية. المعروض قيمة المعدن، وسعر المحل عبر واتساب.",
      order: "اطلب", goldBar: "سبيكة ذهب {w}", silverBar: "سبيكة فضة {w}", goldCoin: "عملة ذهبية، {w}", fine: "{f}",
      abTitle: "عن مرعي", abP1: "مرعي يبيع ويشتري الذهب والفضة في الهلالية، صيدا.",
      t1a: "عيار موثَّق", t1b: "شهادة العيار مع القطعة", t2a: "توصيل مؤمَّن", t2b: "مع تتبّع، أو استلام من صيدا", t3a: "إعادة الشراء", t3b: "بسعر السوق في يومه", t4a: "طرق الدفع",
      fqTitle: "أسئلة شائعة",
      q1: "كيف تُحدَّد الأسعار؟", a1: "تتبع السعر العالمي، ومرعي يؤكّد سعرك النهائي عند الطلب.",
      q2: "هل المنتجات أصلية؟", a2: "نعم. من مورّدين موثوقين، وكثير منها مع شهادة عيار.",
      q3: "كيف أدفع وأستلم؟", a3: "OMT Pay أو Whish أو Visa أو Mastercard. توصيل مؤمَّن أو استلام من صيدا.",
      q4: "هل أستطيع البيع لمرعي؟", a4: "نعم، لبعض المنتجات، بسعر السوق في يومه.",
      ctTitle: "زورونا", ctWhere: "العنوان", ctAddress: "الهلالية، صيدا، لبنان", ctPhone: "الهاتف وواتساب", ctMail: "البريد الإلكتروني", ctMap: "خرائط Google",
      ftDemo: "نسخة تجريبية، وليست الموقع الرسمي بعد. الشعار أُعيد رسمه.",
      shQty: "الكمية", shGet: "الاستلام", getPick: "استلام من صيدا", getShip: "توصيل مؤمَّن", shPay: "الدفع عبر", shTotal: "قيمة المعدن الآن",
      shSend: "أرسل عبر واتساب", shNote: "مرعي يؤكّد السعر النهائي قبل الدفع.",
      waAsk: "مرحباً مرعي، أودّ معرفة سعر اليوم للذهب والفضة.",
      waOrder: "مرحباً مرعي، أودّ طلب:\n• {q} × {name} ({fine})\nالاستلام: {get}\nالدفع عبر: {pay}\nقيمة المعدن بالسعر المباشر: {v} (الذهب {xau} للأونصة، الفضة {xag} للأونصة، {t})\nالرجاء تأكيد السعر النهائي والتوفّر.",
      waCalc: "مرحباً مرعي، أسأل عن {w} من {metal}. القيمة بالسعر المباشر: {v} ({t}). ما سعركم اليوم؟"
    }
  };
})(window.MT);
