"""Prepare hot2 manifests; the reviewed locked caller owns validation/publication.

Extracted from the US119 runtime's protect/retain_two/migrate_hot2/promote rules.
No release constants, filesystem mutation, image operations or CLI live here.
"""
import copy
import datetime as dt
import importlib.util
import re
from pathlib import Path


_SPEC = importlib.util.spec_from_file_location(
    "retained_release_guard", Path(__file__).with_name("with-retained-release.py")
)
_GUARD = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(_GUARD)


def _require(condition, message):
    if not condition:
        raise ValueError(message)


def _full_record(record):
    _GUARD.release_record(record)
    _require(isinstance(record.get("source"), str)
             and re.fullmatch(r"[0-9a-f]{40}", record["source"]),
             "Full source SHA required, including legacy records")


def _prepared_copy(manifest):
    _GUARD.hot_records(manifest)
    _require(type(manifest.get("revision")) is int
             and isinstance(manifest.get("releaseHistory"), list)
             and isinstance(manifest.get("protectedLocalReleaseExceptions"), list)
             and isinstance(manifest.get("retainedImageIds"), list),
             "Incomplete retention manifest")
    boundary = manifest.get("boundary")
    _require(isinstance(boundary, dict)
             and boundary.get("oldestLocalRelease") == manifest["hotReleases"][-1]["name"],
             "Incorrect retention boundary")
    for record in manifest["hotReleases"]:
        _full_record(record)
        _require(record["appImageId"] in manifest["retainedImageIds"]
                 and record["opsImageId"] in manifest["retainedImageIds"],
                 "Hot images unprotected")
    _require(all(isinstance(item, dict) and isinstance(item.get("name"), str)
                 for item in manifest["protectedLocalReleaseExceptions"]),
             "Invalid protected release exceptions")
    return copy.deepcopy(manifest)


def _retain_two(result, records, historical_next_release, owner):
    _require(isinstance(historical_next_release, str),
             "Supply the new previous release's original PREVIOUS_RELEASE text")
    _require(isinstance(owner, str) and owner.strip(), "Displaced release owner required")
    exceptions = result["protectedLocalReleaseExceptions"]
    for displaced in records[2:]:
        _require(not any(item["name"] == displaced["name"] for item in exceptions),
                 "Duplicate displaced exception; reconcile first")
        exceptions.append(dict(
            displaced,
            status="protected",
            owner=owner,
            reason="Displaced hot pair: preserve until archive/restore and removal authorized",
            coldVerification="pending",
            actionAuthorized=False,
        ))
    result["retainedImageIds"] = sorted(set(result["retainedImageIds"]) | {
        record[field]
        for record in records
        for field in ("appImageId", "opsImageId")
    })
    result["hotReleaseCount"] = 2
    result["hotReleases"] = [dict(records[0], role="current"), dict(records[1], role="previous")]
    result["boundary"]["oldestLocalRelease"] = records[1]["name"]
    # Historical reference only; do not traverse it or rewrite immutable metadata.
    result["boundary"]["historicalNextRelease"] = historical_next_release
    result["revision"] += 1
    result["updatedAt"] = dt.datetime.now(dt.timezone.utc).isoformat()
    _GUARD.hot_records(result)


def migrate_hot2(manifest, *, historical_next_release, owner):
    """Prepare only: preserve current/previous, protect any legacy third record.

    Missing count means legacy three, never implicit two. Parent installs the
    compatible guard before publishing; an existing hot2 input is also valid.
    """
    result = _prepared_copy(manifest)
    _require(not result.get("wipRelease"), "Retention busy; reconcile WIP before migration")
    _retain_two(result, result["hotReleases"], historical_next_release, owner)
    result["releaseHistory"].append(dict(event="hot-policy-migrated", hotReleaseCount=2))
    return result


def promote(manifest, record, *, historical_next_release, activation_id, acceptance_sha256):
    """Prepare new current + old current after the caller's successful activation.

    The caller verifies live metadata/images, locked snapshot and acceptance
    evidence. This function checks the exact prepared WIP, not proof contents.
    """
    result = _prepared_copy(manifest)
    _full_record(record)
    _require(result.get("wipRelease") == record, "Prepared WIP changed")
    _require(record.get("status") == "validated"
             and isinstance(record.get("proofSha256"), str)
             and re.fullmatch(r"[0-9a-f]{64}", record["proofSha256"])
             and isinstance(record.get("owner"), str) and record["owner"].strip(),
             "Explicit WIP lacks validated proof/owner")
    _require(record["name"] not in {item["name"] for item in result["hotReleases"]},
             "Candidate already hot")
    _require(isinstance(activation_id, str) and activation_id.strip()
             and isinstance(acceptance_sha256, str)
             and re.fullmatch(r"[0-9a-f]{64}", acceptance_sha256),
             "Activation ID and post-acceptance SHA256 required")
    _retain_two(result, [dict(record, status="deployed"), *result["hotReleases"]],
                historical_next_release, record["owner"])
    result["wipRelease"] = None
    result["releaseHistory"].append(dict(
        event="activated",
        name=record["name"],
        source=record["source"],
        activationId=activation_id,
        acceptanceSha256=acceptance_sha256,
    ))
    return result
