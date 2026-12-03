import base64
import hashlib
import io
import json
import re
import zipfile
from pathlib import Path
from uuid import uuid4

import pytest
import requests

from fabric_arcade.blackout import (
    API,
    BlackoutInstaller,
    _datatable,
    _snapshot_rows,
)

ROOT = Path(__file__).resolve().parents[1]
WORKSPACE = "8f076cfe-5167-4e51-8f72-9cc263f2b8fa"
APP = "9c5611cd-deb8-4740-b077-451b5d158024"
TENANT = "0c56be7b-4b79-4fd0-bbf1-cbd6cc698ee7"
CLUSTER = "https://release-test.kusto.fabric.microsoft.com"
HOSTING = "https://release-test.webapp.fabricapps.net"


@pytest.fixture
def assets(tmp_path):
    evidence = ROOT / "catalog" / "blackout-milano" / "release" / "evidence.json"
    (tmp_path / "evidence.json").write_bytes(evidence.read_bytes())
    with zipfile.ZipFile(tmp_path / "app.zip", "w") as archive:
        archive.writestr("index.html", '<html lang="en"></html>')
        archive.writestr("assets/game.js", "export const game = 'Golden 500';")
    (tmp_path / "bundle.json").write_text(json.dumps({
        "sdk_version": "1.36.2",
        "sha256": {
            name: hashlib.sha256((tmp_path / name).read_bytes()).hexdigest()
            for name in ("app.zip", "evidence.json")
        },
    }))
    return tmp_path


class FakeInstaller(BlackoutInstaller):
    def __init__(self, assets):
        super().__init__(WORKSPACE, lambda resource: "test-token", assets)
        self.remote = {}
        self.definitions = {}
        self.seeded = set()
        self.calls = []
        self.uploads = []
        self.settings = []
        self.evidence = json.loads((assets / "evidence.json").read_text())

    def request(self, method, url, body=None, *, binary=None, item_id=None):
        self.calls.append((method, url, body))
        if url == self.root:
            return {"id": WORKSPACE, "capacityId": str(uuid4())}
        if url == self.root + "/items":
            if method == "GET":
                return {"value": list(self.remote.values())}
            new_id = APP if body["type"] == "AppBackend" else str(uuid4())
            item = {**body, "id": new_id}
            self.remote[body["displayName"]] = item
            if "definition" in body:
                self.definitions[new_id] = body["definition"]
            return item
        if "/kqlDatabases/" in url:
            return {"properties": {"queryServiceUri": CLUSTER}}
        if url.endswith("/extended-properties"):
            return {"extendedProperties": {
                "BaaSEndpoint": f"https://test.pbidedicated.windows.net/v1/tenants/{TENANT}/"
                f"workspaces/{WORKSPACE}/appbackends/{APP}/BaaSService/",
            }}
        if url.endswith("/publishable-key"):
            return {"publishableKey": "pk-test"}
        if url.endswith("/projectRuntimeSettings"):
            if method == "GET":
                return {"serviceSettings": self.settings[-1]}
            self.settings.append(body)
            return {}
        if url.endswith("/webapp/deploy"):
            self.uploads.append(binary)
            return {"success": True, "hostingUrl": HOSTING}
        if "/getDefinition" in url:
            found = re.search(r"/items/([^/]+)/getDefinition", url).group(1)
            return {"definition": self.definitions[found]}
        if url.startswith(CLUSTER):
            query = body["csl"]
            if query == ".show tables":
                return {"Tables": [{"Rows": [[name] for name in self.seeded]}]}
            if query.startswith(".set "):
                name = query.split()[1]
                self.seeded.add(name)
                return {"Tables": [{"Rows": []}]}
            for table in self.evidence["tables"]:
                if query.startswith(table["name"] + " | project"):
                    return {"Tables": [{"Rows": table["rows"]}]}
            for evidence in self.evidence["querysets"]:
                if query == evidence["query"]:
                    return {"Tables": [{"Rows": [[1]] * evidence["expected_rows"]}]}
        raise AssertionError(f"Unexpected request: {method} {url} {body}")


def test_fresh_install_and_repeat_bind_all_items_to_target_without_starting_jobs(assets):
    installer = FakeInstaller(assets)
    first = installer.install()
    writes = sum(method == "POST" and url.endswith("/items")
                 for method, url, _ in installer.calls)
    second = installer.install()
    assert first == second
    assert len(first["items"]) == 12
    assert len(installer.remote) == 12
    assert writes == sum(method == "POST" and url.endswith("/items")
                         for method, url, _ in installer.calls)
    assert not any("/jobs/" in url or "/schedules" in url for _, url, _ in installer.calls)
    assert all(not settings["staticHosting"]["anonymousAccess"]
               and settings["auth"]["fabric"]["enabled"]
               and not settings["auth"]["password"]["enabled"]
               for settings in installer.settings)
    with zipfile.ZipFile(io.BytesIO(installer.uploads[-1])) as archive:
        runtime = json.loads(archive.read("rayfin.config.json"))
    assert runtime["workspaceId"] == WORKSPACE
    assert runtime["itemId"] == APP
    assert runtime["tenantId"] == TENANT
    for query in installer.evidence["querysets"]:
        item = installer.remote[query["name"]]
        part = installer.definitions[item["id"]]["parts"][0]
        definition = json.loads(base64.b64decode(part["payload"]))
        source = definition.get("queryset", definition)["dataSources"][0]
        assert source["clusterUri"] == CLUSTER
        if query.get("type") == "KQLDashboard":
            assert source["workspace"] == WORKSPACE
    notebook_id = first["items"]["BlackoutMilano_Instructions"]
    content = json.loads(base64.b64decode(
        installer.definitions[notebook_id]["parts"][0]["payload"],
    ))
    text = "".join(content["cells"][0]["source"])
    assert HOSTING in text
    assert text.count(WORKSPACE) == 8
    assert text.count("/queryworkbenches/") == 6
    assert text.count("/kustodashboards/") == 2
    assert "No background generator" in text
    assert "not the\nresult of an action executed by your choice" in text


@pytest.mark.parametrize(
    ("status", "payload", "hint", "detail"),
    [
        (403, {"errorCode": "Forbidden", "message": "Fabric Apps is disabled for this tenant.",
               "requestId": "policy-request"}, "Tenant settings > Fabric Apps",
         "Fabric Apps is disabled for this tenant."),
        (403, {"error": {"code": "Forbidden", "message": "Insufficient item permissions."}},
         "does not by itself confirm", "Insufficient item permissions."),
        (401, {"errorCode": "Unauthorized", "message": "Token expired."},
         "Sign in again", "Token expired."),
        (404, {"errorCode": "NotFound", "message": "Endpoint not found."},
         "availability", "Endpoint not found."),
        (503, None, "service", "Temporarily unavailable"),
    ],
)
def test_app_rejection_stops_before_evidence_and_explains_fabric_response(
    assets, capsys, status, payload, hint, detail,
):
    class RejectedAppInstaller(FakeInstaller):
        def request(self, method, url, body=None, **kwargs):
            if method == "POST" and url == self.root + "/items" and body["type"] == "AppBackend":
                self.calls.append((method, url, body))
                response = requests.Response()
                response.status_code = status
                response.headers["requestId"] = "support-request"
                response._content = (
                    json.dumps(payload).encode() if payload is not None
                    else b"Temporarily unavailable"
                )
                response.raise_for_status()
            return super().request(method, url, body, **kwargs)

    installer = RejectedAppInstaller(assets)
    with pytest.raises(RuntimeError) as failure:
        installer.install()
    message = str(failure.value)
    assert "Fabric App" in message
    assert f"HTTP {status}" in message
    assert hint in message and detail in message
    assert "support-request" in message or "policy-request" in message
    assert "No evidence items were created or changed" in message
    assert isinstance(failure.value.__cause__, requests.HTTPError)
    assert installer.remote == {}
    writes = [(method, body["type"]) for method, url, body in installer.calls
              if method == "POST" and url == installer.root + "/items"]
    assert writes == [("POST", "AppBackend")]
    assert "Blackout Milano is ready" not in capsys.readouterr().out


def test_app_deployment_rejection_leaves_only_owned_app_and_can_resume(assets):
    class RejectedDeploymentInstaller(FakeInstaller):
        reject = True

        def request(self, method, url, body=None, **kwargs):
            if self.reject and url.endswith("/projectRuntimeSettings"):
                response = requests.Response()
                response.status_code = 403
                response._content = b'{"errorCode":"Forbidden","message":"Deployment denied."}'
                response.raise_for_status()
            return super().request(method, url, body, **kwargs)

    installer = RejectedDeploymentInstaller(assets)
    with pytest.raises(RuntimeError, match="Deployment denied") as failure:
        installer.install()
    assert "may remain" in str(failure.value)
    assert set(installer.remote) == {"BlackoutMilano"}
    installer.reject = False
    installed = installer.install()
    assert installed["items"]["BlackoutMilano"] == APP
    app_creates = [body for method, url, body in installer.calls
                   if method == "POST" and url.endswith("/items")
                   and body["type"] == "AppBackend"]
    assert len(app_creates) == 1


def test_app_async_rejection_preserves_operation_and_stops_before_evidence(assets, monkeypatch):
    operation = str(uuid4())
    calls = []

    def send(method, url, **kwargs):
        calls.append((method, url))
        response = requests.Response()
        if method == "POST":
            response.status_code = 202
            response.headers["x-ms-operation-id"] = operation
            response._content = b""
        else:
            response.status_code = 200
            response._content = json.dumps({
                "status": "Failed",
                "error": {"errorCode": "Forbidden",
                          "message": "Fabric Apps is disabled for this tenant."},
            }).encode()
        return response

    class AsyncRejectedInstaller(FakeInstaller):
        def request(self, method, url, body=None, **kwargs):
            if url.startswith(f"{API}/operations/") or (
                method == "POST" and url == self.root + "/items" and body["type"] == "AppBackend"
            ):
                return BlackoutInstaller.request(self, method, url, body, **kwargs)
            return super().request(method, url, body, **kwargs)

    monkeypatch.setattr(requests, "request", send)
    monkeypatch.setattr("fabric_arcade.blackout.time.sleep", lambda _: None)
    installer = AsyncRejectedInstaller(assets)
    with pytest.raises(RuntimeError) as failure:
        installer.install()
    message = str(failure.value)
    assert operation in message
    assert "Fabric Apps is disabled for this tenant." in message
    assert "Tenant settings > Fabric Apps" in message
    assert "No evidence items were created or changed" in message
    assert installer.remote == {}
    assert calls == [
        ("POST", installer.root + "/items"),
        ("GET", f"{API}/operations/{operation}"),
    ]


def test_modified_snapshot_stops_before_redeploying_existing_app(assets, monkeypatch):
    installer = FakeInstaller(assets)
    installer.install()
    uploads = len(installer.uploads)
    request = installer.request

    def changed_snapshot(method, url, body=None, **kwargs):
        if url.startswith(CLUSTER) and " | project" in body["csl"]:
            return {"Tables": [{"Rows": []}]}
        return request(method, url, body, **kwargs)

    monkeypatch.setattr(installer, "request", changed_snapshot)
    with pytest.raises(RuntimeError, match="differs from the release"):
        installer.install()
    assert len(installer.uploads) == uploads


def test_conflicting_user_item_stops_before_any_write(assets):
    installer = FakeInstaller(assets)
    installer.remote["MilanoGrid_EH"] = {
        "id": str(uuid4()), "displayName": "MilanoGrid_EH", "type": "Eventhouse",
        "description": "My existing data",
    }
    with pytest.raises(RuntimeError, match="Name conflict"):
        installer.install()
    assert all(method == "GET" for method, _, _ in installer.calls)


def test_repeat_install_accepts_fabric_default_database_named_like_its_eventhouse(assets):
    installer = FakeInstaller(assets)
    first = installer.install()
    installer.remote["implicit-default-database"] = {
        "id": str(uuid4()), "displayName": "MilanoGrid_EH", "type": "KQLDatabase",
        "description": "",
    }
    assert installer.install() == first
    assert len(installer.remote) == 13


@pytest.mark.parametrize(
    ("query", "status", "failures", "expected_calls", "succeeds"),
    [
        ("events | count", 520, 2, 3, True),
        ("events | count", 520, 4, 4, False),
        (".set events <| datatable(value:int)[1]", 520, 1, 1, False),
        ("events | count", 403, 1, 1, False),
    ],
)
def test_kql_retries_only_transient_reads_and_surfaces_failure(
    assets, monkeypatch, capsys, query, status, failures, expected_calls, succeeds,
):
    installer = BlackoutInstaller(WORKSPACE, lambda resource: "test-token", assets)
    calls = []
    delays = []
    response = requests.Response()
    response.status_code = status

    def request(method, url, body):
        calls.append((method, url, body))
        if len(calls) <= failures:
            response.raise_for_status()
        return {"Tables": [{"Rows": [[1]]}]}

    monkeypatch.setattr(installer, "request", request)
    monkeypatch.setattr("fabric_arcade.blackout.time.sleep", delays.append)
    if succeeds:
        assert installer.kql(query) == {"Tables": [{"Rows": [[1]]}]}
    else:
        with pytest.raises(requests.HTTPError) as failure:
            installer.kql(query)
        assert failure.value.response.status_code == status
    assert len(calls) == expected_calls
    assert delays == [5 * 2**attempt for attempt in range(expected_calls - 1)]
    assert capsys.readouterr().out.count("retrying the read-only query") == len(delays)


def test_modified_owned_definition_is_not_overwritten(assets):
    installer = FakeInstaller(assets)
    installer.install()
    item = installer.remote["ControlRoom_Evidence"]
    installer.definitions[item["id"]] = {"parts": []}
    uploads = len(installer.uploads)
    with pytest.raises(RuntimeError, match="was edited"):
        installer.install()
    assert len(installer.uploads) == uploads


def test_tampered_bundle_fails_before_network(assets):
    installer = FakeInstaller(assets)
    (assets / "app.zip").write_bytes(b"corrupt")
    with pytest.raises(ValueError, match="checksum"):
        installer.install()
    assert installer.calls == []


def test_install_does_not_report_success_when_app_authentication_readback_is_unprotected(assets):
    class UnprotectedInstaller(FakeInstaller):
        def request(self, method, url, body=None, **kwargs):
            if method == "GET" and url.endswith("/projectRuntimeSettings"):
                return {"serviceSettings": {"staticHosting": {"anonymousAccess": True}}}
            return super().request(method, url, body, **kwargs)

    installer = UnprotectedInstaller(assets)
    with pytest.raises(RuntimeError, match="authentication settings could not be verified"):
        installer.install()
    assert "BlackoutMilano_Instructions" not in installer.remote


@pytest.mark.parametrize("fraction", [".0000000", ".0", ".0000"])
def test_snapshot_comparison_keeps_duplicates_and_normalizes_timestamp_precision(fraction):
    schema = "EventId:string,ReceivedTime:datetime"
    first = [["E1", "2026-11-11T09:03:21Z"]] * 2
    second = [["E1", f"2026-11-11T09:03:21{fraction}Z"]] * 2
    assert _snapshot_rows(first, schema) == _snapshot_rows(second, schema)
    assert _snapshot_rows(first, schema) != _snapshot_rows(second[:1], schema)


def test_datatable_literals_escape_payloads_without_changing_column_order():
    table = {
        "schema": "Payload:string,Time:datetime,Enabled:bool",
        "rows": [['a"b\nc', "2026-11-11T09:04:00Z", True]],
    }
    assert _datatable(table) == (
        'datatable(Payload:string,Time:datetime,Enabled:bool)[\n'
        '"a\\"b\\nc", datetime(2026-11-11T09:04:00Z), true\n]'
    )


def test_transport_uses_audience_for_verified_host_and_rejects_redirects(monkeypatch, assets):
    resources = []
    installer = BlackoutInstaller(
        WORKSPACE, lambda resource: resources.append(resource) or "test-token", assets,
    )
    installer.cluster = CLUSTER
    response = requests.Response()
    response.status_code = 302
    monkeypatch.setattr(requests, "request", lambda *args, **kwargs: response)
    with pytest.raises(RuntimeError, match="redirect"):
        installer.request("GET", CLUSTER + "/v1/rest/query")
    assert resources == ["https://kusto.kusto.windows.net"]
    with pytest.raises(ValueError, match="unverified"):
        installer.request("GET", "https://example.com/data")
    assert len(resources) == 1


def test_lro_is_polled_once_without_repeating_creation(monkeypatch, assets):
    calls = []
    operation = str(uuid4())

    def send(method, url, **kwargs):
        calls.append((method, url))
        response = requests.Response()
        response.status_code = 200
        if len(calls) == 1:
            response.status_code = 202
            response.headers["x-ms-operation-id"] = operation
            response._content = b""
        elif len(calls) == 2:
            response._content = b'{"status":"Succeeded"}'
        else:
            response._content = b'{"id":"created-item"}'
        return response

    monkeypatch.setattr(requests, "request", send)
    monkeypatch.setattr("fabric_arcade.blackout.time.sleep", lambda _: None)
    installer = BlackoutInstaller(WORKSPACE, lambda _: "test-token", assets)
    assert installer.request("POST", installer.root + "/items", {}) == {"id": "created-item"}
    assert calls == [
        ("POST", installer.root + "/items"),
        ("GET", f"{API}/operations/{operation}"),
        ("GET", f"{API}/operations/{operation}/result"),
    ]


def test_native_entry_point_uses_packaged_installer_and_existing_token_helpers(monkeypatch):
    from fabric_arcade import fabric_api

    calls = []

    def install(workspace, token_provider, assets=None):
        calls.append((workspace, token_provider("https://api.fabric.microsoft.com"),
                      token_provider("https://kusto.kusto.windows.net")))

    monkeypatch.setattr("fabric_arcade.blackout.install_blackout", install)
    monkeypatch.setattr(fabric_api, "_get_current_workspace", lambda: WORKSPACE)
    monkeypatch.setattr(fabric_api, "_get_token", lambda: "fabric-test")
    monkeypatch.setattr(fabric_api, "_get_kusto_token", lambda: "kusto-test")
    monkeypatch.setattr(
        fabric_api, "_get_game_assets",
        lambda _: pytest.fail("Blackout must not download development sources from main"),
    )
    fabric_api.Arcade().install("blackout-milano")
    assert calls == [(WORKSPACE, "fabric-test", "kusto-test")]


def test_catalog_exposes_the_installable_single_player_game():
    from fabric_arcade.catalog import get_game
    from fabric_arcade.core import GameType

    game = get_game("blackout-milano")
    assert game is not None
    assert game.game_type == GameType.MISSION
    assert "single-player" in game.tags
