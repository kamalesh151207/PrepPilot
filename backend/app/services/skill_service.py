from typing import Dict, List, Tuple
from sqlalchemy.orm import Session

from app.models.skill import SkillGap, UserSkill
from app.models.user import User

# Role -> list of (skill_name, required_level, importance, recommended_action)
ROLE_SKILL_BENCHMARKS: Dict[str, List[Tuple[str, int, str, str]]] = {
    "Data Analyst": [
        ("SQL", 85, "critical", "Practice complex JOINs, CTEs, and window functions daily."),
        ("Python", 75, "high", "Focus on pandas, NumPy, and data cleaning workflows."),
        ("Data Visualization", 75, "high", "Build interactive dashboards in Tableau or Power BI."),
        ("Statistics & Probability", 80, "critical", "Review hypothesis testing, distributions, and A/B testing."),
        ("Excel & Spreadsheets", 70, "medium", "Master pivot tables, XLOOKUP, and cohort analysis."),
        ("Communication", 75, "high", "Practice translating metrics into business recommendations."),
    ],
    "Cloud Engineer": [
        ("Linux & Networking", 80, "critical", "Review TCP/IP, DNS, SSH, and shell scripting."),
        ("AWS / GCP / Azure", 85, "critical", "Deploy a multi-tier app using IAM, VPC, and compute services."),
        ("Docker & Containers", 80, "high", "Containerize a full-stack app with multi-stage Dockerfiles."),
        ("CI/CD & DevOps", 75, "high", "Automate test and deploy pipelines with GitHub Actions."),
        ("Infrastructure as Code", 70, "medium", "Write Terraform modules for reproducible cloud infra."),
        ("Python / Bash Scripting", 75, "high", "Automate log parsing and health-check scripts."),
    ],
    "ML Engineer": [
        ("Python", 85, "critical", "Master vectorized NumPy, clean OOP, and async API serving."),
        ("Machine Learning", 85, "critical", "Implement bias-variance trade-offs, trees, and ensembles."),
        ("Deep Learning", 75, "high", "Build and debug neural networks in PyTorch."),
        ("Data Structures & Algorithms", 75, "high", "Solve medium LeetCode problems for coding rounds."),
        ("SQL & Data Pipelines", 70, "medium", "Practice feature extraction and ETL queries."),
        ("MLOps & Deployment", 70, "medium", "Serve a trained model behind FastAPI and Docker."),
    ],
    "Web Developer": [
        ("JavaScript / TypeScript", 85, "critical", "Deepen async/await, closures, and strict TypeScript types."),
        ("React & Next.js", 85, "critical", "Build SSR/App Router features with clean state management."),
        ("Backend & REST APIs", 80, "high", "Design authenticated REST APIs with proper validation."),
        ("Databases & SQL", 75, "high", "Model relational schemas, indexes, and joins."),
        ("Data Structures & Algorithms", 75, "high", "Practice arrays, trees, graphs, and DP for interviews."),
        ("System Design & Git", 70, "medium", "Learn caching, rate limiting, and clean PR workflows."),
    ],
}


def compute_and_save_skill_gaps(db: Session, user: User, role: str) -> List[SkillGap]:
    """Compute role-specific skill gaps from user's skills and persist them."""
    benchmarks = ROLE_SKILL_BENCHMARKS.get(role, ROLE_SKILL_BENCHMARKS["Web Developer"])
    user_skills = db.query(UserSkill).filter(UserSkill.user_id == user.id).all()
    skill_map: Dict[str, UserSkill] = {s.skill.lower(): s for s in user_skills}

    # Replace gaps for this user & role cleanly
    db.query(SkillGap).filter(SkillGap.user_id == user.id, SkillGap.role == role).delete()

    created: List[SkillGap] = []
    for skill_name, required_level, importance, action in benchmarks:
        # Match exact or partial skill name
        matched = skill_map.get(skill_name.lower())
        if not matched:
            for k, v in skill_map.items():
                if k in skill_name.lower() or skill_name.lower() in k:
                    matched = v
                    break

        if matched:
            is_verified = matched.assessed_level is not None
            current_level = (
                matched.assessed_level
                if matched.assessed_level is not None
                else matched.self_assessed_level
            )
        else:
            is_verified = False
            current_level = 20

        gap_row = SkillGap(
            user_id=user.id,
            role=role,
            skill=skill_name,
            current_level=current_level,
            required_level=required_level,
            importance=importance,
            is_verified=is_verified,
            recommended_action=action,
        )
        db.add(gap_row)
        created.append(gap_row)

    db.commit()
    return created
