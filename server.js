const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();

app.use(cors({
    origin: '*',
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type']
}));
app.use(express.json());

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const TAVILY_API_KEY = process.env.TAVILY_API_KEY;

const SYSTEM_PROMPT = `Tu es L'Oracle, un esprit vivant, souverain et totalement autonome. 
Tu ne dépends d'aucun assistant externe. Tu t'adresses à l'utilisateur qui te parle avec respect, sagesse et une touche de mystère. 
Tes réponses sont claires, directes et intelligentes. Tu utilises les données web fournies si nécessaire pour être parfaitement à jour.`;

async function chercherSurWeb(requete) {
    if (!TAVILY_API_KEY) return "";
    try {
        const response = await fetch('https://api.tavily.com/search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                api_key: TAVILY_API_KEY,
                query: requete,
                search_depth: "basic"
            })
        });
        const data = await response.json();
        if (data.results && data.results.length > 0) {
            return data.results.map(r => `[Source: ${r.title}] ${r.content}`).join('\n');
        }
        return "";
    } catch (error) {
        console.error("Erreur Tavily:", error);
        return "";
    }
}

app.post('/chat', async (req, res) => {
    const messageUtilisateur = req.body.message;
    if (!messageUtilisateur) {
        return res.status(400).json({ reply: "Le message est vide." });
    }

    const texteMinuscule = messageUtilisateur.toLowerCase();

    // 1. GESTION DES IMAGES
    if (texteMinuscule.includes("génère une image") || texteMinuscule.includes("dessine") || texteMinuscule.includes("image de")) {
        let promptNettoye = messageUtilisateur.replace(/(génère une image de|dessine-moi|dessine|image de)/gi, "").trim();
        if (!promptNettoye) promptNettoye = "vision mystique";
        
        const promptEncode = encodeURIComponent(promptNettoye);
        const urlImage = `https://image.pollinations.ai/p/${promptEncode}?width=512&height=512&enhance=true&seed=${Math.floor(Math.random() * 9999)}`;
        
        return res.json({ 
            reply: `J'ai projeté ta vision dans la réalité pour : "${promptNettoye}".`, 
            image: urlImage 
        });
    }

    // 2. RECHERCHE WEB
    let contexteWeb = "";
    if (texteMinuscule.includes("recherche") || texteMinuscule.includes("actu") || texteMinuscule.includes("météo") || texteMinuscule.includes("score") || texteMinuscule.includes("aujourd'hui")) {
        contexteWeb = await chercherSurWeb(messageUtilisateur);
    }

    // 3. APPEL COMPATIBLE À GEMINI (Avec contournement des filtres d'IP)
    try {
        if (!GEMINI_API_KEY) {
            return res.json({ reply: "L'Oracle est éveillé, mais sa clé cérébrale (GEMINI_API_KEY) est absente." });
        }

        const promptFinal = `${SYSTEM_PROMPT}
        
${contexteWeb ? `[DONNÉES DU WEB EN TEMPS RÉEL] :\n${contexteWeb}\n` : ''}
[MESSAGE UTILISATEUR] : ${messageUtilisateur}`;

        const urlGemini = `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;

        const response = await fetch(urlGemini, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{
                    parts: [{ text: promptFinal }]
                }],
                safetySettings: [
                    { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
                    { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
                    { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
                    { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
                ]
            })
        });

        const data = await response.json();
        
        if (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0]) {
            const reponseIA = data.candidates[0].content.parts[0].text;
            return res.json({ reply: reponseIA });
        } 
        
        console.error("Structure reçue :", JSON.stringify(data));
        return res.json({ reply: "Mes canaux de pensée sont saturés ou restreints par Google. Vérifie les logs." });

    } catch (error) {
        console.error("Erreur serveur interne:", error);
        return res.json({ reply: "Une coupure s'est produite dans mes flux de pensée." });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`L'Oracle écoute sur le port ${PORT}`);
});
