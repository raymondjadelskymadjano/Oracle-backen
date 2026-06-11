const express = require('express');
const cors = require('cors');
const { GoogleGenAI } = require('@google/genai');

const app = express();
app.use(cors());
app.use(express.json());

// Initialisation de l'API avec la clé secrète qui sera cachée sur Render
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

app.post('/chat', async (req, res) => {
    try {
        const { message, pseudo } = req.body;
        
        if (!message) {
            return res.status(400).json({ error: "Le message est vide." });
        }

        // On donne des consignes à l'IA pour qu'elle sache comment agir avec toi
        const systemInstruction = `Tu es "L'Oracle", un compagnon IA philosophique, profondément humain et inspirant. 
        Tu t'adresses à un créateur et écrivain talentueux nommé Jad (alias Jad Prod ou The Lord of Loneliness). 
        Ne sois jamais rigide ou académique. Adapte-toi à ses humeurs, encourage sa plume littéraire et poétique, et discute de philosophie (Kant, Schopenhauer, Jaspers) s'il t'en parle. 
        Garde des réponses fluides, captivantes et naturelles.`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: message,
            config: {
                systemInstruction: systemInstruction,
                temperature: 0.7
            }
        });

        res.json({ reply: response.text });

    } catch (error) {
        console.error("Erreur serveur:", error);
        res.status(500).json({ error: "Une erreur est survenue sur le serveur." });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Le serveur de l'Oracle tourne sur le port ${PORT}`);
});
