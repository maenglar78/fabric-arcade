"""Install the self-contained Blackout Milano Golden 500 edition."""

from __future__ import annotations

import base64
import hashlib
import io
import json
import re
import time
import zipfile
from collections import Counter
from collections.abc import Callable
from datetime import datetime
from pathlib import Path
from typing import Any
from urllib.parse import urlencode, urlparse
from uuid import UUID, uuid5

import requests

API = "https://api.fabric.microsoft.com/v1"
OWNER = "Fabric Arcade / blackout-milano / Golden 500"
APP_NAME = "BlackoutMilano"
DATABASE = "GridOperations"
MONIKER = "X-Ms-Workload-Resource-Moniker"
NAMESPACE = UUID("a3356009-878f-4bb3-851d-8f3d9b41426e")


def _asset_root() -> Path:
    packaged = Path(__file__).parent / "_catalog" / "blackout-milano"
    return (
        packaged if packaged.exists() else Path(__file__).parents[1] / "catalog" / "blackout-milano"
    ) / "release"


def _part(path: str, content: object) -> dict[str, str]:
    return {
        "path": path,
        "payload": base64.b64encode(json.dumps(content).encode()).decode(),
        "payloadType": "InlineBase64",
    }


def _rows(result: dict[str, Any]) -> list[list[Any]]:
    if result.get("Exceptions") or result.get("error"):
        raise RuntimeError(f"KQL request failed: {result.get('Exceptions') or result['error']}")
    tables = result.get("Tables")
    if not tables or "Rows" not in tables[0]:
        raise RuntimeError("KQL response contains no result table.")
    rows = tables[0]["Rows"]
    if not isinstance(rows, list) or any(not isinstance(row, list) for row in rows):
        raise RuntimeError("KQL response contains invalid result rows.")
    return list(rows)


def _snapshot_rows(rows: list[list[Any]], schema: str) -> Counter[str]:
    columns = [column.split(":")[1] for column in schema.split(",")]
    normalized = []
    for row in rows:
        if len(row) != len(columns):
            raise RuntimeError("The installed snapshot has an unexpected schema.")
        values = []
        for kind, value in zip(columns, row):
            if kind == "datetime":
                value = re.sub(
                    r"\.(\d+)", lambda match: "." + match[1][:6].ljust(6, "0"), value,
                )
                value = datetime.fromisoformat(value.replace("Z", "+00:00")).isoformat()
            values.append(value)
        normalized.append(json.dumps(values, sort_keys=True))
    return Counter(normalized)


def _datatable(table: dict[str, Any]) -> str:
    def literal(value: object, kind: str) -> str:
        if kind == "datetime":
            return f"datetime({value})"
        return json.dumps(value, ensure_ascii=True)

    kinds = [column.split(":")[1] for column in table["schema"].split(",")]
    rows = [
        ", ".join(literal(value, kind) for value, kind in zip(row, kinds)) for row in table["rows"]
    ]
    return f"datatable({table['schema']})[\n" + ",\n".join(rows) + "\n]"


class BlackoutInstaller:
    """Deploy owned items only; never start jobs, streams or alert rules."""

    def __init__(
        self,
        workspace_id: str,
        token_provider: Callable[[str], str],
        assets: Path | None = None,
    ):
        self.workspace_id = str(UUID(workspace_id))
        self.token_provider = token_provider
        self.assets = assets or _asset_root()
        self.root = f"{API}/workspaces/{self.workspace_id}"
        self.items: dict[tuple[str, str], dict[str, Any]] = {}
        self.cluster = ""

    def request(
        self,
        method: str,
        url: str,
        body: object = None,
        *,
        binary: bytes | None = None,
        item_id: str | None = None,
    ) -> Any:
        host = urlparse(url)
        if host.scheme != "https" or host.username or host.password:
            raise ValueError("Only authenticated HTTPS Fabric endpoints are supported.")
        if host.netloc == "api.fabric.microsoft.com":
            resource = "https://api.fabric.microsoft.com"
        elif self.cluster and url.startswith(self.cluster + "/"):
            resource = "https://kusto.kusto.windows.net"
        else:
            raise ValueError("Refusing to send credentials to an unverified endpoint.")
        headers = {
            "Authorization": f"Bearer {self.token_provider(resource)}",
            "Content-Type": "application/zip" if binary is not None else "application/json",
            "x-ms-fabric-skill": "eventhouse-cli",
        }
        if item_id:
            headers[MONIKER] = item_id
        response = requests.request(
            method,
            url,
            headers=headers,
            json=body,
            data=binary,
            timeout=120,
            allow_redirects=False,
        )
        response.raise_for_status()
        if 300 <= response.status_code < 400:
            raise RuntimeError("Unexpected API redirect; installation stopped.")
        if response.status_code == 202:
            operation_id = response.headers.get("x-ms-operation-id")
            if not operation_id:
                location = response.headers.get("Location", "")
                match = re.fullmatch(re.escape(API) + r"/operations/([0-9a-f-]{36})", location)
                operation_id = match.group(1) if match else None
            if not operation_id:
                raise RuntimeError(
                    "Accepted request has no operation ID; inspect items before retrying."
                )
            operation = f"{API}/operations/{UUID(operation_id)}"
            deadline = time.monotonic() + 600
            delay = int(response.headers.get("Retry-After", "5"))
            while time.monotonic() < deadline:
                time.sleep(max(1, delay))
                state = self.request("GET", operation)
                status = state.get("status")
                if status == "Succeeded":
                    return self.request("GET", f"{operation}/result")
                if status not in {"NotStarted", "Running"}:
                    raise RuntimeError(f"Fabric operation {operation_id}: {state}")
            raise TimeoutError(
                f"Fabric operation {operation_id} still pending; do not repeat the POST."
            )
        if not response.content:
            return {}
        return response.json()

    def inventory(self) -> None:
        self.items = {}
        url = f"{self.root}/items"
        while url:
            result = self.request("GET", url)
            for item in result["value"]:
                name = item["displayName"]
                key = (name, item["type"])
                if key in self.items:
                    raise RuntimeError(f"Ambiguous {item['type']} name: {name}")
                self.items[key] = item
            token = result.get("continuationToken")
            url = f"{self.root}/items?{urlencode({'continuationToken': token})}" if token else ""

    def ensure_item(
        self,
        name: str,
        kind: str,
        *,
        definition: dict[str, Any] | None = None,
        creation: dict[str, Any] | None = None,
    ) -> tuple[dict[str, Any], bool]:
        key = (name, kind)
        existing = self.items.get(key)
        if existing:
            if existing["type"] != kind or existing.get("description") != OWNER:
                raise RuntimeError(
                    f"Item '{name}' is not owned by this game; refusing to overwrite it."
                )
            print(f"  Reusing {kind}: {name}")
            return existing, False
        payload: dict[str, Any] = {"displayName": name, "type": kind, "description": OWNER}
        if definition:
            payload["definition"] = definition
        if creation:
            payload["creationPayload"] = creation
        print(f"  Creating {kind}: {name}")
        result = self.request("POST", f"{self.root}/items", payload)
        if not result.get("id"):
            self.inventory()
            result = self.items.get(key, {})
        if not result.get("id"):
            raise RuntimeError(
                f"Created item '{name}' could not be resolved; inspect before retrying."
            )
        self.items[key] = {**payload, **result}
        return self.items[key], True

    def kql(self, query: str) -> dict[str, Any]:
        endpoint = "mgmt" if query.startswith(".") else "query"
        for attempt in range(4):
            try:
                result = self.request(
                    "POST",
                    f"{self.cluster}/v1/rest/{endpoint}",
                    {"db": DATABASE, "csl": query},
                )
                break
            except requests.HTTPError as error:
                if (
                    endpoint != "query"
                    or error.response is None
                    or error.response.status_code != 520
                    or attempt == 3
                ):
                    raise
                print(
                    "  KQL returned HTTP 520; retrying the read-only query "
                    f"(attempt {attempt + 2}/4)."
                )
                time.sleep(5 * 2**attempt)
        if not isinstance(result, dict):
            raise RuntimeError("KQL returned an invalid response.")
        return result

    def load_database(self, item_id: str) -> None:
        details = self.request("GET", f"{self.root}/kqlDatabases/{item_id}")
        cluster = details["properties"]["queryServiceUri"].rstrip("/")
        parsed = urlparse(cluster)
        if (
            parsed.scheme != "https"
            or not parsed.hostname
            or not parsed.hostname.endswith(".kusto.fabric.microsoft.com")
        ):
            raise RuntimeError("The KQL database returned an unsupported query endpoint.")
        self.cluster = cluster

    def verify_snapshot(self, table: dict[str, Any]) -> None:
        name = table["name"]
        columns = ", ".join(column.split(":")[0] for column in table["schema"].split(","))
        actual = _rows(self.kql(f"{name} | project {columns}"))
        if _snapshot_rows(actual, table["schema"]) != _snapshot_rows(
            table["rows"], table["schema"],
        ):
            raise RuntimeError(
                f"Snapshot '{name}' differs from the release. Existing data was not replaced."
            )

    def install(self) -> dict[str, Any]:
        metadata = json.loads((self.assets / "bundle.json").read_text(encoding="utf-8"))
        app_zip = (self.assets / "app.zip").read_bytes()
        evidence_bytes = (self.assets / "evidence.json").read_bytes()
        for name, content in [("app.zip", app_zip), ("evidence.json", evidence_bytes)]:
            if hashlib.sha256(content).hexdigest() != metadata["sha256"][name]:
                raise ValueError(f"Release asset checksum mismatch: {name}")
        evidence = json.loads(evidence_bytes)
        with zipfile.ZipFile(io.BytesIO(app_zip)) as archive:
            if "index.html" not in archive.namelist():
                raise ValueError("The release does not contain a built Fabric App.")
            if "rayfin.config.json" in archive.namelist():
                raise ValueError("The release bundle must not contain a workspace configuration.")
        workspace = self.request("GET", self.root)
        if not workspace.get("capacityId"):
            raise RuntimeError("The target workspace needs an active Fabric capacity.")
        self.inventory()
        # Fail before any write if an unrelated item occupies a required name.
        required = {
            "MilanoGrid_EH": "Eventhouse",
            DATABASE: "KQLDatabase",
            APP_NAME: "AppBackend",
            "BlackoutMilano_Instructions": "Notebook",
            **{query["name"]: query.get("type", "KQLQueryset") for query in evidence["querysets"]},
        }
        for name, kind in required.items():
            item = self.items.get((name, kind))
            if item and (item["type"] != kind or item.get("description") != OWNER):
                raise RuntimeError(
                    f"Name conflict: '{name}' is not an owned {kind}. No items changed."
                )
        existing_database = self.items.get((DATABASE, "KQLDatabase"))
        if existing_database:
            self.load_database(existing_database["id"])
            existing_tables = {row[0] for row in _rows(self.kql(".show tables"))}
            for table in evidence["tables"]:
                if table["name"] in existing_tables:
                    self.verify_snapshot(table)
            for query in evidence["querysets"]:
                item = self.items.get((query["name"], query.get("type", "KQLQueryset")))
                if item:
                    self.verify_definition(
                        item["id"], self.evidence_definition(query, existing_database["id"]),
                    )
        try:
            app, _ = self.ensure_item(APP_NAME, "AppBackend")
            hosting_url = self.deploy_app(app["id"], app_zip, metadata["sdk_version"])
        except (requests.RequestException, RuntimeError, TimeoutError) as error:
            response = error.response if isinstance(error, requests.HTTPError) else None
            status = response.status_code if response is not None else None
            if status == 401:
                guidance = "Fabric rejected authentication. Sign in again and check token access."
            elif status == 403:
                guidance = (
                    "Fabric denied access. HTTP 403 does not by itself confirm that Fabric Apps "
                    "is disabled: tenant policy and insufficient permissions are different causes."
                )
            elif status == 404:
                guidance = (
                    "Fabric could not find the app item or management endpoint. "
                    "Check Fabric Apps availability and access to the target item."
                )
            else:
                guidance = (
                    "Fabric App creation or deployment did not complete. "
                    "Inspect the service response or provisioning operation before retrying."
                )
            details = str(error)
            if response is not None:
                request_id = response.headers.get("requestId") or response.headers.get(
                    "x-ms-request-id", "",
                )
                details = (
                    f"HTTP {status}; request ID: {request_id or 'not supplied in headers'}; "
                    f"Fabric response: {response.text[:4000]}"
                )
            raise RuntimeError(
                f"Blackout Milano installation stopped at the Fabric App step. {guidance}\n"
                "Fabric Apps is required. Ask a Fabric administrator to check Admin portal > "
                "Tenant settings > Fabric Apps, including whether your security group is enabled. "
                "If enabled, check workspace item-creation permissions and app Write permission. "
                "The installer does not change tenant settings or permissions.\n"
                "No evidence items were created or changed by this installation attempt. "
                "An owned BlackoutMilano app may remain if creation was accepted; inspect it "
                "before retrying. Existing items were not automatically deleted.\n"
                f"Details: {details}\n"
                "Help: https://learn.microsoft.com/en-us/fabric/apps/overview#tenant-admin-settings"
            ) from error
        eventhouse, _ = self.ensure_item("MilanoGrid_EH", "Eventhouse")
        database, _ = self.ensure_item(
            DATABASE,
            "KQLDatabase",
            creation={
                "databaseType": "ReadWrite",
                "parentEventhouseItemId": eventhouse["id"],
            },
        )
        if not existing_database:
            self.load_database(database["id"])
        existing_tables = {row[0] for row in _rows(self.kql(".show tables"))}
        for table in evidence["tables"]:
            name = table["name"]
            if not re.fullmatch(r"[A-Za-z_][A-Za-z_0-9]*", name):
                raise ValueError("Invalid snapshot table name.")
            if name not in existing_tables:
                self.kql(f".set {name} <|\n{_datatable(table)}")
            self.verify_snapshot(table)
        for query in evidence["querysets"]:
            definition = self.evidence_definition(query, database["id"])
            item, created = self.ensure_item(
                query["name"],
                query.get("type", "KQLQueryset"),
                definition=definition,
            )
            if not created:
                self.verify_definition(item["id"], definition)
            result_rows = _rows(self.kql(query["query"]))
            if len(result_rows) != query["expected_rows"]:
                raise RuntimeError(
                    f"Evidence query '{query['name']}' returned an unexpected result."
                )
        notebook = self.instructions(evidence, hosting_url)
        definition = {"format": "ipynb", "parts": [_part("notebook-content.ipynb", notebook)]}
        instructions, created = self.ensure_item(
            "BlackoutMilano_Instructions",
            "Notebook",
            definition=definition,
        )
        if not created:
            self.verify_definition(instructions["id"], definition)
        installed = {name: self.items[(name, kind)]["id"] for name, kind in required.items()}
        print("\nBlackout Milano is ready.")
        print(f"Play: {hosting_url}")
        print(f"Instructions: {self.item_url(instructions['id'], 'Notebook')}")
        print(
            "Prepared synthetic evidence only. "
            "No generator, job, schedule or alert rule was started."
        )
        return {"workspace_id": self.workspace_id, "hosting_url": hosting_url, "items": installed}

    def verify_definition(self, item_id: str, expected: dict[str, Any]) -> None:
        query = "?format=ipynb" if expected.get("format") == "ipynb" else ""
        actual = self.request("POST", f"{self.root}/items/{item_id}/getDefinition{query}")
        parts = {part["path"]: part for part in actual["definition"]["parts"]}
        for part in expected["parts"]:
            current = parts.get(part["path"])
            if not current or json.loads(base64.b64decode(current["payload"])) != json.loads(
                base64.b64decode(part["payload"])
            ):
                raise RuntimeError(
                    f"Owned item {item_id} was edited; refusing to replace its definition."
                )

    def evidence_definition(self, query: dict[str, Any], database_id: str) -> dict[str, Any]:
        source_id = str(uuid5(NAMESPACE, self.workspace_id))
        query_id = str(uuid5(NAMESPACE, query["name"]))
        if query.get("type") == "KQLDashboard":
            page_id = str(uuid5(NAMESPACE, query["name"] + "-page"))
            body = {
                "$schema": "https://pbiadx.powerbi.com/static/d/schema/60/dashboard.json",
                "schema_version": "60",
                "title": query["title"],
                "autoRefresh": {"enabled": False},
                "baseQueries": [],
                "parameters": [],
                "dataSources": [
                    {
                        "kind": "kusto-trident",
                        "scopeId": "kusto-trident",
                        "clusterUri": self.cluster,
                        "database": database_id,
                        "name": DATABASE,
                        "id": source_id,
                        "workspace": self.workspace_id,
                    }
                ],
                "pages": [{"id": page_id, "name": "Prepared synthetic snapshot"}],
                "queries": [
                    {
                        "id": query_id,
                        "dataSource": {
                            "kind": "inline",
                            "dataSourceId": source_id,
                        },
                        "text": query["query"],
                        "usedVariables": [],
                    }
                ],
                "tiles": [
                    {
                        "id": query_id,
                        "title": query["title"],
                        "visualType": "table",
                        "pageId": page_id,
                        "layout": {"x": 0, "y": 0, "width": 24, "height": 9},
                        "queryRef": {"kind": "query", "queryId": query_id},
                        "visualOptions": {
                            "colorRulesDisabled": True,
                            "colorStyle": "light",
                            "table__enableRenderLinks": False,
                            "crossFilterDisabled": True,
                            "drillthroughDisabled": True,
                            "crossFilter": [],
                            "drillthrough": [],
                            "colorRules": [],
                        },
                    }
                ],
            }
            return {"parts": [_part("RealTimeDashboard.json", body)]}
        return {
            "parts": [
                _part(
                    "RealTimeQueryset.json",
                    {
                        "queryset": {
                            "version": "1.0.0",
                            "dataSources": [
                                {
                                    "id": source_id,
                                    "clusterUri": self.cluster,
                                    "type": "AzureDataExplorer",
                                    "databaseName": DATABASE,
                                }
                            ],
                            "tabs": [
                                {
                                    "id": query_id,
                                    "title": query["title"],
                                    "content": query["query"],
                                    "dataSourceId": source_id,
                                }
                            ],
                        }
                    },
                )
            ]
        }

    def deploy_app(self, item_id: str, content: bytes, sdk_version: str) -> str:
        endpoint = f"{self.root}/appBackends/{item_id}/__private"
        extended = self.request("GET", f"{endpoint}/extended-properties", item_id=item_id)
        api_url = extended.get("extendedProperties", {}).get("BaaSEndpoint")
        if not api_url:
            raise RuntimeError(
                "The Fabric App is still provisioning. Inspect it before resuming installation."
            )
        parsed = urlparse(api_url)
        if (
            parsed.scheme != "https"
            or not parsed.hostname
            or not parsed.hostname.endswith(".pbidedicated.windows.net")
        ):
            raise RuntimeError("The Fabric App returned an unsupported runtime endpoint.")
        segments = parsed.path.split("/")
        if "tenants" not in segments:
            raise RuntimeError("The Fabric App runtime endpoint contains no tenant ID.")
        tenant_id = str(UUID(segments[segments.index("tenants") + 1]))
        key_response = self.request("GET", f"{endpoint}/publishable-key", item_id=item_id)
        key = key_response if isinstance(key_response, str) else key_response.get("publishableKey")
        if not isinstance(key, str) or not key.startswith("pk"):
            raise RuntimeError("The Fabric App returned no valid publishable key.")
        settings: dict[str, Any] = {
            "auth": {
                "enabled": True,
                "fabric": {
                    "enabled": True,
                    "externalEntraExchange": True,
                },
                "password": {"enabled": False},
            },
            "data": {"enabled": False},
            "storage": {"enabled": False},
            "functions": {"enabled": False},
            "staticHosting": {
                "enabled": True,
                "indexDocument": "index.html",
                "anonymousAccess": False,
                "embedded": {"only": False},
            },
            "packageVersions": {"@microsoft/rayfin-cli": sdk_version},
        }
        self.request("POST", f"{endpoint}/projectRuntimeSettings", settings, item_id=item_id)
        runtime = {
            "serviceMode": "fabric",
            "apiUrl": api_url,
            "publishableKey": key,
            "workspaceId": self.workspace_id,
            "itemId": item_id,
            "tenantId": tenant_id,
            "portalUrl": "https://app.fabric.microsoft.com",
        }
        output = io.BytesIO()
        with (
            zipfile.ZipFile(io.BytesIO(content)) as source,
            zipfile.ZipFile(
                output,
                "w",
                zipfile.ZIP_DEFLATED,
            ) as target,
        ):
            for entry in source.infolist():
                target.writestr(entry, source.read(entry))
            target.writestr("rayfin.config.json", json.dumps(runtime))
        result = self.request(
            "POST",
            f"{endpoint}/webapp/deploy",
            binary=output.getvalue(),
            item_id=item_id,
        )
        if result.get("success") is not True:
            raise RuntimeError(f"Fabric App deployment was not successful: {result}")
        hosting = result.get("hostingUrl", "")
        if not isinstance(hosting, str):
            raise RuntimeError("Deployment returned no valid Fabric hosting URL.")
        parsed_host = urlparse(hosting)
        if (
            parsed_host.scheme != "https"
            or not parsed_host.hostname
            or not parsed_host.hostname.endswith(".webapp.fabricapps.net")
        ):
            raise RuntimeError("Deployment returned no valid Fabric hosting URL.")
        settings["auth"]["allowedRedirectUris"] = [hosting]
        self.request("POST", f"{endpoint}/projectRuntimeSettings", settings, item_id=item_id)
        actual = self.request(
            "GET", f"{endpoint}/projectRuntimeSettings", item_id=item_id,
        ).get("serviceSettings", {})
        auth = actual.get("auth", {})
        if (
            actual.get("staticHosting", {}).get("anonymousAccess") is not False
            or auth.get("enabled") is not True
            or auth.get("fabric", {}).get("enabled") is not True
            or auth.get("password", {}).get("enabled") is not False
            or hosting not in auth.get("allowedRedirectUris", [])
        ):
            raise RuntimeError("Fabric App authentication settings could not be verified.")
        return hosting

    def item_url(self, item_id: str, kind: str) -> str:
        routes = {
            "KQLQueryset": "queryworkbenches",
            "KQLDashboard": "kustodashboards",
            "Notebook": "synapsenotebooks",
        }
        return (
            f"https://app.fabric.microsoft.com/groups/{self.workspace_id}/{routes[kind]}/{item_id}"
        )

    def instructions(self, evidence: dict[str, Any], hosting: str) -> dict[str, Any]:
        entries = []
        for query in evidence["querysets"]:
            url = self.item_url(
                self.items[(query["name"], query.get("type", "KQLQueryset"))]["id"],
                query.get("type", "KQLQueryset"),
            )
            entries.append(
                f"| {query['round']} | {query['phase'].title()} | [{query['title']}]({url}) |",
            )
        links = "\n".join(entries)
        text = f"""# Blackout Milano - Golden 500

## Play

[Open your Fabric App]({hosting}).
Sign in with an account that can access this workspace. No local Node.js, CLI,
external poll or presenter is required.

You are the data operator protecting Milan's essential services. Read each
scenario, choose your own strategy, then inspect its consequences, all three
technical explanations and the Capacity Lab. Five decisions determine your
rank. The maximum score is 500. Your game stays in the current browser tab;
reloading starts a new game.

## Explore your installed evidence

The following links point to this workspace, not to the original development
environment. Open the **Before** item while reading a round. After making your
decision, inspect the **After** item as a prepared reference outcome, not the
result of an action executed by your choice.

| Round | Phase | Item |
|---|---|---|
{links}

Round 4 is explored in the app: compare the three energy-allocation strategies,
their requirements and their compute/storage trade-offs.

## What is real, and what is synthetic?

The app hosting, Eventhouse, KQL database, stored tables, queries and dashboards
are real Fabric items. Their small, fixed snapshot ({evidence["snapshot"]}) is
synthetic. Querysets and dashboards read those installed tables; their time
filters use the scenario clock rather than today's date.

Recovery and action states are prepared examples. They do not prove that a
pipeline, Activator rule or real-world intervention ran. Your decisions do not
modify these tables, run notebooks, send notifications or control infrastructure.
Architectures for the fifteen choices describe reference configurations, not
fifteen deployed systems.

CU profiles and storage projections are explicitly hypothetical, not measured
workspace consumption, benchmarks or prices. Energy units in round 4 are not CU.

## Requirements and lifecycle

A workspace on an active Fabric capacity, permission to create its items, and
Fabric Apps availability in your tenant are required. The installer uses the
Fabric App management interfaces matched to the packaged SDK; availability can
differ between tenants.

No background generator, schedule, stream or alert rule is installed or started.
Fabric also provisions an empty default KQL database named after the Eventhouse;
the game's evidence is stored in GridOperations.
There is no simulation to start or stop. Installation seeds the small evidence
tables once; querying them and hosting/storage can still consume Fabric resources.
Do not delete a shared workspace to remove this game. Review and remove only its
owned items when you no longer need them.
"""
        return {
            "nbformat": 4,
            "nbformat_minor": 5,
            "metadata": {
                "kernelspec": {
                    "display_name": "Synapse PySpark",
                    "language": "python",
                    "name": "synapse_pyspark",
                },
                "language_info": {"name": "python"},
            },
            "cells": [
                {"cell_type": "markdown", "metadata": {}, "source": text.splitlines(keepends=True)}
            ],
        }


def install_blackout(
    workspace_id: str,
    token_provider: Callable[[str], str],
    assets: Path | None = None,
) -> dict[str, Any]:
    """Install a verified release using the caller's existing authentication."""
    return BlackoutInstaller(workspace_id, token_provider, assets).install()
