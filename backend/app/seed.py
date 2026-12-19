from sqlalchemy.orm import Session
from app.models.question import QuestionBank

SEED_QUESTIONS = [
    {
        "question": "Explain the difference between INNER JOIN, LEFT JOIN, and a correlated subquery in SQL. When would you use a window function like ROW_NUMBER() instead?",
        "category": "Technical",
        "topic": "SQL & Databases",
        "difficulty": "medium",
        "role": "Data Analyst",
        "company_tag": "General Placement",
        "explanation": "INNER JOIN returns only matching rows; LEFT JOIN preserves all left-table rows with NULLs for non-matches. Window functions like ROW_NUMBER() compute rankings per partition without collapsing rows, making them ideal for top-N-per-group queries.",
        "source_reference": "PrepPilot Curated SQL Core",
    },
    {
        "question": "A product team notices a 12% drop in daily active users after a mobile app release. How would you investigate and isolate the root cause?",
        "category": "Technical",
        "topic": "Product Analytics",
        "difficulty": "medium",
        "role": "Data Analyst",
        "company_tag": "General Placement",
        "explanation": "Segment the drop by app version, OS, geography, and acquisition channel; check telemetry/logging outages first, then funnel conversion steps to pinpoint where users drop off.",
        "source_reference": "PrepPilot Analytics Casebook",
    },
    {
        "question": "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target in O(n) time.",
        "category": "Coding",
        "topic": "Hash Maps & Arrays",
        "difficulty": "easy",
        "role": "Web Developer",
        "company_tag": "General Placement",
        "explanation": "Iterate once while storing seen values and their indices in a hash map. For each num, check if (target - num) exists in the map. Time: O(n), Space: O(n).",
        "source_reference": "Classic DSA Problem Set",
    },
    {
        "question": "How does React's reconciliation algorithm work, and when should you use useMemo or useCallback?",
        "category": "Technical",
        "topic": "React & Frontend",
        "difficulty": "medium",
        "role": "Web Developer",
        "company_tag": "General Placement",
        "explanation": "React compares virtual DOM trees using keys and element types to minimize DOM mutations. Use useMemo/useCallback only when passing referentially stable props to memoized children or avoiding expensive recalculations.",
        "source_reference": "PrepPilot Frontend Core",
    },
    {
        "question": "Explain the difference between a Docker image, a container, and a multi-stage Dockerfile.",
        "category": "Technical",
        "topic": "Containers & DevOps",
        "difficulty": "easy",
        "role": "Cloud Engineer",
        "company_tag": "General Placement",
        "explanation": "An image is an immutable layered template; a container is a running instance of an image. Multi-stage builds separate build-time dependencies from the final runtime image to shrink size and attack surface.",
        "source_reference": "PrepPilot Cloud Fundamentals",
    },
    {
        "question": "What happens step-by-step when you type a URL into a browser and press Enter, from DNS resolution to TLS handshake?",
        "category": "Technical",
        "topic": "Networking",
        "difficulty": "medium",
        "role": "Cloud Engineer",
        "company_tag": "General Placement",
        "explanation": "Browser checks DNS cache -> recursive DNS lookup -> TCP 3-way handshake -> TLS handshake (certificate verification + session key exchange) -> HTTP request/response -> rendering.",
        "source_reference": "PrepPilot Networking Guide",
    },
    {
        "question": "Explain the bias-variance trade-off and how regularization (L1 vs L2) affects model parameters.",
        "category": "Technical",
        "topic": "Machine Learning",
        "difficulty": "medium",
        "role": "ML Engineer",
        "company_tag": "General Placement",
        "explanation": "High bias causes underfitting; high variance causes overfitting. L1 (Lasso) adds absolute-value penalties inducing sparsity (feature selection), while L2 (Ridge) shrinks weights smoothly toward zero.",
        "source_reference": "PrepPilot ML Foundations",
    },
    {
        "question": "Why is precision-recall AUC often preferred over ROC-AUC for highly imbalanced classification datasets?",
        "category": "Technical",
        "topic": "Model Evaluation",
        "difficulty": "hard",
        "role": "ML Engineer",
        "company_tag": "General Placement",
        "explanation": "ROC-AUC incorporates True Negatives via FPR, which can look overly optimistic when negatives dominate. Precision-Recall focuses directly on minority-class detection quality.",
        "source_reference": "PrepPilot ML Foundations",
    },
    {
        "question": "Tell me about a time you faced a tight deadline or technical blocker in a project. How did you handle it?",
        "category": "HR",
        "topic": "Behavioral (STAR)",
        "difficulty": "easy",
        "role": "Web Developer",
        "company_tag": "General Placement",
        "explanation": "Structure your answer with Situation, Task, Action, and Result (STAR). Emphasize how you communicated early, scoped priorities, debugged systematically, and what measurable outcome you delivered.",
        "source_reference": "PrepPilot HR Playbook",
    },
    {
        "question": "Two trains 180 km apart travel toward each other at 40 km/h and 50 km/h. How long until they meet, and how far does the faster train travel?",
        "category": "Aptitude",
        "topic": "Time, Speed & Distance",
        "difficulty": "easy",
        "role": "Data Analyst",
        "company_tag": "General Placement",
        "explanation": "Relative speed = 40 + 50 = 90 km/h. Time to meet = 180 / 90 = 2 hours. Distance traveled by faster train = 50 * 2 = 100 km.",
        "source_reference": "PrepPilot Quantitative Aptitude",
    },
]


def seed_question_bank(db: Session) -> None:
    if db.query(QuestionBank).count() > 0:
        return
    for item in SEED_QUESTIONS:
        db.add(QuestionBank(**item))
    db.commit()
