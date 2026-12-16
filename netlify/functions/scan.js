exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Server is missing GEMINI_API_KEY.' })
    };
  }

  try {
    const { imageParts } = JSON.parse(event.body);

    const prompt = `You are a precise handwritten notes digitizer.
Transcribe the attached handwritten note image(s) faithfully, keeping the exact structure, headings, bullet points, and wording (including any spelling mistakes the writer made).

For diagrams:
- If the diagram is a flowchart, activity diagram, swimlane diagram, sequence diagram, or tree: output clean, valid Mermaid.js syntax inside a "mermaid" field (use "flowchart TD", wrap labels in double quotes like A["Validate LKP inputs"], use subgraphs for columns/swimlanes, and verify every arrow and yes/no branch matches the drawing).
- Only use "svg" for freehand drawings (like biology sketches or geometry) that Mermaid cannot represent.

Also identify every spelling mistake or typo found in the original handwriting.

Return ONLY valid JSON in this exact schema (no markdown code fences):
{
  "title": "Document Title",
  "blocks": [
    { "type": "paragraph", "content": "exact transcribed text..." },
    { "type": "bullets", "items": ["bullet 1", "bullet 2"] },
    { "type": "diagram", "caption": "Diagram label", "mermaid": "flowchart TD\\n  A[\\"Start\\"] --> B[\\"End\\"]" }
  ],
  "typos": [
    { "id": 1, "original": "refferred", "suggestion": "referred", "reason": "Spelling mistake" }
  ]
}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }, ...imageParts] }]
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return {
        statusCode: response.status,
        body: JSON.stringify({ error: data.error?.message || 'Gemini API request failed' })
      };
    }

    let rawText = data.candidates[0].content.parts[0].text.trim();
    rawText = rawText.replace(/^```json\s*/i, '').replace(/```$/, '').trim();

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: rawText
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message })
    };
  }
};