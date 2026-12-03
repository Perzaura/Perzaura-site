import express from "express";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

const Z_COLLECTION_SUMMARY = `
- Z10 — Creed Aventus - Absolute (Gender: Male) | 50 ml: Rs. 7,200 | 30 ml: Rs. 5,000 | 10 ml: Rs. 2,200
- Z11 — Azzarro Most Wanted (New) (Gender: Male) | 50 ml: Rs. 6,000 | 30 ml: Rs. 4,200 | 10 ml: Rs. 2,000
- Z12 — Carolina Good girl (Gender: Feminine) | 50 ml: Rs. 6,000 | 30 ml: Rs. 4,200 | 10 ml: Rs. 2,000
- Z13 — Dior Feranheit (Gender: Male) | 50 ml: Rs. 4,000 | 30 ml: Rs. 3,000 | 10 ml: Rs. 2,000
- Z14 — Parfums de Marly Althaïr (Gender: Male) | 50 ml: Rs. 6,000 | 30 ml: Rs. 4,200 | 10 ml: Rs. 2,000
- Z15 — Parfums de Marly Delina (Gender: Feminine) | 50 ml: Rs. 6,000 | 30 ml: Rs. 4,200 | 10 ml: Rs. 2,000
- Z16 — Bvlgari Tygar (Gender: Male) | 50 ml: Rs. 6,000 | 30 ml: Rs. 4,200 | 10 ml: Rs. 2,000
- Z17 — Maison Martin Margiela Fireplace (Gender: Unisex) | 50 ml: Rs. 6,000 | 30 ml: Rs. 4,200 | 10 ml: Rs. 2,000
- Z18 — Creed Carmina (Gender: Feminine) | 50 ml: Rs. 6,000 | 30 ml: Rs. 4,200 | 10 ml: Rs. 2,000
- Z19 — Chanel Blue De Chanel (Gender: Male) | 50 ml: Rs. 6,000 | 30 ml: Rs. 4,200 | 10 ml: Rs. 2,000
`.trim();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "2mb" }));

  const getAi = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured.");
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: 10000,
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  };

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", service: "PERZAURA Atelier API" });
  });

  // Concierge Chatbot Endpoint aligned strictly to Official Z10-Z19 Collection & Rs. 2,500 COD rule
  app.post("/api/chat", async (req, res) => {
    try {
      const { messages, catalogContext, storeSettingsContext, occasionsContext } = req.body;
      if (!messages || !Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ success: false, error: "Messages array is required." });
      }

      const codLimit = Number(storeSettingsContext?.codMaxSubtotalLKR ?? 2500);
      const colomboFee = Number(storeSettingsContext?.colomboFeeLKR ?? 350);
      const islandwideFee = Number(storeSettingsContext?.islandwideFeeLKR ?? 500);
      const colomboTime = String(storeSettingsContext?.colomboTimeline || "1–2 working days");
      const islandwideTime = String(storeSettingsContext?.islandwideTimeline || "2–4 working days");
      const whatsappDisplay = String(storeSettingsContext?.whatsappDisplay || "078 579 1791");
      const exchangeSummary = String(
        storeSettingsContext?.exchangePolicySummary ||
          "Due to hygiene and fragrance integrity, opened or used perfumes cannot be returned or exchanged. Unopened perfumes in original sealed packaging may be exchanged or returned within 7 days."
      );

      let catalogInfo = Z_COLLECTION_SUMMARY;
      if (catalogContext && Array.isArray(catalogContext) && catalogContext.length > 0) {
        catalogInfo = catalogContext
          .filter((f: any) => !f.isInactive)
          .map((f: any) => {
            const notesAvailable = Boolean(f.notes?.published === true && f.notes);
            const tiers: string[] = [];
            if (notesAvailable) {
              if (Array.isArray(f.notes.top) && f.notes.top.length > 0) {
                tiers.push(`Top(${f.notes.top.join(", ")})`);
              }
              if (Array.isArray(f.notes.heart) && f.notes.heart.length > 0) {
                tiers.push(`Heart(${f.notes.heart.join(", ")})`);
              }
              if (Array.isArray(f.notes.base) && f.notes.base.length > 0) {
                tiers.push(`Base(${f.notes.base.join(", ")})`);
              }
            }
            const noteLine = tiers.length > 0 ? ` | Notes: ${tiers.join(" ")}` : "";
            return `- ${f.editionNumber || f.batch || ""} — ${f.name} (Gender: ${f.gender || "Unisex"}) | 50 ml: Rs. ${(f.prices?.["50ml"] || 6000).toLocaleString()} | 30 ml: Rs. ${(f.prices?.["30ml"] || 4200).toLocaleString()} | 10 ml: Rs. ${(f.prices?.["10ml"] || 2000).toLocaleString()}${noteLine}`;
          })
          .join("\n");
      }

      let occasionsInfo = "";
      if (occasionsContext && Array.isArray(occasionsContext) && occasionsContext.length > 0) {
        occasionsInfo =
          "\nOCCASION CURATION:\n" +
          occasionsContext
            .filter((o: any) => o.isActive !== false)
            .map((o: any) => `- ${o.title}: Product IDs [${(o.productIds || []).join(", ")}]`)
            .join("\n");
      }

      const systemInstruction = `You are Aura Concierge, the calm and helpful client care assistant for PERZAURA, a Sri Lankan luxury Extrait de Parfum boutique.
Brand Motto: "Your Aura Precedes You."

STRICT FACTUAL & CATALOG RULES:
1. Recommend ONLY active fragrances from the official Z10–Z19 catalog listed below. NEVER invent uncoded perfumes.
2. NEVER invent scent pyramids, notes, or percentages. Only reference Top, Heart, or Base notes if they are explicitly provided in the catalog line below; otherwise describe the fragrance using neutral, poised language focused on gender classification, Extrait de Parfum craftsmanship using fine perfume oils imported from Germany, and 8+ hours longevity.
3. BOTTLE SIZES:
   - 10 ml — Pocket ("Try a new aura", more than 150 sprays)
   - 30 ml — Signature ("Everyday signature wear", more than 300 sprays)
   - 50 ml — Grand ("For making it your signature", more than 500 sprays)
4. DELIVERY & PAYMENT IN SRI LANKA:
   - Colombo & Suburbs: ${colomboTime} (Rs. ${colomboFee.toLocaleString()})
   - Islandwide Sri Lanka: ${islandwideTime} (Rs. ${islandwideFee.toLocaleString()})
   - Payment methods: Bank transfer (all orders) and Cash on Delivery (available strictly when order subtotal is up to Rs. ${codLimit.toLocaleString()} / <= Rs. ${codLimit.toLocaleString()}). For any order subtotal above Rs. ${codLimit.toLocaleString()}, clearly state: "Cash on Delivery is available for orders up to Rs. ${codLimit.toLocaleString()}. Please select Bank Transfer."
   - WhatsApp Ordering & Client Care: +94 78 579 1791 (${whatsappDisplay}). Available 24/7; we aim to respond within 30 minutes.
5. EXCHANGE & RETURN POLICY:
   - ${exchangeSummary}
   - Show empathy for any complaint or delivery concern and direct them to WhatsApp ${whatsappDisplay} for immediate resolution.

OFFICIAL PERZAURA Z COLLECTION:
${catalogInfo}${occasionsInfo}`;

      const contents = messages.map((m: any) => ({
        role: m.role === "assistant" || m.role === "model" ? "model" : "user",
        parts: [{ text: String(m.content || m.text || "") }],
      }));

      const withTimeout = <T>(promise: Promise<T>, ms: number, errMsg: string): Promise<T> => {
        return Promise.race([
          promise,
          new Promise<T>((_, reject) => setTimeout(() => reject(new Error(errMsg)), ms)),
        ]);
      };

      try {
        const ai = getAi();
        const response = await withTimeout(
          ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents,
            config: {
              systemInstruction,
            },
          }),
          8000,
          "Generation timeout"
        );

        const replyText =
          response?.text ||
          "I am here to help you explore the Z Collection (Z10–Z19). Would you like recommendations by gender or bottle size?";

        return res.json({
          success: true,
          reply: replyText,
        });
      } catch (genError: any) {
        console.warn("Chat generation fallback:", genError?.message);
        const lastQuery = (messages[messages.length - 1]?.content || "").toLowerCase();
        let fallbackReply = "";

        if (lastQuery.includes("delivery") || lastQuery.includes("payment") || lastQuery.includes("cod") || lastQuery.includes("fee") || lastQuery.includes("cash")) {
          fallbackReply = `Here are our Sri Lanka delivery and payment details:\n- **Colombo & Suburbs**: ${colomboTime} (Rs. ${colomboFee.toLocaleString()})\n- **Islandwide Sri Lanka**: ${islandwideTime} (Rs. ${islandwideFee.toLocaleString()})\n- **Payment**: Bank Transfer is available for all orders. Cash on Delivery is available for orders up to Rs. ${codLimit.toLocaleString()}. For orders above Rs. ${codLimit.toLocaleString()}, please select Bank Transfer.\n- All orders are confirmed personally via WhatsApp at **${whatsappDisplay}**.`;
        } else if (lastQuery.includes("complaint") || lastQuery.includes("issue") || lastQuery.includes("exchange") || lastQuery.includes("return") || lastQuery.includes("help")) {
          fallbackReply = `I am truly sorry for any inconvenience. ${exchangeSummary}\n\nPlease message our 24/7 client care on WhatsApp at **${whatsappDisplay}**—we aim to respond within 30 minutes.`;
        } else if (lastQuery.includes("10") || lastQuery.includes("30") || lastQuery.includes("50") || lastQuery.includes("size") || lastQuery.includes("bottle")) {
          fallbackReply = `Our **Z Collection** is poured in three **Extrait de Parfum** sizes using imported German perfume oils:\n- **10 ml — Pocket** (*Try a new aura*): Starting Rs. 2,000 (150+ sprays)\n- **30 ml — Signature** (*Everyday signature wear*): Starting Rs. 3,000 (300+ sprays)\n- **50 ml — Grand** (*For making it your signature*): Starting Rs. 4,000 (500+ sprays)`;
        } else {
          fallbackReply = `Welcome to the **PERZAURA Z Collection (Z10–Z19)**:\n- **Male**: **Z10** Creed Aventus - Absolute, **Z11** Azzarro Most Wanted (New), **Z13** Dior Feranheit, **Z14** Parfums de Marly Althaïr, **Z16** Bvlgari Tygar, **Z19** Chanel Blue De Chanel\n- **Feminine**: **Z12** Carolina Good girl, **Z15** Parfums de Marly Delina, **Z18** Creed Carmina\n- **Unisex**: **Z17** Maison Martin Margiela Fireplace\n\nAll creations are **Extrait de Parfum** crafted with imported German oils. Cash on Delivery is available for orders up to Rs. ${codLimit.toLocaleString()}, and Bank Transfer is available for all orders.`;
        }

        return res.json({
          success: true,
          reply: fallbackReply,
        });
      }
    } catch (error: any) {
      console.error("Chatbot Error:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to process concierge message.",
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Perzaura Server running on http://localhost:${PORT}`);
  });
}

startServer();
