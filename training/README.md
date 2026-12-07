# Training Plan

This project currently uses a deterministic rule-based interview score in `js/main.js`. The live app can optionally request generated follow-ups from Groq when `GROQ_API_KEY` is configured; without a key, the browser continues with role-based practice prompts. The offline baseline model is not connected to live inference.

## What the current data can and cannot do

The files in `data/` are application data, not a training dataset:

- `profiles.json` contains only a few anonymous profile-completion events.
- `interviews.json` contains short conversation logs without answer-quality labels.
- `learning.json` contains course metadata, not learner outcomes.

Do not train a model from these files yet. The sample is too small, has no ground-truth target, and includes low-information answers such as `hello`, `good`, and `nothing`. A model trained on it would memorize noise and produce unreliable recommendations.

## Dataset to collect

Create one JSONL record per answered interview question. Obtain informed, documented consent before collection. Store only a random pseudonymous participant ID in this dataset; keep any identity-to-ID mapping separately with restricted access. Never put names, emails, recordings, diagnoses, or other direct identifiers in the training file. Do not copy production conversation logs into this dataset.

```json
{"id":"answer_uuid","participant_id":"random_pseudonym","role":"software-engineer","question_id":"debugging-production","answer":"consented answer transcript","language":"en","response_time_seconds":58,"consent":true,"skills":{"clarity":4,"structure":3,"specificity":4,"technical_accuracy":4},"overall_score":78,"label_source":"two_human_reviewers","reviewer_count":2,"dataset_version":"human-v1"}
```

Required fields:

- unique `id`, pseudonymous `participant_id`, `role`, `question_id`, and consented `answer`
- `consent: true`, `response_time_seconds`, and `language`
- rubric labels: `clarity`, `structure`, `specificity`, `technical_accuracy`
- `overall_score` from a documented rubric
- `label_source: "two_human_reviewers"` and `reviewer_count: 2`

Treat `skills` as the agreed or adjudicated average of two independent reviewers' 1-5 ratings. Define how reviewers resolve disagreements before collection, and record the rubric version. Do not use disability, diagnosis, or accessibility settings as a proxy for ability. Accessibility preferences should personalize presentation, not lower or raise a predicted score.

## Labeling rubric

Use a 1-5 scale for each dimension:

- Clarity: understandable and direct
- Structure: situation, action, and result are easy to follow
- Specificity: concrete evidence rather than general claims
- Technical accuracy: correct details for the selected role

Have at least two reviewers label each answer. Resolve disagreements with a third reviewer and track agreement. Split train/validation/test by participant, not by individual answer, to prevent leakage.

## Recommended first model

Start with an interpretable baseline for answer scoring:

1. TF-IDF word and character features from `answer`
2. Numeric features such as answer length and response time
3. A regularized regression model for `overall_score`
4. Separate classification models only if you have enough examples per score band

Report MAE, RMSE, and calibration. Keep the current rule-based score as a fallback until the model beats it on a held-out participant-level test set.

## Current synthetic demonstration

The bundled experiment uses `data/synthetic_training_2000.jsonl`, generated from answer templates with `training/generate_synthetic_dataset.py`. Its participant-grouped 80/20 split uses 1,600 records for training and 400 for testing. Regenerate it with `python -c "from training.generate_synthetic_dataset import main; main(2000)"`, then run `python training/train_baseline.py`.

These are synthetic examples, not reviewed human answers. The test metrics only measure performance on this generated template distribution and do not establish real-world accuracy. The saved model remains an offline prototype and is not used by the live website.

## Collecting and evaluating real answers

1. Recruit participants and explain the purpose, retention period, who can review answers, and how to withdraw or request deletion. Collect answers only after explicit consent.
2. Transcribe answers without retaining audio. Replace identity with a randomly generated pseudonym and keep any mapping outside this repository.
3. Have two trained reviewers independently score each answer with the same role-aware rubric. Resolve disagreements using a documented adjudication rule before creating the final JSONL record.
4. Save records locally as `data/consented_interview_answers.jsonl`. The repository ignores this file and the human-data model output to help prevent accidental commits. Restrict access and use approved secure storage for actual participant data.
5. Aim for at least 800 reviewed answers across many participants before drawing performance conclusions. The training command currently requires at least 300 answers and 10 distinct participants as an early prototype threshold.
6. Train and evaluate with participants kept separate between train and test:

   ```powershell
   python training/train_baseline.py --dataset data/consented_interview_answers.jsonl --human-reviewed
   ```

   This saves to `training/real_world_baseline_model.joblib`, separate from the synthetic model. Review MAE/RMSE and subgroup errors before any further use. A held-out result is not proof of validity, fairness, or hiring suitability; keep the model offline and do not use it to make decisions about people.

## Training workflow

1. Collect consented answers and rubric labels in a versioned JSONL file.
2. Validate schema, remove direct identifiers, deduplicate, and inspect class/role balance.
3. Split by participant into train, validation, and test sets.
4. Train the baseline and compare it to the current rule-based score.
5. Review errors by role, language, and accessibility need; do not deploy if one group has materially worse error.
6. Save the model, dataset version, metrics, and rubric version together.
7. Add a backend inference endpoint only after offline evaluation and human review.

A practical starting target is at least 800 reviewed answers from multiple participants. More is needed for multiple roles, languages, or separate score bands. Until then, use the deterministic feedback already in the app and label new answers for future training.

## Privacy and safety

- Get informed consent and provide deletion/export controls.
- Avoid collecting names, emails, camera frames, audio, or diagnoses unless strictly necessary.
- Encrypt stored responses and restrict reviewer access.
- Do not present a score as a hiring decision or clinical assessment.
- Keep a human-review path for feedback and recommendations.
