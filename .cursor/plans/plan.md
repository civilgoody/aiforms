# AI Autofill MVP Plan

**Next.js Backend + React + Vite + Tailwind Chrome Extension**

## 🎯 Core User Story

> "I paste my resume/portfolio text into the extension once. On any website, I click 'Fill Form' and the extension sends the form data and my profile to an AI service via my Next.js backend, which returns filled-in data."

## 🏗️ Tech Stack

- **Backend**: Next.js 15 + TypeScript + Vercel AI SDK
- **Extension**: React + Vite + TypeScript + Tailwind
- **AI**: Vercel AI SDK (supports OpenAI, Anthropic, Google, etc.)
- **Storage**: Chrome Storage API
- **Styling**: Tailwind CSS (both backend and extension)

## 📂 Project Structure

```
aiforms/
├── src/                     # Next.js backend
│   ├── app/
│   │   └── api/
│   │       └── map-fields/
│   │           └── route.ts
│   └── lib/
│       ├── ai-service.ts
│       └── types.ts
└── extension/               # Chrome extension
    ├── src/
    │   ├── popup/
    │   │   ├── popup.tsx
    │   │   └── popup.html
    │   ├── content/
    │   │   └── content.ts
    │   ├── lib/
    │   │   ├── types.ts
    │   │   ├── storage.ts
    │   │   └── form-scanner.ts
    │   └── styles/
    │       └── globals.css
    ├── manifest.json
    ├── vite.config.ts
    ├── tailwind.config.js
    └── package.json
```

## 🚀 Implementation Phases

### Phase 1: Next.js Backend Setup ✅

_Current status: Base Next.js project created_

#### 1.1 Add AI Service Types

```typescript
// src/lib/types.ts
export interface FormField {
  selector: string;
  label?: string;
  placeholder?: string;
  type?: string;
  name?: string;
  id?: string;
  nearbyText?: string;
}

export interface MapFieldsRequest {
  profile_text: string;
  form_fields: FormField[];
}

export interface MapFieldsResponse {
  [selector: string]: string;
}
```

#### 1.2 Create AI Service

```typescript
// src/lib/ai-service.ts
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
```

#### 1.2.1 Install Dependencies

```bash
# In the main project (backend)
npm install ai @ai-sdk/google zod

# Add to .env.local
GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key_here
```

#### 1.3 Create API Route

```typescript
// src/app/api/map-fields/route.ts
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
```

### Phase 2: Chrome Extension Setup

#### 2.1 Extension Package Setup

```json
// extension/package.json
{
  "name": "ai-autofill-extension",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@types/chrome": "^0.0.246",
    "@vitejs/plugin-react": "^4.0.0",
    "autoprefixer": "^10.4.14",
    "postcss": "^8.4.24",
    "tailwindcss": "^3.3.0",
    "typescript": "^5.0.0",
    "vite": "^4.4.0"
  }
}
```

#### 2.2 Vite Configuration

```typescript
// extension/vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "dist",
    rollupOptions: {
      input: {
        popup: resolve(__dirname, "src/popup/popup.html"),
        content: resolve(__dirname, "src/content/content.ts"),
      },
      output: {
        entryFileNames: "[name].js",
        chunkFileNames: "[name].js",
        assetFileNames: "[name].[ext]",
      },
    },
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },
});
```

#### 2.3 Tailwind Configuration

```javascript
// extension/tailwind.config.js
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,html}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "hsl(221.2 83.2% 53.3%)",
          foreground: "hsl(210 40% 98%)",
        },
        background: "hsl(0 0% 100%)",
        foreground: "hsl(222.2 84% 4.9%)",
      },
    },
  },
  plugins: [],
};
```

#### 2.4 Manifest V3

```json
// extension/manifest.json
{
  "manifest_version": 3,
  "name": "AI Autofill",
  "version": "1.0.0",
  "description": "AI-powered form filling extension",
  "permissions": ["storage", "activeTab"],
  "host_permissions": ["https://*/*", "http://*/*"],
  "action": {
    "default_popup": "popup.html",
    "default_title": "AI Autofill"
  },
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["content.js"]
    }
  ],
  "web_accessible_resources": [
    {
      "resources": ["popup.html"],
      "matches": ["<all_urls>"]
    }
  ]
}
```

### Phase 3: Extension Components

#### 3.1 Storage Utilities

```typescript
// extension/src/lib/storage.ts
export interface StoredProfile {
  profileText: string;
  lastUpdated: number;
}

export const storage = {
  async saveProfile(profileText: string): Promise<void> {
    const profile: StoredProfile = {
      profileText,
      lastUpdated: Date.now(),
    };
    await chrome.storage.local.set({ profile });
  },

  async getProfile(): Promise<string | null> {
    const result = await chrome.storage.local.get("profile");
    return result.profile?.profileText || null;
  },

  async clearProfile(): Promise<void> {
    await chrome.storage.local.remove("profile");
  },
};
```

#### 3.2 Form Scanner

```typescript
// extension/src/lib/form-scanner.ts
import { FormField } from "./types";

export function scanFormFields(): FormField[] {
  const fields: FormField[] = [];
  const inputs = document.querySelectorAll("input, textarea, select");

  inputs.forEach((element, index) => {
    const field = extractFieldInfo(element as HTMLElement, index);
    if (field) fields.push(field);
  });

  return fields;
}

function extractFieldInfo(
  element: HTMLElement,
  index: number
): FormField | null {
  const input = element as HTMLInputElement;

  // Skip hidden, submit, and button inputs
  if (
    input.type === "hidden" ||
    input.type === "submit" ||
    input.type === "button"
  ) {
    return null;
  }

  const selector = generateSelector(element, index);
  const label = findLabel(element);
  const nearbyText = findNearbyText(element);

  return {
    selector,
    label,
    placeholder: input.placeholder || undefined,
    type: input.type || "text",
    name: input.name || undefined,
    id: input.id || undefined,
    nearbyText,
  };
}

function generateSelector(element: HTMLElement, index: number): string {
  if (element.id) return `#${element.id}`;
  if (element.getAttribute("name"))
    return `[name="${element.getAttribute("name")}"]`;
  return `input:nth-of-type(${index + 1})`;
}

function findLabel(element: HTMLElement): string | undefined {
  // Check for associated label
  const input = element as HTMLInputElement;
  if (input.id) {
    const label = document.querySelector(`label[for="${input.id}"]`);
    if (label) return label.textContent?.trim();
  }

  // Check for parent label
  const parentLabel = element.closest("label");
  if (parentLabel) return parentLabel.textContent?.trim();

  return undefined;
}

function findNearbyText(element: HTMLElement): string | undefined {
  const parent = element.parentElement;
  if (!parent) return undefined;

  // Get text from previous sibling
  const prevSibling = element.previousElementSibling;
  if (prevSibling) {
    const text = prevSibling.textContent?.trim();
    if (text && text.length < 100) return text;
  }

  // Get text from parent
  const parentText = parent.textContent?.trim();
  if (parentText && parentText.length < 200) return parentText;

  return undefined;
}
```

#### 3.3 Popup Component

```tsx
// extension/src/popup/popup.tsx
import React, { useState, useEffect } from "react";
import { storage } from "@/lib/storage";
import { scanFormFields } from "@/lib/form-scanner";

export default function Popup() {
  const [profileText, setProfileText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    const saved = await storage.getProfile();
    if (saved) setProfileText(saved);
  };

  const saveProfile = async () => {
    if (!profileText.trim()) {
      setMessage("Please enter your profile text");
      return;
    }

    await storage.saveProfile(profileText);
    setMessage("Profile saved successfully!");
    setTimeout(() => setMessage(""), 2000);
  };

  const fillForm = async () => {
    if (!profileText.trim()) {
      setMessage("Please save your profile first");
      return;
    }

    setIsLoading(true);
    setMessage("Scanning form...");

    try {
      // Get active tab and inject content script
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });

      if (!tab.id) {
        setMessage("No active tab found");
        return;
      }

      // Inject content script and scan form
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: scanFormFields,
      });

      const formFields = results[0]?.result || [];

      if (formFields.length === 0) {
        setMessage("No form fields found on this page");
        return;
      }

      setMessage(`Found ${formFields.length} fields. Filling...`);

      // Call backend API
      const response = await fetch("http://localhost:3000/api/map-fields", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile_text: profileText,
          form_fields: formFields,
        }),
      });

      const mappings = await response.json();

      // Fill form fields
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: fillFormFields,
        args: [mappings],
      });

      setMessage("Form filled successfully!");
    } catch (error) {
      console.error("Fill form error:", error);
      setMessage("Failed to fill form. Check console.");
    } finally {
      setIsLoading(false);
      setTimeout(() => setMessage(""), 3000);
    }
  };

  return (
    <div className="w-96 p-4 bg-background">
      <h1 className="text-xl font-bold mb-4 text-foreground">AI Autofill</h1>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2 text-foreground">
            Your Profile/Resume
          </label>
          <textarea
            value={profileText}
            onChange={(e) => setProfileText(e.target.value)}
            placeholder="Paste your resume, portfolio, or profile text here..."
            className="w-full h-32 p-2 border border-gray-300 rounded-md resize-none text-sm"
          />
        </div>

        <div className="flex gap-2">
          <button
            onClick={saveProfile}
            className="flex-1 bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90 transition-colors"
          >
            Save Profile
          </button>

          <button
            onClick={fillForm}
            disabled={isLoading}
            className="flex-1 bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 disabled:opacity-50 transition-colors"
          >
            {isLoading ? "Filling..." : "Fill Form"}
          </button>
        </div>

        {message && (
          <div className="text-sm p-2 bg-blue-50 border border-blue-200 rounded-md text-blue-800">
            {message}
          </div>
        )}
      </div>
    </div>
  );
}

// Function to be injected into page
function fillFormFields(mappings: Record<string, string>) {
  Object.entries(mappings).forEach(([selector, value]) => {
    const element = document.querySelector(selector) as HTMLInputElement;
    if (element && value) {
      element.value = value;

      // Trigger events for React forms
      element.dispatchEvent(new Event("input", { bubbles: true }));
      element.dispatchEvent(new Event("change", { bubbles: true }));

      // Visual feedback
      element.style.backgroundColor = "#dcfce7";
      setTimeout(() => {
        element.style.backgroundColor = "";
      }, 2000);
    }
  });
}
```

#### 3.4 Popup HTML

```html
<!-- extension/src/popup/popup.html -->
<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>AI Autofill</title>
    <link rel="stylesheet" href="../styles/globals.css" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="popup.tsx"></script>
  </body>
</html>
```

#### 3.5 Content Script

```typescript
// extension/src/content/content.ts
// Content script runs on all pages
console.log("AI Autofill content script loaded");

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "scanForm") {
    const fields = scanFormFields();
    sendResponse(fields);
  }

  if (message.action === "fillForm") {
    fillFormFields(message.mappings);
    sendResponse({ success: true });
  }
});
```

## 🧪 Testing Strategy

### Backend Testing

```bash
# Test API endpoint
curl -X POST http://localhost:3000/api/map-fields \
  -H "Content-Type: application/json" \
  -d '{
    "profile_text": "John Doe, Senior React Developer with 5 years experience",
    "form_fields": [
      {"selector": "#name", "label": "Full Name"},
      {"selector": "#title", "label": "Job Title"}
    ]
  }'
```

### Extension Testing

1. Load unpacked extension in Chrome
2. Test on different websites (LinkedIn, job boards, contact forms)
3. Verify form field scanning accuracy
4. Confirm autofill functionality and visual feedback

## 🚀 Deployment

### Backend

```bash
# Deploy to Vercel
vercel --prod
```

### Extension

1. Build: `npm run build` in extension folder
2. Load unpacked `dist` folder in Chrome for testing
3. Package and submit to Chrome Web Store for production

## 📈 Future Enhancements

- Multiple profile support
- Field mapping preferences
- Offline fallback mode
- Support for complex form elements (dropdowns, checkboxes)
- Form templates for common sites
