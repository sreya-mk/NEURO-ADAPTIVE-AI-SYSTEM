import json
import random
from pathlib import Path

ROLES = {
    "software-engineer": [
        "debugging a production issue",
        "improving application performance",
        "building a project with a team",
    ],
    "product-manager": [
        "prioritizing competing product requests",
        "improving customer experience",
        "making a difficult product trade-off",
    ],
    "data-analyst": [
        "using data to influence a decision",
        "validating a dataset",
        "explaining a trend to a non-technical audience",
    ],
}

QUALITY = {
    1: ("I tried something and it did not work.", 25),
    2: ("I worked on the task and tried to solve the problem.", 42),
    3: ("I reviewed the situation, chose an approach, and completed the task.", 60),
    4: ("I reviewed the situation, collaborated with the team, and delivered a tested solution. The result improved the outcome.", 78),
    5: ("I identified the root cause, compared options, collaborated with stakeholders, and delivered a tested solution. The result reduced errors and improved the customer outcome.", 94),
}


def build_answer(level, topic, variation):
    base, _ = QUALITY[level]
    if variation % 3 == 0:
        base = base.replace("the task", topic).replace("the problem", topic)
    elif variation % 3 == 1:
        base = f"For {topic}, {base[0].lower()}{base[1:]}"
    return base


def main(record_count=800):
    random.seed(42)
    output = Path(__file__).parent.parent / "data" / f"synthetic_training_{record_count}.jsonl"
    records = []
    for index in range(record_count):
        participant = f"synthetic_participant_{index // 4:03d}"
        role = random.choice(list(ROLES))
        topic = random.choice(ROLES[role])
        level = random.randint(1, 5)
        answer = build_answer(level, topic, index)
        records.append({
            "id": f"synthetic_answer_{index + 1:04d}",
            "participant_id": participant,
            "role": role,
            "question_id": topic.replace(" ", "-"),
            "answer": answer,
            "language": "en",
            "response_time_seconds": random.randint(20, 120),
            "overall_score": QUALITY[level][1] + random.randint(-3, 3),
            "label_source": "synthetic_template",
            "dataset_version": "synthetic-v1",
        })

    with output.open("w", encoding="utf-8") as file:
        for record in records:
            file.write(json.dumps(record) + "\n")
    print(f"Wrote {len(records)} synthetic records to {output}")


if __name__ == "__main__":
    main()
