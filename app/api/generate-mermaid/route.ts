// app/api/generate-mermaid/route.ts
import { NextResponse } from 'next/server';

// ---------------------------------------------------------------------
// 1. Types – explicit so TS never complains
// ---------------------------------------------------------------------
interface Upsell {
  name: string;
  estimatedValue: string;
}

interface Analysis {
  companyName?: string;
  mainServices?: string[];
  overcomingObjections?: Record<string, string>;
  upsellOpportunities?: Upsell[];
}

// ---------------------------------------------------------------------
// 2. Helper: escape Mermaid labels
// ---------------------------------------------------------------------
const esc = (s: string) =>
  s.replace(/"/g, '&quot;').replace(/\n/g, '<br/>');

// ---------------------------------------------------------------------
// 3. POST handler
// ---------------------------------------------------------------------
export async function POST(req: Request) {
  try {
    const { analysis }: { analysis: Analysis } = await req.json();
    if (!analysis) {
      return NextResponse.json({ error: 'Missing analysis' }, { status: 400 });
    }

    const lines: string[] = ['flowchart TD'];
    const node = (id: string) => id.replace(/[^a-zA-Z0-9]/g, '_');

    // ---- Greet / Qualify ------------------------------------------------
    const greetId = node('Greet');
    lines.push(
      `  ${greetId}["Greet & Qualify<br/>${esc(analysis.mainServices?.join(', ') || '')}"]:::positive`
    );

    // ---- Objections -----------------------------------------------------
    const objIds: string[] = [];
    if (analysis.overcomingObjections) {
      Object.entries(analysis.overcomingObjections).forEach(([obj, _resp], i) => {
        const id = node(`Obj${i}`);
        objIds.push(id);
        lines.push(`  ${id}["${esc(obj)}"]:::negative`);
      });
    }

    // ---- Upsells --------------------------------------------------------
    const upsellIds: string[] = [];
    if (analysis.upsellOpportunities) {
      analysis.upsellOpportunities.forEach((u: Upsell, i: number) => {
        const id = node(`Upsell${i}`);
        upsellIds.push(id);
        lines.push(
          `  ${id}["${esc(u.name)}<br/>${esc(u.estimatedValue)}"]:::positive`
        );
      });
    }

    // ---- Close -----------------------------------------------------------
    const closeId = node('Close');
    lines.push(`  ${closeId}(("Book Meeting")):::highlight`);

    // ---- Edges -----------------------------------------------------------
    if (objIds.length) {
      objIds.forEach(id => lines.push(`  ${greetId} --> ${id}`));
      objIds.forEach((id, i) => {
        const next = upsellIds[i] ?? upsellIds[0] ?? closeId;
        lines.push(`  ${id} -->|Overcome| ${next}`);
      });
    } else {
      lines.push(`  ${greetId} --> ${upsellIds[0] ?? closeId}`);
    }
    upsellIds.forEach(id => lines.push(`  ${id} --> ${closeId}`));

    // ---- Styling ---------------------------------------------------------
    lines.push(`  classDef positive fill:#10b981,stroke:#059669,color:#fff`);
    lines.push(`  classDef negative fill:#ef4444,stroke:#dc2626,color:#fff`);
    lines.push(`  classDef highlight fill:#8b5cf6,stroke:#7c3aed,color:#fff`);

    return NextResponse.json({
      code: lines.join('\n'),
      theme: 'forest',
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Mermaid failed' }, { status: 500 });
  }
}