import argparse
import json
import math
import sys
from pathlib import Path

import joblib
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import GroupShuffleSplit
from sklearn.pipeline import FeatureUnion

ROOT = Path(__file__).parent.parent
SYNTHETIC_DATASET = ROOT / "data" / "synthetic_training_2000.jsonl"
SYNTHETIC_MODEL_PATH = ROOT / "training" / "baseline_model.joblib"
RUBRIC_FIELDS = ("clarity", "structure", "specificity", "technical_accuracy")


def load_records(dataset, human_reviewed):
    with dataset.open(encoding="utf-8") as file:
        records = [json.loads(line) for line in file if line.strip()]
    if len(records) < 300:
        raise ValueError(f"Expected at least 300 records, found {len(records)}")
    if human_reviewed:
        validate_human_records(records)
    elif dataset.resolve() != SYNTHETIC_DATASET.resolve():
        raise ValueError("Non-synthetic datasets require --human-reviewed.")
    return records


def validate_human_records(records):
    seen_ids = set()
    participant_ids = set()
    for line_number, record in enumerate(records, start=1):
        prefix = f"Record {line_number}"
        if not isinstance(record, dict):
            raise ValueError(f"{prefix} must be a JSON object")
        for field in ("id", "participant_id", "role", "question_id", "answer", "language"):
            if not isinstance(record.get(field), str) or not record[field].strip():
                raise ValueError(f"{prefix} requires a non-empty {field}")
        if record["id"] in seen_ids:
            raise ValueError(f"{prefix} has duplicate id {record['id']!r}")
        seen_ids.add(record["id"])
        participant_ids.add(record["participant_id"])
        if record.get("consent") is not True:
            raise ValueError(f"{prefix} must have explicit consent=true")
        if record.get("label_source") != "two_human_reviewers" or record.get("reviewer_count") != 2:
            raise ValueError(f"{prefix} must be independently reviewed by two people")
        response_time = record.get("response_time_seconds")
        if (
            not isinstance(response_time, (int, float))
            or isinstance(response_time, bool)
            or not math.isfinite(response_time)
            or response_time < 0
        ):
            raise ValueError(f"{prefix} response_time_seconds must be a non-negative number")
        skills = record.get("skills")
        if not isinstance(skills, dict) or any(
            type(skills.get(field)) is not int or not 1 <= skills[field] <= 5
            for field in RUBRIC_FIELDS
        ):
            raise ValueError(f"{prefix} requires 1-5 scores for {', '.join(RUBRIC_FIELDS)}")
        score = record.get("overall_score")
        if not isinstance(score, (int, float)) or isinstance(score, bool) or not math.isfinite(score) or not 0 <= score <= 100:
            raise ValueError(f"{prefix} overall_score must be a number from 0 to 100")
    if len(participant_ids) < 10:
        raise ValueError("Human dataset must contain answers from at least 10 distinct pseudonymous participants")


def main():
    parser = argparse.ArgumentParser(description="Train an offline interview-answer scoring prototype.")
    parser.add_argument("--dataset", type=Path, help="JSONL file to train from.")
    parser.add_argument("--model-output", type=Path, help="Where to save the model artifact.")
    parser.add_argument("--human-reviewed", action="store_true", help="Require consented, two-reviewer human labels.")
    args = parser.parse_args()

    dataset = (args.dataset or SYNTHETIC_DATASET).resolve()
    if args.human_reviewed and not args.dataset:
        raise ValueError("--human-reviewed requires an explicit --dataset path.")
    if not args.human_reviewed and dataset != SYNTHETIC_DATASET.resolve():
        raise ValueError("Use --human-reviewed for real data; only the bundled synthetic dataset may be trained otherwise.")
    model_path = args.model_output or (
        ROOT / "training" / "real_world_baseline_model.joblib"
        if args.human_reviewed else SYNTHETIC_MODEL_PATH
    )

    records = load_records(dataset, args.human_reviewed)
    answers = np.array([record["answer"] for record in records])
    scores = np.array([record["overall_score"] for record in records], dtype=float)
    groups = np.array([record["participant_id"] for record in records])

    splitter = GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=42)
    train_indices, test_indices = next(splitter.split(answers, scores, groups))

    features = FeatureUnion([
        ("word_tfidf", TfidfVectorizer(ngram_range=(1, 2), min_df=1, max_features=3000)),
        ("char_tfidf", TfidfVectorizer(analyzer="char", ngram_range=(3, 5), min_df=1, max_features=3000)),
    ])
    train_features = features.fit_transform(answers[train_indices])
    test_features = features.transform(answers[test_indices])

    model = Ridge(alpha=2.0)
    model.fit(train_features, scores[train_indices])
    predictions = np.clip(model.predict(test_features), 0, 100)

    metrics = {
        "records": len(records),
        "train_records": len(train_indices),
        "test_records": len(test_indices),
        "mae": round(float(mean_absolute_error(scores[test_indices], predictions)), 3),
        "rmse": round(float(np.sqrt(mean_squared_error(scores[test_indices], predictions))), 3),
        "r2": round(float(r2_score(scores[test_indices], predictions)), 3),
        "dataset_version": "human-reviewed-v1" if args.human_reviewed else "synthetic-v1",
        "data_source": "consented_human_answers" if args.human_reviewed else "synthetic_templates",
        "prototype_only": True,
    }

    model_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump({"features": features, "model": model, "metrics": metrics}, model_path)
    print(json.dumps(metrics, indent=2))
    print(f"Saved prototype model to {model_path}")
    print("WARNING: This model is for offline research only and must not be used for hiring decisions.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, ImportError) as error:
        print(f"Training failed: {error}", file=sys.stderr)
        raise
