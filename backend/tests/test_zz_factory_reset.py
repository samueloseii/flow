"""Factory reset wipes every record and leaves only the caller as super admin.

Named to run last: it empties the shared test database.
"""

import os

API = "/api/v1"


def test_factory_reset(client, auth):
    partner = client.post(
        f"{API}/partners/", json={"name": "Wipe me", "country": "US", "new_organization_name": "Wipe org"}, headers=auth
    )
    assert partner.status_code in (200, 201), partner.text
    assert client.get(f"{API}/partners/", headers=auth).json()

    assert client.get(f"{API}/system/settings", headers=auth).json() == {"factory_reset_enabled": True}
    assert client.post(f"{API}/system/factory-reset", json={"password": "x", "confirm": "RESET"}).status_code == 401

    wrong_word = client.post(
        f"{API}/system/factory-reset", json={"password": os.environ["ADMIN_PASSWORD"], "confirm": "reset me"}, headers=auth
    )
    assert wrong_word.status_code == 400
    wrong_password = client.post(f"{API}/system/factory-reset", json={"password": "nope", "confirm": "RESET"}, headers=auth)
    assert wrong_password.status_code == 400

    done = client.post(
        f"{API}/system/factory-reset", json={"password": os.environ["ADMIN_PASSWORD"], "confirm": "RESET"}, headers=auth
    )
    assert done.status_code == 200, done.text

    assert client.get(f"{API}/auth/me", headers=auth).status_code == 401

    login = client.post(
        f"{API}/auth/login", json={"email": os.environ["ADMIN_EMAIL"], "password": os.environ["ADMIN_PASSWORD"]}
    )
    assert login.status_code == 200, login.text
    fresh = {"Authorization": f"Bearer {login.json()['access_token']}"}
    assert client.get(f"{API}/auth/me", headers=fresh).json()["role"] == "super_admin"
    assert client.get(f"{API}/partners/", headers=fresh).json() == []
    assert len(client.get(f"{API}/auth/users", headers=fresh).json()) == 1
