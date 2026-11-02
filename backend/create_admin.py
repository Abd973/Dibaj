#!/usr/bin/env python3
"""
Create the admin user for the Dibaj store.
Run this once after the database is ready.

Usage:
    python3 create_admin.py

Requires: psycopg2 and bcrypt
    pip install psycopg2-binary bcrypt
"""

import getpass
import os
import sys
from urllib.parse import parse_qs, urlparse

try:
	import bcrypt
	import psycopg2
except ImportError:
	print("Missing dependencies. Run: pip install psycopg2-binary bcrypt")
	sys.exit(1)


def load_local_env():
    """Fill os.environ from backend/.env when it is not already loaded (e.g. no direnv)."""
    env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
    if not os.path.isfile(env_path):
        return
    with open(env_path, encoding="utf-8") as env_file:
        for line in env_file:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip("'\""))


load_local_env()


def parse_db_url(db_url):
    """Split a JDBC or libpq-style URL for psycopg2, keeping the sslmode option.

    Managed databases (Neon, Render, Aiven) hand out URLs such as
    `postgresql://user:pass@host/db?sslmode=require`. Slicing that string on "/"
    would leave "sslmode=require" inside the database name, so parse it properly.
    """
    parsed = urlparse(db_url.replace("jdbc:postgresql://", "postgresql://"))
    host = parsed.hostname or "localhost"
    port = parsed.port or 5432
    dbname = (parsed.path or "/dibaj").lstrip("/") or "dibaj"

    options = parse_qs(parsed.query)
    # Remote providers require TLS; a local server usually has none configured.
    default_sslmode = "prefer" if host in ("localhost", "127.0.0.1") else "require"
    sslmode = options.get("sslmode", [default_sslmode])[0]

    return host, port, dbname, sslmode


def main():
    db_url = os.environ.get("SPRING_DATASOURCE_URL", "jdbc:postgresql://localhost:5432/dibaj")
    db_user = os.environ.get("SPRING_DATASOURCE_USERNAME", "postgres")
    db_pass = os.environ.get("SPRING_DATASOURCE_PASSWORD")
    if not db_pass:
        print("SPRING_DATASOURCE_PASSWORD is not set. Copy .env.example to .env and fill it in,")
        print("or run `direnv allow .` in backend/ so direnv loads .env for you.")
        return 1

    host, port, dbname, sslmode = parse_db_url(db_url)

    username = input("Admin username: ").strip()
    if not username:
        print("Username cannot be empty.")
        return 1

    password = getpass.getpass("Admin password: ")
    if len(password) < 8:
        print("Password must be at least 8 characters.")
        return 1

    password_hash = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

    print(f"Connecting to {host}:{port}/{dbname} (sslmode={sslmode})…")
    conn = psycopg2.connect(
        host=host, port=port, dbname=dbname, user=db_user, password=db_pass, sslmode=sslmode
    )
    try:
        with conn, conn.cursor() as cur:
            cur.execute(
                "INSERT INTO admin_users (username, password_hash) VALUES (%s, %s) "
                "ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash",
                (username, password_hash)
            )
    finally:
        conn.close()

    print(f"Admin user '{username}' created/updated successfully.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
