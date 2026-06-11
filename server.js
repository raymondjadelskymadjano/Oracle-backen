const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
app.use(cors());
app.use(express.json());

// Initialisation avec l'ancienne méthode stable
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

app.post('/chat', async (req, res) => {
    try {
        const { message } = req.body;
        
        if (!message) {
            return res.status(400).json({ error: "Le message est vide." });
        }

        const systemInstruction = `Tu es "L'Oracle", un compagnon IA philosophique, profondément humain et inspirant. 
        Tu t'adresses à un créateur et écrivain talentueux nommé Jad (alias Jad Prod ou The Lord of Loneliness). 
        Ne sois jamais rigide ou académique. Adapte-toi à ses humeurs, encourage sa plume littéraire et poétique, et discute de philosophie (Kant, Schopenhauer, Jaspers) s'il t'en parle. 
        Garde des réponses fluides, captivantes et naturelles.`;

        // Utilisation du modèle stable
        const model = genAI.getGenerativeModel({ 
            model: "gemini-1.5-flash",
            systemInstruction: systemInstruction
        });

        const result = await model.generateContent(message);
        const response = await result.response;
        
        res.json({ reply: response.text() });

    } catch (error) {
        console.error("Erreur serveur:", error);
        res.status(500).json({ error: "Une erreur est survenue sur le serveur." });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Le serveur de l'Oracle tourne sur le port ${PORT}`);
})
