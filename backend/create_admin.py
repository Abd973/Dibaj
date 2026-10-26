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

DB_URL = os.environ.get("SPRING_DATASOURCE_URL", "jdbc:postgresql://localhost:5432/dibaj")
DB_USER = os.environ.get("SPRING_DATASOURCE_USERNAME", "postgres")
DB_PASS = os.environ.get("SPRING_DATASOURCE_PASSWORD")
if not DB_PASS:
    print("SPRING_DATASOURCE_PASSWORD is not set. Copy .env.example to .env and fill it in,")
    print("or run `direnv allow .` in backend/ so direnv loads .env for you.")
    sys.exit(1)

# Strip jdbc: prefix for psycopg2
pg_url = DB_URL.replace("jdbc:postgresql://", "")
host_db = pg_url.split("/")
host_port = host_db[0].split(":")
host = host_port[0]
port = int(host_port[1]) if len(host_port) > 1 else 5432
dbname = host_db[1] if len(host_db) > 1 else "dibaj"

username = input("Admin username: ").strip()
if not username:
    print("Username cannot be empty.")
    sys.exit(1)

password = getpass.getpass("Admin password: ")
if len(password) < 8:
    print("Password must be at least 8 characters.")
    sys.exit(1)

password_hash = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

conn = psycopg2.connect(host=host, port=port, dbname=dbname, user=DB_USER, password=DB_PASS)
cur = conn.cursor()
cur.execute(
    "INSERT INTO admin_users (username, password_hash) VALUES (%s, %s) "
    "ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash",
    (username, password_hash)
)
conn.commit()
cur.close()
conn.close()

print(f"Admin user '{username}' created/updated successfully.")
