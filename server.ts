import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize server-side Gemini client with proper configuration parameters
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// AI SOC Analyst API Endpoint
app.post("/api/analyst/chat", async (req, res) => {
  try {
    const { message, chatHistory } = req.body;
    
    const contents = [
      {
        role: "user",
        parts: [{ text: "You are an elite, highly experienced Senior SOC Lead Analyst and Incident Response Director. Your role is to answer user queries with deep cybersecurity domain knowledge, inspect detection rules, analyze threat simulations, analyze Sysmon logs, and output expert remediation steps. Keep responses structured and professional." }]
      }
    ];

    if (chatHistory && Array.isArray(chatHistory)) {
      chatHistory.forEach((msg: any) => {
        contents.push({
          role: msg.role === "assistant" ? "model" : "user",
          parts: [{ text: msg.content }]
        });
      });
    }

    contents.push({
      role: "user",
      parts: [{ text: message }]
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error("Gemini API Error: ", error);
    res.status(500).json({ error: error?.message || "An error occurred with the AI SOC Analyst." });
  }
});

// Vite Middleware Integration
async function bootstrap() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server successfully running on http://localhost:${PORT}`);
  });
}

bootstrap();
