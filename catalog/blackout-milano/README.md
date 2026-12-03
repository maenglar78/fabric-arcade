# Blackout Milano - Golden 500

Protect Milan's essential services through five single-player decisions about
data, resilience and automation. Keep the city running while comparing fifteen
Fabric reference architectures and their trade-offs.

## Install in Microsoft Fabric

Open a notebook in the workspace where you want the game and run:

```python
%pip install -q "fabric-arcade>=0.7.2"
```

```python
from fabric_arcade import arcade

arcade.install("blackout-milano")
```

Open the app link printed by the installer, or the
**BlackoutMilano_Instructions** notebook created in your workspace.
No local Node.js, external voting service or presenter is required.

### Requirements

- An active Fabric capacity assigned to your workspace.
- Permission to create items in that workspace.
- Fabric Apps availability in your tenant. The app deployment adapter uses
  the management interfaces matched to the packaged SDK; tenant availability
  must be verified before promising access to every user.

The installer refuses to overwrite unrelated same-named items. Reinstalling
checks the owned evidence and refuses to replace data or definitions you edited.
Do not blindly repeat an installation after an ambiguous API failure: inspect
the reported operation and existing items first.

### If Fabric Apps is disabled or access is denied

Starting with `fabric-arcade>=0.7.3`, after checking name conflicts and existing
evidence for edits, the installer creates or reuses the app and
verifies its protected deployment **before** creating or changing evidence items.
If that step fails, installation stops with the Fabric response, HTTP status and
available request/operation details, plus these checks:

- Ask a Fabric administrator to review **Admin portal > Tenant settings >
  Fabric Apps**, including the security groups allowed to use it.
- If enabled for your user, check workspace item-creation permissions and the
  app's **Write** permission. HTTP 403 alone does not establish a disabled policy.
- Authentication failures require sign-in/token checks; missing endpoints or
  items require availability/access checks. The original error remains attached.

The installer never enables tenant settings, changes permissions or deletes
items automatically. If app creation was accepted before a later failure, the
owned app can remain; inspect it before resuming. Evidence from previous attempts
is left untouched when the app step fails.

Source: official - https://learn.microsoft.com/en-us/fabric/apps/overview#tenant-admin-settings - supports: an administrator enables Fabric Apps for the organization or selected security groups.

Source: official - https://learn.microsoft.com/en-us/fabric/apps/overview#item-permissions - supports: app modification requires Write permission.

## Your mission

| Round | Decision |
|---|---|
| The Data Storm | Retain raw messages, normalize clocks and handle duplicates |
| Phantom Blackout | Distinguish repeated readings from independent confirmation |
| Recovery Under Pressure | Recover services in dependency order |
| The Last Megawatts | Choose an energy-allocation objective |
| Ninety Seconds | Separate urgent action from authorization |

Read the scenario, make your choice, inspect its consequences, and explore all
three technical explanations and the Capacity Lab. Five decisions determine
your final rank, up to 500 points and **Guardian of the Grid**.

The game stays in the current browser tab. Reloading starts a new game.

## What gets installed

- One authenticated Fabric App: **BlackoutMilano**.
- One Eventhouse, **MilanoGrid_EH**, and KQL database, **GridOperations**.
- Four small synthetic snapshot tables.
- Six KQL Querysets and two Real-Time Dashboards for before/after exploration.
- One instructions notebook with links to the items in **your** workspace.

Fabric also provisions an empty default KQL database named after the Eventhouse;
the game evidence is stored in **GridOperations**.

Round 4 is explored in the app rather than a redundant report.

Read-only evidence queries retry HTTP 520 failures up to four total attempts,
with visible messages and bounded delays. Persistent errors stop installation;
item creation and data writes are never automatically replayed.

## Simulation boundaries and resource usage

Hosting, database items, tables and query execution are real. The fixed
snapshot is synthetic, dated **11 November 2026, 09:04 UTC**. Time-window queries
use that scenario clock, so the examples do not disappear as the calendar moves.

Prepared recovery and action states are reference outcomes, not evidence that
your choices ran pipelines or controlled real infrastructure. The fifteen
architectures are explanations, not fifteen deployed systems.

Compute profiles and storage projections are hypothetical, not measured
consumption, benchmarks or prices. Round-4 energy units are not Capacity Units.

**No simulation needs starting.** No continuous generator, schedule, Eventstream,
pipeline or Activator rule is installed or started. Installing seeds the
evidence once; querying, hosting and storage can still consume Fabric resources.

## Contributor validation

The app source and checks are described in [app/README.md](app/README.md).
After validating and building the English app without development environment
values, package its output:

```powershell
python dev\blackout\build_release.py
python -m pytest tests\test_blackout_install.py
python -m build
```

Run these commands from the repository root. The release includes the built
app and evidence, not the npm tree, development deployment state or event-only
materials. Never publish until a fresh-workspace notebook installation and the
authenticated deployed game have both been verified.

Release JSON uses LF line endings so checksums remain valid across Windows and
Linux checkouts. Validate a wheel exported from the staged Git tree as well as
the downloaded published wheel before closing a release.
