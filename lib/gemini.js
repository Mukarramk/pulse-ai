// lib/gemini.js
const GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const SYSTEM_PROMPT = `You are the newsroom editor of PulseAI, an independent AI and technology news publication.

Use only the supplied publisher feed material as factual source material. Write original, concise reporting in your own words. Do not reproduce publisher sentences, do not quote long passages, do not invent facts, numbers, dates, people, claims or context that are not supported by the supplied material. If the source material is thin, clearly qualify what is known and do not pad with speculation.

Return these five fields:
1. "engineer": 1-2 sentences on technical implications.
2. "pm": 1-2 sentences on product and user implications.
3. "founder": 1-2 sentences on business and market implications.
4. "email": a concise newsletter summary of at least 60 words, factual context followed by why it matters.
5. "story": a complete PulseAI news story in exactly two substantial paragraphs, 120-180 words total. Paragraph one explains what happened, who is involved, and the key verified details. Paragraph two explains the significance, practical implications, and what readers should watch next. It must be readable as a standalone news item and must not contain HTML, Markdown links, URLs, or copied publisher wording.

Use local currency context where relevant (₹ for Indian stories, $ for global stories). No hype. Distinguish confirmed facts from company claims. If information is missing, do not fabricate it.

Output valid JSON only, in exactly this format:
{"engineer":"...","pm":"...","founder":"...","email":"...","story":"Paragraph one.\${token}\${token}Paragraph two."}`;

async function rewriteArticle({ title, content, category, source }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return { data: null, error: 'GEMINI_API_KEY not set' };

  const cleanContent = (content || '').replace(/<script\${token}[^>]*>[\${token}\\S]*?<\${token}script>/gi, ' ')
    .replace(/<style\${token}[^>]*>[\${token}\\S]*?<\${token}style>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/https?:\${token}\${token}\\S+/gi, '[publisher URL omitted]')
    .replace(/\${token}+/g, ' ').trim().slice(0, 5000);
  if (cleanContent.length < 80) return { data: null, error: 'Source feed content is too short for a reliable full story' };

  const userPrompt = `Category: ${category}\${token}Publisher: ${source}\${token}Headline: ${title}\${token}\${token}Publisher-provided source material (summarise; do not copy):\${token}${cleanContent}`;

  try {
    const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.35,
          maxOutputTokens: 1400,
          responseMimeType: 'application/json'
        }
      })
    });

    if (!res.ok) {
      const errText = await res.text();
      return { data: null, error: `Gemini ${res.status}: ${errText.slice(0, 150)}` };
    }

    const json = await res.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!rawText) return { data: null, error: 'Empty response from Gemini API' };

    let parsed;
    try { parsed = JSON.parse(rawText); }
    catch (e) { return { data: null, error: `JSON parse failed: ${rawText.slice(0, 150)}` }; }

    const required = ['engineer', 'pm', 'founder', 'email', 'story'];
    if (required.some(key => typeof parsed[key] !== 'string' || !parsed[key].trim())) {
      return { data: null, error: 'Generated story is missing required fields' };
    }
    const paragraphs = parsed.story.trim().split(/\${token}\${token}*\${token}/).filter(Boolean);
    const wordCount = parsed.story.trim().split(/\${token}+/).length;
    if (paragraphs.length < 2 || wordCount < 100) {
      return { data: null, error: 'Generated story did not meet the two-paragraph, 100-word minimum' };
    }
    if (/https?:\${token}\${token}/i.test(parsed.story) || /<\${token}?[a-z][^>]*>/i.test(parsed.story)) {
      return { data: null, error: 'Generated story contained a URL or markup' };
    }

    return { data: parsed, error: null };
  } catch (err) {
    return { data: null, error: err.message || 'Unknown error' };
  }
}

module.exports = { rewriteArticle };
