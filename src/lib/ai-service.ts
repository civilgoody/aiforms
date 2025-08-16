import { generateObject } from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";
import { MapFieldsRequest, MapFieldsResponse } from "./types";

// Define response schema for type safety
const FieldMappingSchema = z.record(z.string());

const SYSTEM_PROMPT = `You are an AI form filler. Given a profile text and form fields, extract relevant values.
Rules:
- Only use information explicitly in the profile
- Return empty string if no relevant info exists
- Don't invent or hallucinate data
- Match context (job title for job fields, etc.)
- For each form field selector, provide the most appropriate value from the profile`;

export async function mapFieldsWithAI(
  request: MapFieldsRequest
): Promise<MapFieldsResponse> {
  const { profile_text, form_fields } = request;

  const prompt = `
PROFILE TEXT:
${profile_text}

FORM FIELDS TO FILL:
${form_fields
  .map(
    (field) =>
      `Selector: ${field.selector}
  Label: ${field.label || "N/A"}
  Placeholder: ${field.placeholder || "N/A"}
  Type: ${field.type || "text"}
  Context: ${field.nearbyText || "N/A"}`
  )
  .join("\n\n")}

Extract relevant values for each form field selector from the profile text.
Return a mapping of selector to value.`;

  try {
    const { object } = await generateObject({
      model: google("gemini-2.0-flash"), // Fast and cost-effective Gemini model
      system: SYSTEM_PROMPT,
      prompt,
      schema: FieldMappingSchema,
      temperature: 0.1,
    });

    return object as MapFieldsResponse;
  } catch (error) {
    console.error("AI service error:", error);
    return {}; // Return empty mapping on error
  }
}
