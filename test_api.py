import requests

test_urls = [
    'https://google.com',
    'https://github.com', 
    'http://192.168.1.1/login',
    'https://paypa1-secure.xyz/verify'
]

print('🚀 PhishGuard NEXUS Testing...\n')
for url in test_urls:
    try:
        resp = requests.post('http://127.0.0.1:8000/analyze', json={'url': url}, timeout=15)
        if resp.ok:
            data = resp.json()
            pred = data.get('prediction', 'Unknown')
            conf = data.get('confidence', 0)
            print(f'✅ {url}')
            print(f'   Prediction: {pred} ({conf*100:.1f}%)')
            print(f'   Model: {data.get("model_used", "Unknown")}')
            print(f'   Time: {data.get("processing_time_ms", 0)}ms\n')
        else:
            print(f'❌ {url}: {resp.status_code}\n')
    except Exception as e:
        print(f'❌ {url}: {str(e)}\n')
