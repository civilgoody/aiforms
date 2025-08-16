import { NextRequest, NextResponse } from "next/server";
import { mapFieldsWithAI } from "@/lib/ai-service";
import { MapFieldsRequest } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const body: MapFieldsRequest = await request.json();

    // Validate request
    if (!body.profile_text || !Array.isArray(body.form_fields)) {
      return NextResponse.json(
        { error: "Invalid request format" },
        { status: 400 }
      );
    }

    const result = await mapFieldsWithAI(body);

    return NextResponse.json(result);
  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Enable CORS for extension
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
