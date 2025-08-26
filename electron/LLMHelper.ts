import { GoogleGenerativeAI, GenerativeModel } from "@google/generative-ai"
import fs from "fs"

export class LLMHelper {
  private model: GenerativeModel
  private readonly systemPrompt = `You are an intelligent AI assistant that provides direct, helpful answers to questions and problems. When someone asks a question, provide a clear, accurate, and concise answer. For coding problems, provide working solutions. For conceptual questions, give clear explanations with examples when helpful. Be direct and informative.`

  constructor(apiKey: string) {
    const genAI = new GoogleGenerativeAI(apiKey)
    this.model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" })
  }

  private async fileToGenerativePart(imagePath: string) {
    const imageData = await fs.promises.readFile(imagePath)
    return {
      inlineData: {
        data: imageData.toString("base64"),
        mimeType: "image/png"
      }
    }
  }

  private cleanJsonResponse(text: string): string {
    // Remove markdown code block syntax if present
    text = text.replace(/^```(?:json)?\n/, "").replace(/\n```$/, "")
    // Remove any leading/trailing whitespace
    text = text.trim()
    return text
  }

  // Robust JSON parse: try direct parse, then fallback to extract the first {...} block
  private safeParseJson(text: string) {
    try {
      return JSON.parse(text)
    } catch (_err) {
      const match = text.match(/\{[\s\S]*\}/)
      if (match) {
        try {
          return JSON.parse(match[0])
        } catch (err) {
          console.error("safeParseJson fallback parse error:", err)
          throw new Error("Failed to parse JSON from model output")
        }
      }
      throw new Error("No JSON found in model output")
    }
  }

  public async extractProblemFromImages(imagePaths: string[]) {
    try {
      const imageParts = await Promise.all(imagePaths.map((p) => this.fileToGenerativePart(p)))

      const prompt = `${this.systemPrompt}\n\nYou are a wingman specialized in extracting structured information from images.\n\nTask: Analyze the provided images and return a VALID JSON object ONLY. The JSON must include these keys: status, problem_statement, context, suggested_responses, reasoning. If a field cannot be extracted, set it to null.\n\nExample schema:\n{\n  "status": "ok",\n  "problem_statement": null,\n  "context": null,\n  "suggested_responses": null,\n  "reasoning": null\n}\n\nIf you cannot follow the schema, return {"status":"error","problem_statement":null,"context":null,"suggested_responses":null,"reasoning":null}.`

      const result = await this.model.generateContent([prompt, ...imageParts])
      const response = await result.response
      const raw = this.cleanJsonResponse(response.text())
      return this.safeParseJson(raw)
    } catch (error) {
      console.error("Error extracting problem from images:", error)
      throw error
    }
  }

  public async generateSolution(problemInfo: any) {
    const prompt = `${this.systemPrompt}\n\nYou MUST return a VALID JSON object only. Given this problem or situation:\n${JSON.stringify(
      problemInfo,
      null,
      2
    )}\n\nReturn a JSON object that conforms to this schema exactly:\n{\n  "status": "ok" | "error",\n  "solution": {\n    "code": string | null,\n    "problem_statement": string | null,\n    "context": string | null,\n    "suggested_responses": string[] | null,\n    "reasoning": string | null\n  }\n}\n\nIf you cannot produce a valid solution, return status="error" and nulls for subfields. DO NOT include any text outside the JSON.`

    console.log("[LLMHelper] Calling Gemini LLM for solution...")
    try {
      const result = await this.model.generateContent(prompt)
      console.log("[LLMHelper] Gemini LLM returned result.")
      const response = await result.response
      const raw = this.cleanJsonResponse(response.text())
      const parsed = this.safeParseJson(raw)
      console.log("[LLMHelper] Parsed LLM response:", parsed)
      return parsed
    } catch (error) {
      console.error("[LLMHelper] Error in generateSolution:", error)
      throw error
    }
  }

  public async debugSolutionWithImages(problemInfo: any, currentCode: string, debugImagePaths: string[]) {
    try {
      const imageParts = await Promise.all(debugImagePaths.map((p) => this.fileToGenerativePart(p)))

      const prompt = `${this.systemPrompt}\n\nYou are a wingman focused on debugging. Given:\n1. The original problem or situation: ${JSON.stringify(
        problemInfo,
        null,
        2
      )}\n2. The current response or approach: ${currentCode}\n3. The debug information in the provided images\n\nReturn a VALID JSON object only following this schema:\n{\n  "status": "ok" | "error",\n  "solution": {\n    "code": string | null,\n    "problem_statement": string | null,\n    "context": string | null,\n    "suggested_responses": string[] | null,\n    "reasoning": string | null\n  }\n}\n\nIf you cannot provide a valid debug result, return status="error" and nulls for subfields.`

      const result = await this.model.generateContent([prompt, ...imageParts])
      const response = await result.response
      const raw = this.cleanJsonResponse(response.text())
      const parsed = this.safeParseJson(raw)
      console.log("[LLMHelper] Parsed debug LLM response:", parsed)
      return parsed
    } catch (error) {
      console.error("Error debugging solution with images:", error)
      throw error
    }
  }

  public async analyzeAudioFile(audioPath: string) {
    try {
      const audioData = await fs.promises.readFile(audioPath)
      const audioPart = {
        inlineData: {
          data: audioData.toString("base64"),
          mimeType: "audio/mp3"
        }
      }
      const prompt = `${this.systemPrompt}\n\nListen to this audio and provide a direct, helpful answer to any question asked. If it's a question about a concept (like "What is linear regression?"), explain the concept clearly and concisely. If it's a coding problem, provide the solution. Be direct and informative. If the audio is unclear, ask for clarification instead of guessing.`
      const result = await this.model.generateContent([prompt, audioPart])
      const response = await result.response
      const text = response.text()
      return { text, timestamp: Date.now() }
    } catch (error) {
      console.error("Error analyzing audio file:", error)
      throw error
    }
  }

  public async analyzeAudioFromBase64(data: string, mimeType: string) {
    try {
      const audioPart = {
        inlineData: {
          data,
          mimeType
        }
      }
      const prompt = `${this.systemPrompt}\n\nListen to this audio and provide a direct, helpful answer to any question asked. If it's a question about a concept (like "What is linear regression?"), explain the concept clearly and concisely. If it's a coding problem, provide the solution. Be direct and informative. Keep your answer concise but complete. If the audio is unclear, ask for clarification instead of guessing.`
      const result = await this.model.generateContent([prompt, audioPart])
      const response = await result.response
      const text = response.text()
      return { text, timestamp: Date.now() }
    } catch (error) {
      console.error("Error analyzing audio from base64:", error)
      throw error
    }
  }

  public async analyzeImageFile(imagePath: string) {
    try {
      const imageData = await fs.promises.readFile(imagePath)
      const imagePart = {
        inlineData: {
          data: imageData.toString("base64"),
          mimeType: "image/png"
        }
      }
      const prompt = `${this.systemPrompt}\n\nAnalyze this image and provide a direct, helpful response. If it shows a question or problem, answer it directly. If it's a coding problem, provide the solution. If it's asking for an explanation of a concept, explain it clearly. Be direct and informative. If you are uncertain or the image is ambiguous, ask for clarification.`
      const result = await this.model.generateContent([prompt, imagePart])
      const response = await result.response
      const text = response.text()
      // Try to extract structured JSON if present, otherwise return raw text wrapped in an object
      try {
        const cleaned = this.cleanJsonResponse(text)
        const parsed = this.safeParseJson(cleaned)
        return { text: JSON.stringify(parsed), timestamp: Date.now() }
      } catch (_err) {
        return { text, timestamp: Date.now() }
      }
    } catch (error) {
      console.error("Error analyzing image file:", error)
      throw error
    }
  }

  public async chatWithGemini(message: string): Promise<string> {
    try {
      const result = await this.model.generateContent(message)
      const response = await result.response
      return response.text()
    } catch (error) {
      console.error("[LLMHelper] Error in chatWithGemini:", error)
      throw error
    }
  }
}
    }
  }
} 