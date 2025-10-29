# test_openrouter.py
import os
import json
import requests
from dotenv import load_dotenv

# === 1. Load .env.local (same as Next.js) ===
load_dotenv('.env.local')  # Change path if needed

API_KEY = os.getenv('OPENROUTER_API_KEY')
MODEL = os.getenv('OPENROUTER_MODEL', 'anthropic/claude-3-haiku')  # fallback
URL = "https://whitefelt.com"  # Test URL

if not API_KEY:
    print("ERROR: OPENROUTER_API_KEY not found in .env.local")
    exit(1)

print(f"Testing OpenRouter with model: {MODEL}")
print(f"Target URL: {URL}")
print("-" * 50)

# === 2. Build prompt (same as your app) ===
prompt = f"""
Analyze the company at {URL}. Return ONLY valid JSON with these exact keys:
- companyName (string)
- industry (string)
- mainServices (array of strings)
- upsellOpportunities (array of {{name, estimatedValue}})
- overcomingObjections (object: objection → response)
- initialMeetingSetup (string)
- industryStats: {{avgMissedCallsPerWeek, firstResponseBiasPercent, avgDealSize}}

Be factual. No extra text. No markdown.
"""

# === 3. Call OpenRouter ===
headers = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json",
}

payload = {
    "model": f"{MODEL}:online" if ':online' not in MODEL else MODEL,
    "messages": [{"role": "user", "content": prompt}],
    "max_tokens": 1500,
    "temperature": 0.1,
}

try:
    response = requests.post(
        "https://openrouter.ai/api/v1/chat/completions",
        headers=headers,
        json=payload,
        timeout=30
    )

    print(f"Status: {response.status_code}")

    if response.status_code != 200:
        print("FULL ERROR RESPONSE:")
        print(json.dumps(response.json(), indent=2))
        exit(1)

    data = response.json()
    raw_content = data['choices'][0]['message']['content']
    print("\nRAW LLM OUTPUT:")
    print(raw_content)

    # === 4. Clean & parse JSON ===
    cleaned = raw_content.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.split("```", 2)[1]
        if cleaned.lower().startswith("json"):
            cleaned = cleaned[4:]

    try:
        analysis = json.loads(cleaned)
        print("\nPARSED JSON (SUCCESS):")
        print(json.dumps(analysis, indent=2))
    except json.JSONDecodeError as e:
        print("\nJSON PARSING FAILED:")
        print(e)
        print("\nTip: Ask LLM to return clean JSON only.")

except Exception as e:
    print(f"\nREQUEST FAILED: {e}")