import sys, warnings
warnings.filterwarnings('ignore')
sys.path.insert(0, '.')

print("=" * 50)
print("FINAL DIAGNOSIS TEST")
print("=" * 50)

from feature_extractor import extract_features
from inference import _load_artifact, _build_input_dataframe, _predict_with_lr
import numpy as np

artifact     = _load_artifact()
feature_cols = artifact["feature_cols"]
lr_model     = artifact["lr_model"]

print("Feature cols:", feature_cols)
print("Categorical cols in model:")
preprocessor = lr_model.named_steps['preprocessor']
for name, trans, cols in preprocessor.transformers_:
    if name == 'cat':
        print(f"  {list(cols)}")

urls = [
    "https://www.google.com",
    "https://www.chatgpt.com",
    "https://www.github.com",
    "http://192.168.1.1/login",
    "http://paypa1-secure.xyz/verify",
]

print()
for url in urls:
    f = extract_features(url)
    X = _build_input_dataframe(f, feature_cols)
    proba = lr_model.predict_proba(X)[0]
    label = int(np.argmax(proba))
    result = "Phishing" if label == 0 else "Legitimate"
    print(f"{url[:45]:<45} -> {result} (P={proba[0]:.3f}, L={proba[1]:.3f})")