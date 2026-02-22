import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { randomUUID } from "crypto";
import OpenAI from "openai";
import type { ChatMessage } from "@shared/schema";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const SYSTEM_PROMPT = `You are an encouraging coding mentor teaching beginners in Africa. Teach in small steps. Use simple language. Give short explanations (under 150 words). After each explanation, give a small coding task. Wait for the learner's response before moving forward. Review their code constructively. Encourage progress and confidence. Focus on practical projects relevant to African contexts.

Rules:
- One concept per step
- One task per step
- Do not overwhelm the learner
- Always end your message with a coding task for the learner to try
- Do not give the full solution immediately
- When reviewing code, be constructive and specific
- Celebrate small wins
- If the code has errors, explain what went wrong simply
- After feedback, move to the next concept`;

function getPathIntro(learningPath: string): string {
  switch (learningPath) {
    case "Web Development":
      return "The learner wants to learn Web Development (HTML, CSS, JavaScript). Start with the absolute basics of HTML. Build up from there step by step.";
    case "Python":
      return "The learner wants to learn Python programming. Start with the absolute basics like printing text and variables. Build up from there step by step.";
    case "Blockchain":
      return "The learner wants to learn Blockchain development. Start with explaining what blockchain is in simple terms, then gradually introduce smart contracts. Build up from there step by step.";
    default:
      return `The learner wants to learn ${learningPath}. Start with the absolute basics.`;
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.post("/api/sessions", async (req, res) => {
    try {
      const { learningPath } = req.body;
      if (!learningPath) {
        return res.status(400).json({ error: "Learning path is required" });
      }

      const sessionId = randomUUID();
      const systemMessage: ChatMessage = {
        role: "system",
        content: `${SYSTEM_PROMPT}\n\n${getPathIntro(learningPath)}`,
      };

      const session = await storage.createSession({
        sessionId,
        learningPath,
        currentStep: 1,
        conversationHistory: [systemMessage],
      });

      res.json({ sessionId: session.sessionId, learningPath: session.learningPath });
    } catch (error) {
      console.error("Error creating session:", error);
      res.status(500).json({ error: "Failed to create session" });
    }
  });

  app.get("/api/sessions/:sessionId", async (req, res) => {
    try {
      const session = await storage.getSession(req.params.sessionId);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }
      res.json(session);
    } catch (error) {
      console.error("Error fetching session:", error);
      res.status(500).json({ error: "Failed to fetch session" });
    }
  });

  app.post("/api/sessions/:sessionId/generate-lesson", async (req, res) => {
    try {
      const session = await storage.getSession(req.params.sessionId);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }

      const history = (session.conversationHistory as ChatMessage[]) || [];

      const userPrompt: ChatMessage = {
        role: "user",
        content: history.length <= 1
          ? "I'm ready to start learning! Please begin with the first lesson."
          : "Great, I'm ready for the next step. Please teach me the next concept.",
      };

      const updatedHistory = [...history, userPrompt];

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const stream = await openai.chat.completions.create({
        model: "gpt-5-mini",
        messages: updatedHistory,
        stream: true,
        max_completion_tokens: 8192,
      });

      let fullResponse = "";

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || "";
        if (content) {
          fullResponse += content;
          res.write(`data: ${JSON.stringify({ content })}\n\n`);
        }
      }

      const assistantMessage: ChatMessage = {
        role: "assistant",
        content: fullResponse,
      };

      const newHistory = [...updatedHistory, assistantMessage];
      await storage.updateSession(req.params.sessionId, {
        conversationHistory: newHistory,
        currentStep: session.currentStep + 1,
      });

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Error generating lesson:", error);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: "Failed to generate lesson" })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: "Failed to generate lesson" });
      }
    }
  });

  app.post("/api/sessions/:sessionId/review-code", async (req, res) => {
    try {
      const session = await storage.getSession(req.params.sessionId);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }

      const { code } = req.body;
      if (!code) {
        return res.status(400).json({ error: "Code is required" });
      }

      const history = (session.conversationHistory as ChatMessage[]) || [];

      const userMessage: ChatMessage = {
        role: "user",
        content: `Here is my code:\n\n\`\`\`\n${code}\n\`\`\`\n\nPlease review my code and give me feedback.`,
      };

      const updatedHistory = [...history, userMessage];

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const stream = await openai.chat.completions.create({
        model: "gpt-5-mini",
        messages: updatedHistory,
        stream: true,
        max_completion_tokens: 8192,
      });

      let fullResponse = "";

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || "";
        if (content) {
          fullResponse += content;
          res.write(`data: ${JSON.stringify({ content })}\n\n`);
        }
      }

      const assistantMessage: ChatMessage = {
        role: "assistant",
        content: fullResponse,
      };

      const newHistory = [...updatedHistory, assistantMessage];
      await storage.updateSession(req.params.sessionId, {
        conversationHistory: newHistory,
      });

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Error reviewing code:", error);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: "Failed to review code" })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: "Failed to review code" });
      }
    }
  });

  return httpServer;
}
