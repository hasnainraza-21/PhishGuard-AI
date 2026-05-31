"""
train_model.py
Run this ONCE in Google Colab (or locally with the dataset) to train and save the model.
Copy the saved model files to the backend/ folder.

Usage:
    python train_model.py --dataset PhiUSIIL_Phishing_URL_Dataset.csv
"""

import argparse
import joblib
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report

SEED = 42
EXCLUDE_COLS = ["URL", "label", "FILENAME", "Domain", "Title"]


def train(dataset_path: str, model_out: str = "phishguard_model.joblib"):
    df = pd.read_csv(dataset_path)
    print(f"Dataset shape: {df.shape}")
    print(f"Label distribution:\n{df['label'].value_counts()}")

    feature_cols = [c for c in df.columns if c not in EXCLUDE_COLS]
    print(f"\nFeature count: {len(feature_cols)}")
    print(f"Features: {feature_cols}")

    X = df[feature_cols]
    y = df["label"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=SEED, stratify=y
    )

    numeric_features = X_train.select_dtypes(include=np.number).columns.tolist()
    categorical_features = X_train.select_dtypes(include="object").columns.tolist()

    preprocessor = ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), numeric_features),
            ("cat", OneHotEncoder(handle_unknown="ignore"), categorical_features),
        ]
    )

    model_pipeline = Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            ("classifier", LogisticRegression(max_iter=1000, random_state=SEED)),
        ]
    )

    model_pipeline.fit(X_train, y_train)
    preds = model_pipeline.predict(X_test)
    print("\n=== Test Set Performance ===")
    print(classification_report(y_test, preds))

    # Save model + metadata
    artifact = {
        "model": model_pipeline,
        "feature_cols": feature_cols,
        "numeric_features": numeric_features,
        "categorical_features": categorical_features,
    }
    joblib.dump(artifact, model_out)
    print(f"\n✅ Model saved to: {model_out}")
    return artifact


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--dataset", default="PhiUSIIL_Phishing_URL_Dataset.csv")
    parser.add_argument("--output", default="phishguard_model.joblib")
    args = parser.parse_args()
    train(args.dataset, args.output)
