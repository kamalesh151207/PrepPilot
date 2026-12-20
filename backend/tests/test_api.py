from unittest.mock import patch
import fitz

from app.schemas.interview import AnswerFeedback
from app.schemas.resume import (
    ResumeFeedback,
    RewrittenBullet,
    SectionScores,
    StructuredResumeAnalysis,
)


def _make_sample_pdf_bytes(text: str) -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((72, 72), text)
    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes


def _mock_claims(uid="student-uid-1", email="student@college.edu", name="Aarav"):
    return {"uid": uid, "email": email, "name": name}


def test_health_check(client):
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


def test_unauthorized_access_blocked(client):
    resp = client.get("/api/v1/dashboard")
    assert resp.status_code == 401


def test_auth_onboarding_and_dashboard_empty_state(client):
    with patch("app.api.deps.verify_firebase_token", return_value=_mock_claims()):
        headers = {"Authorization": "Bearer valid-test-token"}
        me = client.post("/api/v1/auth/verify", headers=headers)
        assert me.status_code == 200
        assert me.json()["onboarding_completed"] is False

        onb = client.post(
            "/api/v1/onboarding",
            headers=headers,
            json={
                "college": "NIT Trichy",
                "degree": "B.Tech CSE",
                "year": "3rd Year",
                "target_role": "Web Developer",
                "skills": [
                    {"skill": "React & Next.js", "category": "Web Development", "self_assessed_level": 60}
                ],
                "weekly_hours": 10,
                "onboarding_completed": True,
            },
        )
        assert onb.status_code == 200
        assert onb.json()["onboarding_completed"] is True

        dash = client.get("/api/v1/dashboard", headers=headers)
        assert dash.status_code == 200
        data = dash.json()
        assert data["has_resume"] is False
        assert data["next_best_action"]["title"] == "Upload your resume to begin"


def test_invalid_pdf_rejected(client):
    with patch("app.api.deps.verify_firebase_token", return_value=_mock_claims()):
        headers = {"Authorization": "Bearer valid-test-token"}
        resp = client.post(
            "/api/v1/resume/upload",
            headers=headers,
            data={"target_role": "Web Developer"},
            files={"file": ("not_a_pdf.pdf", b"plain text not pdf", "application/pdf")},
        )
        assert resp.status_code == 400


def test_resume_upload_analysis_and_reanalyze(client):
    mock_analysis = StructuredResumeAnalysis(
        overall_score=81,
        section_scores=SectionScores(
            summary=78, skills=85, projects=84, education=80, formatting=78
        ),
        feedback=ResumeFeedback(
            strengths=["Clear React and FastAPI project stack"],
            weaknesses=["Summary lacks target role focus"],
            missing_skills=["Docker"],
            improvement_suggestions=["Add measurable outcomes where available"],
            role_alignment="Strong alignment with entry-level Web Developer roles.",
        ),
        rewritten_bullets=[
            RewrittenBullet(
                original="Built a web app with React",
                improved="Built a responsive React web application with modular components",
                explanation="Stronger clarity and technical specificity.",
            )
        ],
    )

    pdf_bytes = _make_sample_pdf_bytes(
        "Aarav Kumar\nB.Tech CSE, NIT Trichy\nSkills: Python, React, TypeScript, SQL\n"
        "Projects: Built a web app with React and FastAPI for campus placement tracking."
    )

    with (
        patch("app.api.deps.verify_firebase_token", return_value=_mock_claims()),
        patch("app.api.v1.resume.analyze_resume_with_ai", return_value=mock_analysis),
    ):
        headers = {"Authorization": "Bearer valid-test-token"}
        resp = client.post(
            "/api/v1/resume/upload",
            headers=headers,
            data={"target_role": "Web Developer"},
            files={"file": ("resume.pdf", pdf_bytes, "application/pdf")},
        )
        assert resp.status_code == 201
        body = resp.json()
        assert body["latest_analysis"]["overall_score"] == 81

        # Re-analyze creates second version
        re_resp = client.post(
            f"/api/v1/resume/{body['id']}/reanalyze",
            headers=headers,
            json={"target_role": "Cloud Engineer"},
        )
        assert re_resp.status_code == 200

        versions = client.get(f"/api/v1/resume/{body['id']}/analyses", headers=headers)
        assert versions.status_code == 200
        assert len(versions.json()) == 2


def test_mock_interview_workflow(client):
    mock_feedback = AnswerFeedback(
        score=8.0,
        good_points=["Explained hash map lookup clearly"],
        missing_concepts=["Mention space complexity O(n)"],
        improvements=["State time and space complexity upfront"],
        sample_strong_answer="Use a hash map for O(n) time and O(n) space.",
    )

    with (
        patch("app.api.deps.verify_firebase_token", return_value=_mock_claims()),
        patch(
            "app.api.v1.interview.generate_interview_question_ai",
            side_effect=[
                "Explain how a hash map works.",
                "What is the difference between TCP and UDP?",
            ],
        ),
        patch(
            "app.api.v1.interview.evaluate_interview_answer_ai",
            return_value=mock_feedback,
        ),
    ):
        headers = {"Authorization": "Bearer valid-test-token"}
        start = client.post(
            "/api/v1/interview/start",
            headers=headers,
            json={
                "role": "Web Developer",
                "category": "Technical",
                "difficulty": "medium",
                "question_count": 2,
            },
        )
        assert start.status_code == 201
        session_id = start.json()["id"]

        ans = client.post(
            f"/api/v1/interview/{session_id}/answer",
            headers=headers,
            json={"question_index": 0, "answer": "A hash map stores key-value pairs using a hash function."},
        )
        assert ans.status_code == 200
        assert len(ans.json()["answers"]) == 2
        assert ans.json()["answers"][0]["score"] == 8.0

        skip = client.post(
            f"/api/v1/interview/{session_id}/skip",
            headers=headers,
            json={"question_index": 1},
        )
        assert skip.status_code == 200
        assert skip.json()["answers"][1]["skipped"] is True

        comp = client.post(f"/api/v1/interview/{session_id}/complete", headers=headers)
        assert comp.status_code == 200
        assert comp.json()["status"] == "completed"
        assert comp.json()["summary_json"]["average_score"] == 8.0


def test_skill_gaps_weekly_plan_questions_and_admin_rbac(client):
    student_headers = {"Authorization": "Bearer student-token"}
    admin_headers = {"Authorization": "Bearer admin-token"}

    with patch("app.api.deps.verify_firebase_token", return_value=_mock_claims()):
        # Skill gaps
        gaps = client.get("/api/v1/skill-gaps?role=Data%20Analyst", headers=student_headers)
        assert gaps.status_code == 200
        assert len(gaps.json()["gaps"]) > 0

        # Weekly plan
        plan = client.get("/api/v1/weekly-plan", headers=student_headers)
        assert plan.status_code == 200
        tasks = plan.json()["tasks"]
        assert len(tasks) > 0

        # Complete first task
        patch_res = client.patch(
            f"/api/v1/weekly-plan/tasks/{tasks[0]['id']}",
            headers=student_headers,
            json={"done": True},
        )
        assert patch_res.status_code == 200
        assert patch_res.json()["done"] is True

        # Question bank
        qs = client.get("/api/v1/questions?category=Technical", headers=student_headers)
        assert qs.status_code == 200
        assert len(qs.json()) > 0
        q_id = qs.json()[0]["id"]

        att = client.post(
            f"/api/v1/questions/{q_id}/attempt",
            headers=student_headers,
            json={"bookmarked": True, "completed": True},
        )
        assert att.status_code == 200
        assert att.json()["bookmarked"] is True

        # Student forbidden from admin
        forbidden = client.get("/api/v1/admin/overview", headers=student_headers)
        assert forbidden.status_code == 403

    # Admin allowed
    with patch(
        "app.api.deps.verify_firebase_token",
        return_value=_mock_claims("admin-uid", "admin@preppilot.dev", "TPO Admin"),
    ):
        admin_res = client.get("/api/v1/admin/overview", headers=admin_headers)
        assert admin_res.status_code == 200
        assert admin_res.json()["total_students"] == 1

    # Student account deletion (also removes uploaded resume files)
    with patch("app.api.deps.verify_firebase_token", return_value=_mock_claims()):
        del_res = client.delete("/api/v1/settings/account", headers=student_headers)
        assert del_res.status_code == 204

        # Deleted user's old token must be rejected on protected routes and /auth/verify
        dash_after_del = client.get("/api/v1/dashboard", headers=student_headers)
        assert dash_after_del.status_code == 401
        verify_after_del = client.post("/api/v1/auth/verify", headers=student_headers)
        assert verify_after_del.status_code == 401

    # Another user's account (admin) remains completely unaffected
    with patch(
        "app.api.deps.verify_firebase_token",
        return_value=_mock_claims("admin-uid", "admin@preppilot.dev", "TPO Admin"),
    ):
        me_admin = client.get("/api/v1/auth/me", headers=admin_headers)
        assert me_admin.status_code == 200
        assert me_admin.json()["email"] == "admin@preppilot.dev"

    # Same-email re-registration with a brand new Firebase UID creates a fresh account
    with patch(
        "app.api.deps.verify_firebase_token",
        return_value=_mock_claims("student-uid-2", "student@college.edu", "Aarav"),
    ):
        re_reg = client.post("/api/v1/auth/verify", headers=student_headers)
        assert re_reg.status_code == 200
        assert re_reg.json()["firebase_uid"] == "student-uid-2"
        assert re_reg.json()["onboarding_completed"] is False


def test_firebase_admin_delete_failure_preserves_db_user(client):
    headers = {"Authorization": "Bearer valid-token"}
    with patch("app.api.deps.verify_firebase_token", return_value=_mock_claims()):
        client.post("/api/v1/auth/verify", headers=headers)

        with (
            patch("app.core.security._has_service_account", True),
            patch("app.core.security._firebase_app", object()),
            patch("app.api.v1.settings.firebase_auth.revoke_refresh_tokens"),
            patch(
                "app.api.v1.settings.firebase_auth.delete_user",
                side_effect=RuntimeError("Transient Firebase error"),
            ),
        ):
            fail_del = client.delete("/api/v1/settings/account", headers=headers)
            assert fail_del.status_code == 502

        # DB user must still exist after failed Firebase deletion
        me_after_fail = client.get("/api/v1/auth/me", headers=headers)
        assert me_after_fail.status_code == 200


def test_profile_photo_upload_replace_and_remove(client):
    import io
    from PIL import Image

    buf = io.BytesIO()
    Image.new("RGB", (600, 400), color=(37, 99, 235)).save(buf, format="PNG")
    png_bytes = buf.getvalue()

    headers = {"Authorization": "Bearer valid-token"}
    with patch("app.api.deps.verify_firebase_token", return_value=_mock_claims()):
        # Invalid image rejected
        bad = client.post(
            "/api/v1/settings/profile-photo",
            headers=headers,
            files={"file": ("bad.png", b"not-an-image", "image/png")},
        )
        assert bad.status_code == 400

        # Valid PNG uploaded & optimized to WebP
        up1 = client.post(
            "/api/v1/settings/profile-photo",
            headers=headers,
            files={"file": ("avatar.png", png_bytes, "image/png")},
        )
        assert up1.status_code == 200
        url1 = up1.json()["photo_url"]
        assert url1 and url1.endswith(".webp")

        # Served via GET endpoint
        rel_path = "/api/v1/" + url1.split("/api/v1/", 1)[1]
        get_img = client.get(rel_path)
        assert get_img.status_code == 200
        assert get_img.headers["content-type"] == "image/webp"

        # Remove photo clears photo_url & deletes file
        rem = client.delete("/api/v1/settings/profile-photo", headers=headers)
        assert rem.status_code == 200
        assert rem.json()["photo_url"] is None
        assert client.get(rel_path).status_code == 404


def test_api_v1_health_and_firebase_project_id_fallback(client, monkeypatch):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    monkeypatch.delenv("FIREBASE_PROJECT_ID", raising=False)
    monkeypatch.setenv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "fallback-project-id")
    from app.core.config import Settings

    s = Settings(_env_file=None)
    assert s.FIREBASE_PROJECT_ID == "fallback-project-id"


def test_google_login_reuses_existing_user_profile_without_duplicates(client):
    headers = {"Authorization": "Bearer valid-token"}
    claims = _mock_claims("shared-uid", "student@college.edu", "Aarav")

    with patch("app.api.deps.verify_firebase_token", return_value=claims):
        first = client.post("/api/v1/auth/verify", headers=headers)
        assert first.status_code == 200
        user_id = first.json()["id"]

        onboard = client.post(
            "/api/v1/onboarding",
            headers=headers,
            json={
                "name": "Aarav Sharma",
                "college": "NIT Trichy",
                "degree": "B.Tech CSE",
                "year": "3rd Year",
                "target_role": "Backend Developer",
                "weekly_hours": 10,
                "skills": [{"skill": "Python", "category": "Programming"}],
            },
        )
        assert onboard.status_code == 200
        assert onboard.json()["onboarding_completed"] is True

        # Subsequent Google sign-in with the same Firebase UID reuses the existing profile
        # and safely fills missing photo_url without overwriting user-edited fields
        google_claims = {
            **claims,
            "name": "Different Google Name",
            "picture": "https://lh3.googleusercontent.com/a/test-avatar",
        }
        with patch("app.api.deps.verify_firebase_token", return_value=google_claims):
            second = client.post("/api/v1/auth/verify", headers=headers)
        assert second.status_code == 200
        body = second.json()
        assert body["id"] == user_id
        assert body["firebase_uid"] == "shared-uid"
        assert body["onboarding_completed"] is True
        assert body["name"] == "Aarav Sharma"
        assert body["photo_url"] == "https://lh3.googleusercontent.com/a/test-avatar"
        assert body["target_role"] == "Backend Developer"
        assert body["college"] == "NIT Trichy"
