/* The live price relay. The page asks this instead of the price source directly: one address, a short
   shared cache so a busy day does not turn into thousands of calls, and no cross-site rules to depend on. */
const SOURCE = "https://api.gold-api.com/price/";

async function metal(symbol) {
  const r = await fetch(SOURCE + symbol, { signal: AbortSignal.timeout(6000), headers: { accept: "application/json" } });
  if (!r.ok) throw new Error(symbol + " " + r.status);
  const j = await r.json();
  if (!(j.price > 0)) throw new Error(symbol + " has no price");
  return { price: j.price, at: j.updatedAt || null };
}

module.exports = async (req, res) => {
  try {
    const [xau, xag] = await Promise.all([metal("XAU"), metal("XAG")]);
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=12, stale-while-revalidate=30");
    res.status(200).json({ xau, xag, source: "gold-api.com", served: new Date().toISOString() });
  } catch (e) {
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ error: "The price source did not answer." });
  }
};
