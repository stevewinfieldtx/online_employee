// app/api/analyze/route.ts
import { NextResponse } from 'next/server';
import axios from 'axios';
import * as cheerio from 'cheerio';

export async function POST(req: Request) {
  const { url } = await req.json();
  if (!url) return NextResponse.json({ error: 'URL required' }, { status: 400 });

  try {
    // ---- 1. Normalize & fetch ONLY this URL -----------------------
    const normalizedUrl = url.startsWith('http') ? url : `https://${url}`;
    const { data } = await axios.get(normalizedUrl, { timeout: 10000 });
    const $ = cheerio.load(data);

    const title = $('title').text().trim();
    const metaDesc = $('meta[name="description"]').attr('content')?.trim() || '';
    const bodyText = $('body').text().replace(/\s+/g, ' ').trim().slice(0, 4000);

    if (!title) throw new Error('No <title> found – invalid page');

    const siteContent = `${title} – ${metaDesc}. Body: ${bodyText}`;

    // ---- 2. LLM prompt – USE ONLY THIS CONTENT --------------------
    const prompt = `
      Analyze ONLY the website at URL: ${normalizedUrl}. 
      IGNORE every other search result or similar-named company.
      Use ONLY the following site content:

      ${siteContent}

      Return ONLY valid JSON with these exact keys:
      {
        "companyName": "Exact name from title or first heading",
        "industry": "Sector from content",
        "mainServices": ["Service 1", "Service 2", ...],
        "upsellOpportunities": [{"name":"Opp","estimatedValue":"20-50%"}],
        "objections": ["Objection 1"],
        "overcomingObjections": {"Objection 1": "Response from site"},
        "initialMeetingSetup": "Booking steps from site",
        "industryStats": {"avgMissedCallsPerWeek":"120-150","firstResponseBiasPercent":45,"avgDealSize":2000}
      }
      Company name MUST contain the word(s) from the page title.
    `;

    // ---- 3. Call OpenRouter ---------------------------------------
    const llmRes = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: `${process.env.OPENROUTER_MODEL || 'anthropic/claude-3-haiku'}:online`,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 1500,
        temperature: 0.1,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      }
    );

    let content = llmRes.data.choices?.[0]?.message?.content || '{}';
    console.log('Raw LLM output:', content);

    // ---- 4. Clean JSON ---------------------------------------------
    content = content.trim().replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```$/, '');
    const analysis = JSON.parse(content);

    // ---- 5. Strict validation – fail if wrong company -------------
    const titleLower = title.toLowerCase();
    const nameLower = analysis.companyName?.toLowerCase() || '';

    if (!nameLower.includes(titleLower.split(' ')[0]) && !titleLower.includes(nameLower.split(' ')[0])) {
      return NextResponse.json(
        { error: 'LLM returned wrong company – URL unanalyzable. Try a different URL.' },
        { status: 400 }
      );
    }

    return NextResponse.json(analysis);
  } catch (err: any) {
    console.error('Analyze error:', err.message || err);
    return NextResponse.json(
      { error: `URL failed: ${err.message || 'Unreachable or invalid'}` },
      { status: 400 }
    );
  }
}