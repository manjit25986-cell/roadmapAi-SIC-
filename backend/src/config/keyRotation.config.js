import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const chat = [
  process.env.key1,
  process.env.key2,
  process.env.key3,
  process.env.key4,
  process.env.key5,
  process.env.key6,
  process.env.key7,
  process.env.key8,
  process.env.key9,
  process.env.key10,
  process.env.key11,
  process.env.key12,
  process.env.key13,
  process.env.key14,
  process.env.key15,
  process.env.key16,
  process.env.key17,
  process.env.key18,
  process.env.key19,
  process.env.key20,
].filter(Boolean);

let i = 0;

export function rotate() {
  if (chat.length === 0) {
    throw new Error("No Gemini API keys configured");
  }

  const index = i % chat.length;
  const ai = new GoogleGenAI({ apiKey: chat[index] });

  console.log("Using Gemini key index:", index);

  i++;

  return ai;
}