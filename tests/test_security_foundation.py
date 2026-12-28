"""Deterministic regression tests using disposable local SQLite databases."""
import asyncio
from io import BytesIO
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from fastapi import FastAPI, HTTPException, UploadFile
from fastapi.routing import APIRoute
from fastapi.testclient import TestClient

from src import database
from src.admin_bootstrap import bootstrap_admin
from src.auth_deps import create_session_token, require_platform_admin
from src.routes.account_routes import AccountRoutes, UserRoutes, hash_password
from src.routes.auth_routes import AuthRoutes
from src.routes.client_routes import ClientRoutes
from src.routes.department_routes import DepartmentRoutes
from src.routes.employee_routes import EmployeeRoutes, ManagerRoutes, JobRoutes
from src.routes.organization_routes import OrganizationRoutes, SubOrganizationRoutes
from src.security_controls import scoped_agent_session, read_limited_upload, safe_document_name

ADMIN_ROUTERS = (
    AccountRoutes.router, UserRoutes.router, ClientRoutes.router,
    DepartmentRoutes.router, EmployeeRoutes.router, ManagerRoutes.router,
    JobRoutes.router, OrganizationRoutes.router, SubOrganizationRoutes.router,
)


class FoundationApiTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.db_patch = patch.object(database, "DB_PATH", Path(self.directory.name) / "test.db")
        self.db_patch.start()
        self.addCleanup(self.db_patch.stop)
        database.init_schema()
        app = FastAPI()
        app.include_router(AuthRoutes.router)
        for router in ADMIN_ROUTERS:
            app.include_router(router)
        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        self.admin_id, self.admin_token = self.create_account("admin")
        self.employee_id, self.employee_token = self.create_account("employee")
        self.manager_id, self.manager_token = self.create_account("manager")

    def create_account(self, role):
        with database.get_connection() as conn:
            cursor = conn.execute(
                "INSERT INTO users (username, email, full_name, role) VALUES (?, ?, ?, ?)",
                (role, f"{role}@example.test", f"Test {role}", role),
            )
            user_id = cursor.lastrowid
            conn.execute("INSERT INTO accounts (user_id, password_hash) VALUES (?, ?)",
                         (user_id, hash_password("ExamplePassword123")))
            return user_id, create_session_token(conn, user_id)

    def headers(self, token):
        return {"Authorization": f"Bearer {token}"}

    def test_all_administrative_routes_have_shared_policy(self):
        for router in ADMIN_ROUTERS:
            for route in router.routes:
                if isinstance(route, APIRoute):
                    with self.subTest(route=route.name):
                        self.assertTrue(any(
                            dep.call is require_platform_admin
                            for dep in route.dependant.dependencies
                        ))

    def test_admin_access(self):
        self.assertEqual(self.client.get("/users", headers=self.headers(self.admin_token)).status_code, 200)

    def test_anonymous_access_denied(self):
        self.assertEqual(self.client.get("/users").status_code, 401)

    def test_employee_access_denied(self):
        self.assertEqual(self.client.get("/users", headers=self.headers(self.employee_token)).status_code, 403)

    def test_manager_cannot_access_platform_administration(self):
        self.assertEqual(self.client.get("/users", headers=self.headers(self.manager_token)).status_code, 403)

    def test_session_is_valid_for_own_profile(self):
        r = self.client.get("/auth/me", headers=self.headers(self.employee_token))
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["user"]["role"], "employee")

    def test_standard_signup_and_login(self):
        r = self.client.post("/auth/register", json={
            "full_name": "New User", "email": "new@example.test", "role": "employee",
            "password": "ExamplePassword123", "accept_terms": True,
        })
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.json()["user"]["role"], "employee")
        self.assertEqual(self.client.post("/auth/login", json={
            "email": "new@example.test", "password": "ExamplePassword123",
        }).status_code, 200)

    def test_only_unprivileged_self_registration_roles_allowed(self):
        r = self.client.post("/auth/register", json={
            "full_name": "New User", "email": "new@example.test", "role": "manager",
            "password": "ExamplePassword123", "accept_terms": True,
        })
        self.assertEqual(r.status_code, 422)

    def test_unverified_company_onboarding_is_paused(self):
        r = self.client.post("/auth/register-company", json={
            "company_name": "Example Org", "company_email": "company@example.test",
            "full_name": "New User", "password": "ExamplePassword123", "accept_terms": True,
        })
        self.assertEqual(r.status_code, 503)
        with database.get_connection() as conn:
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM organizations").fetchone()[0], 0)

    def test_role_edit_revokes_prior_sessions(self):
        r = self.client.put(f"/users/{self.employee_id}", json={"role": "manager"},
                            headers=self.headers(self.admin_token))
        self.assertEqual(r.status_code, 200)
        self.assertEqual(self.client.get("/auth/me", headers=self.headers(self.employee_token)).status_code, 401)

    def test_administrative_password_change_revokes_prior_sessions(self):
        with database.get_connection() as conn:
            account_id = conn.execute("SELECT id FROM accounts WHERE user_id = ?", (self.employee_id,)).fetchone()[0]
        r = self.client.put(f"/accounts/{account_id}", json={"password": "UpdatedPassword123"},
                            headers=self.headers(self.admin_token))
        self.assertEqual(r.status_code, 200)
        self.assertEqual(self.client.get("/auth/me", headers=self.headers(self.employee_token)).status_code, 401)

    def test_existing_platform_admin_blocks_bootstrap(self):
        with self.assertRaises(ValueError):
            bootstrap_admin("other@example.test", "Other Admin", "ExamplePassword123")


class BootstrapTests(unittest.TestCase):
    def test_first_admin_is_created_securely_once(self):
        with tempfile.TemporaryDirectory() as directory, patch.object(
            database, "DB_PATH", Path(directory) / "temp.db"
        ):
            bootstrap_admin("owner@example.test", "Owner", "ExamplePassword123")
            with database.get_connection() as conn:
                roles = conn.execute("SELECT role FROM users").fetchall()
                self.assertEqual([row[0] for row in roles], ["admin"])
                stored = conn.execute("SELECT password_hash FROM accounts").fetchone()[0]
                self.assertNotEqual(stored, "ExamplePassword123")
            with self.assertRaises(ValueError):
                bootstrap_admin("other@example.test", "Other", "ExamplePassword123")


class SecurityControlTests(unittest.TestCase):
    def setUp(self):
        self.alice = {"id": 1, "role": "employee"}
        self.bob = {"id": 2, "role": "employee"}

    def test_session_keys_are_stable_for_same_scope(self):
        self.assertEqual(scoped_agent_session(self.alice, "assistant", "default"),
                         scoped_agent_session(self.alice, "assistant", "default"))

    def test_session_keys_are_isolated_by_user(self):
        self.assertNotEqual(scoped_agent_session(self.alice, "assistant", "default"),
                            scoped_agent_session(self.bob, "assistant", "default"))

    def test_session_keys_are_isolated_by_workflow_and_project(self):
        a = scoped_agent_session(self.alice, "assistant", "demo")
        b = scoped_agent_session(self.alice, "client-request", "demo", resource_id="P1")
        c = scoped_agent_session(self.alice, "client-request", "demo", resource_id="P2")
        self.assertEqual(len({a, b, c}), 3)

    def test_session_keys_are_isolated_by_authorization_role(self):
        self.assertNotEqual(scoped_agent_session(self.alice, "assistant", "default"),
                            scoped_agent_session({"id": 1, "role": "admin"}, "assistant", "default"))

    def test_upload_size_cap(self):
        file = UploadFile(BytesIO(b"abcde"), filename="document.pdf", size=5)
        with self.assertRaises(HTTPException) as raised:
            asyncio.run(read_limited_upload(file, max_bytes=4))
        self.assertEqual(raised.exception.status_code, 413)

    def test_upload_size_cap_when_size_unknown(self):
        file = UploadFile(BytesIO(b"abcde"), filename="document.pdf", size=None)
        with self.assertRaises(HTTPException) as raised:
            asyncio.run(read_limited_upload(file, max_bytes=4))
        self.assertEqual(raised.exception.status_code, 413)

    def test_small_upload_retains_contents(self):
        file = UploadFile(BytesIO(b"abc"), filename="document.pdf", size=3)
        self.assertEqual(asyncio.run(read_limited_upload(file, max_bytes=4)), b"abc")

    def test_empty_upload_is_rejected(self):
        file = UploadFile(BytesIO(b""), filename="document.pdf", size=0)
        with self.assertRaises(HTTPException):
            asyncio.run(read_limited_upload(file))

    def test_safe_document_name(self):
        self.assertEqual(safe_document_name("folder/document.pdf"), "document.pdf")
        with self.assertRaises(HTTPException):
            safe_document_name("bad\nname.pdf")


if __name__ == "__main__":
    unittest.main()
