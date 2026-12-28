"""Interactive first-administrator provisioning on the trusted application host."""
import argparse
from getpass import getpass

from src.database import get_connection, init_schema
from src.routes.account_routes import hash_password
from src.routes.auth_routes import _generate_unique_username, _validate_email_value, _validate_strong_password


def bootstrap_admin(email: str, full_name: str, password: str) -> None:
    email = _validate_email_value(email)
    full_name = full_name.strip()
    if not full_name or len(full_name) > 120:
        raise ValueError("A valid administrator name is required.")
    if not 12 <= len(password) <= 128:
        raise ValueError("Choose a password of 12–128 characters.")
    _validate_strong_password(password)
    init_schema()
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        if conn.execute("SELECT 1 FROM users WHERE role = 'admin'").fetchone():
            raise ValueError("An administrator already exists; use the authorized administration workflow.")
        if conn.execute("SELECT 1 FROM users WHERE lower(email) = ?", (email,)).fetchone():
            raise ValueError("An account with that email already exists.")
        username = _generate_unique_username(conn, email)
        cursor = conn.execute(
            "INSERT INTO users (username, email, full_name, role) VALUES (?, ?, ?, 'admin')",
            (username, email, full_name),
        )
        conn.execute(
            "INSERT INTO accounts (user_id, password_hash) VALUES (?, ?)",
            (cursor.lastrowid, hash_password(password)),
        )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--email", required=True)
    parser.add_argument("--name", required=True)
    args = parser.parse_args()
    password = getpass("Administrator password: ")
    if password != getpass("Confirm password: "):
        parser.exit(1, "Passwords do not match.\n")
    try:
        bootstrap_admin(args.email, args.name, password)
    except ValueError as exc:
        parser.exit(1, f"{exc}\n")
    print("First administrator provisioned.")


if __name__ == "__main__":
    main()
