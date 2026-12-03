"""Source-only hot2 tests; Linux proves real guarded child writes and inherited flock."""
import copy
import io
import json
import os
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

import retained_release_policy as policy


def record(number, role):
    return dict(
        name="release-fixture-" + str(number),
        source=format(number, "040x"),
        appImageId="sha256:" + format(number * 2, "064x"),
        opsImageId="sha256:" + format(number * 2 + 1, "064x"),
        role=role,
        originalMetadata={"PREVIOUS_RELEASE": "/historical/not-traversed"},
    )


def manifest(count=2):
    hot = [record(number, role) for number, role in enumerate(("current", "previous", "third"), 1)]
    return dict(
        version=1,
        revision=42,
        hotReleaseCount=count,
        transaction={"status": "completed", "id": "unchanged-transaction"},
        hotReleases=hot[:count],
        wipRelease=None,
        boundary={"oldestLocalRelease": hot[count - 1]["name"], "historicalNextRelease": "old-ref"},
        releaseHistory=[{"event": "historical", "proof": "unchanged-proof"}],
        protectedLocalReleaseExceptions=[dict(record(8, "cold"), status="protected")],
        retainedImageIds=[item[field] for item in [*hot[:count], record(8, "cold")]
                          for field in ("appImageId", "opsImageId")],
        infrastructureImages=["infrastructure-exception"],
        containerExceptions=[{"name": "stopped-diagnostic"}],
        missingReferences=[{"file": "PREVIOUS_IMAGE_ID", "status": "unresolved"}],
        guardReference={"path": "shared/with-retained-release.py", "sha256": "a" * 64},
    )


def candidate():
    return dict(record(4, "wip"), status="validated", owner="future-release-owner", proofSha256="b" * 64,
                rollbackRelease="release-fixture-1", rollbackAppImageId=record(1, "current")["appImageId"],
                rollbackOpsImageId=record(1, "current")["opsImageId"])


def prepared(count=2):
    value = manifest(count)
    value["wipRelease"] = candidate()
    value["retainedImageIds"] += [candidate()[field] for field in ("appImageId", "opsImageId")]
    return value


def promote(value, item=None, **overrides):
    arguments = dict(historical_next_release="/historical/new-previous-original-ref",
                     activation_id="future-activation", acceptance_sha256="c" * 64)
    arguments.update(overrides)
    return policy.promote(value, value["wipRelease"] if item is None else item, **arguments)


def image(identifier):
    return dict(id=identifier, os="linux", architecture="arm64")


class PolicyTests(unittest.TestCase):
    def assert_preserved(self, original, result):
        for key in ("transaction", "infrastructureImages", "containerExceptions",
                    "missingReferences", "guardReference"):
            self.assertEqual(result[key], original[key], key)
        self.assertEqual(result["releaseHistory"][:-1], original["releaseHistory"])
        self.assertEqual(result["protectedLocalReleaseExceptions"][:1],
                         original["protectedLocalReleaseExceptions"][:1])
        self.assertEqual(result["revision"], original["revision"] + 1)
        self.assertEqual(set(result["retainedImageIds"]), set(original["retainedImageIds"]))
        self.assertEqual(result["hotReleaseCount"], 2)
        self.assertEqual([item["role"] for item in result["hotReleases"]], ["current", "previous"])
        names = [item["name"] for item in result["hotReleases"]]
        self.assertEqual(policy._GUARD.validate(result, names, image), names)

    def assert_displaced(self, result, displaced):
        exceptions = {item["name"]: item for item in result["protectedLocalReleaseExceptions"]}
        for item in displaced:
            protected = exceptions[item["name"]]
            for field in ("name", "source", "appImageId", "opsImageId", "originalMetadata"):
                self.assertEqual(protected[field], item[field])
            self.assertEqual(protected["status"], "protected")
            self.assertEqual(protected["coldVerification"], "pending")
            self.assertIs(protected["actionAuthorized"], False)
            self.assertTrue(protected["owner"])
            with self.assertRaisesRegex(ValueError, "boundary"):
                policy._GUARD.validate(result, [item["name"]], image)

    def test_migration_missing_explicit_legacy_and_existing_hot2_are_prepare_only(self):
        for count in (None, 3, 2):
            with self.subTest(count=count):
                original = manifest(3 if count is None else count)
                if count is None:
                    original.pop("hotReleaseCount")
                before = copy.deepcopy(original)
                result = policy.migrate_hot2(original, historical_next_release="/previous/original-ref",
                                             owner="policy-owner")
                self.assertEqual(original, before)
                self.assert_preserved(before, result)
                self.assertEqual(result["hotReleases"], before["hotReleases"][:2])
                self.assertEqual(result["boundary"]["oldestLocalRelease"], before["hotReleases"][1]["name"])
                self.assertEqual(result["boundary"]["historicalNextRelease"], "/previous/original-ref")
                self.assert_displaced(result, before["hotReleases"][2:])
                self.assertEqual(result["releaseHistory"][-1],
                                 dict(event="hot-policy-migrated", hotReleaseCount=2))
                result["hotReleases"][0]["originalMetadata"]["PREVIOUS_RELEASE"] = "changed-copy"
                self.assertEqual(original, before)

    def test_future_promotion_from_both_contracts_keeps_two_and_all_displaced_ids(self):
        for count in (None, 3, 2):
            with self.subTest(count=count):
                original = prepared(3 if count is None else count)
                if count is None:
                    original.pop("hotReleaseCount")
                before = copy.deepcopy(original)
                result = promote(original)
                self.assertEqual(original, before)
                self.assert_preserved(before, result)
                self.assertEqual(result["hotReleases"], [dict(candidate(), role="current", status="deployed"),
                                                        dict(before["hotReleases"][0], role="previous")])
                self.assertEqual(result["boundary"]["oldestLocalRelease"], before["hotReleases"][0]["name"])
                self.assertEqual(result["boundary"]["historicalNextRelease"],
                                 "/historical/new-previous-original-ref")
                self.assert_displaced(result, before["hotReleases"][1:])
                self.assertIsNone(result["wipRelease"])
                self.assertEqual(result["releaseHistory"][-1], dict(
                    event="activated", name=candidate()["name"], source=candidate()["source"],
                    activationId="future-activation", acceptanceSha256="c" * 64))

    def test_repeated_future_promotions_keep_history_and_prior_protection(self):
        first = promote(prepared())
        second = copy.deepcopy(first)
        second["wipRelease"] = dict(candidate(), **record(5, "wip"))
        second["retainedImageIds"] += [second["wipRelease"][field] for field in ("appImageId", "opsImageId")]
        result = promote(second)
        self.assertEqual([item["name"] for item in result["hotReleases"]],
                         ["release-fixture-5", "release-fixture-4"])
        self.assert_preserved(second, result)
        self.assertEqual(result["protectedLocalReleaseExceptions"][:-1],
                         first["protectedLocalReleaseExceptions"])

    def test_bad_manifest_never_mutates_inputs(self):
        cases = [manifest() | {"transaction": {"status": "pending"}},
                 manifest() | {"boundary": {}}, manifest() | {"retainedImageIds": []}]
        for count in (None, True, "2", 3):
            cases.append(manifest() | {"hotReleaseCount": count})
        missing = manifest()
        missing.pop("hotReleaseCount")
        cases.append(missing)
        bad_legacy = manifest(3)
        bad_legacy["hotReleases"][2].pop("source")
        cases.append(bad_legacy)
        cases.append(manifest(3) | {"hotReleases": [record(1, "current")] * 3})
        for value in cases:
            before = copy.deepcopy(value)
            with self.subTest(value=value), self.assertRaises(ValueError):
                policy.migrate_hot2(value, historical_next_release="ref", owner="operator")
            self.assertEqual(value, before)

    def test_wip_must_match_validated_preparation_and_cannot_shadow_hot(self):
        with self.assertRaisesRegex(ValueError, "busy"):
            policy.migrate_hot2(prepared(), historical_next_release="ref", owner="operator")
        with self.assertRaisesRegex(ValueError, "WIP changed"):
            promote(prepared(), dict(candidate(), proofSha256="d" * 64))
        for field, value in (("status", "pending"), ("owner", "  "), ("proofSha256", "short"),
                             ("source", "short"), ("opsImageId", "latest"), ("name", "release-fixture-1")):
            bad = prepared()
            bad["wipRelease"][field] = value
            before = copy.deepcopy(bad)
            with self.subTest(field=field), self.assertRaises(ValueError):
                promote(bad)
            self.assertEqual(bad, before)

    def test_duplicate_pairs_and_displaced_exceptions_fail_closed(self):
        bad = prepared()
        for field in ("appImageId", "opsImageId"):
            bad["wipRelease"][field] = bad["hotReleases"][0][field]
        with self.assertRaisesRegex(ValueError, "Duplicate retained image pairs"):
            promote(bad)
        bad = prepared()
        bad["protectedLocalReleaseExceptions"].append(copy.deepcopy(bad["hotReleases"][1]))
        before = copy.deepcopy(bad)
        with self.assertRaisesRegex(ValueError, "reconcile"):
            promote(bad)
        self.assertEqual(bad, before)

    def test_audit_and_historical_inputs_are_required(self):
        for arguments in ({"activation_id": ""}, {"acceptance_sha256": "wrong"},
                          {"historical_next_release": None}):
            with self.subTest(arguments=arguments), self.assertRaises(ValueError):
                promote(prepared(), **arguments)
        with self.assertRaisesRegex(ValueError, "owner"):
            policy.migrate_hot2(manifest(3), historical_next_release="ref", owner="")


CHILD = r"""
import fcntl
import json
import os
import re
import sys
from pathlib import Path

sys.path.insert(0, sys.argv[1])
import retained_release_policy as policy

base = Path(sys.argv[2])
lock = base / 'shared/deploy.lock'
descriptors = []
for entry in Path('/proc/self/fd').iterdir():
    try:
        if os.path.samefile(entry, lock):
            descriptors.append(entry.name)
    except FileNotFoundError:
        pass
assert len(descriptors) == 1, 'Exactly one inherited lock required'
info = Path('/proc/self/fdinfo/' + descriptors[0]).read_text()
assert re.search(r'lock:.*FLOCK\s+ADVISORY\s+WRITE', info)
with lock.open('r') as probe:
    try:
        fcntl.flock(probe, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        pass
    else:
        raise AssertionError('A competing open acquired the inherited lock')
value = json.loads((base / 'shared/image-retention.json').read_text())
result = policy.promote(value, value['wipRelease'], historical_next_release='/original/ref',
                        activation_id='locked-fixture', acceptance_sha256='c' * 64)
(base / 'child-write.json').write_text(json.dumps(result))
raise SystemExit(7)
"""


@unittest.skipUnless(sys.platform.startswith("linux"), "Real Linux flock/fdinfo and symlink proof")
class GuardedWriteTests(unittest.TestCase):
    def setUp(self):
        temporary = self.enterContext(tempfile.TemporaryDirectory(prefix="wingstravel-promotion-"))
        self.base = Path(temporary)
        (self.base / "shared").mkdir()
        (self.base / "releases").mkdir()
        (self.base / "shared/deploy.lock").touch()
        self.value = prepared()
        self.save()
        for item in [*self.value["hotReleases"], self.value["wipRelease"]]:
            folder = self.base / "releases" / item["name"]
            folder.mkdir()
            for filename, field in (("APP_IMAGE_ID", "appImageId"), ("OPS_IMAGE_ID", "opsImageId"),
                                    ("RELEASE_SHA", "source")):
                (folder / filename).write_text(item[field])
            (folder / "PREVIOUS_RELEASE").write_text("/immutable/historical-ref")
        for item in self.value["hotReleases"]:
            (self.base / item["role"]).symlink_to(self.base / "releases" / item["name"])

    def save(self):
        (self.base / "shared/image-retention.json").write_text(json.dumps(self.value))

    def invoke(self, *arguments, reader=image):
        command = [sys.executable, "-B", "-c", CHILD, str(Path(__file__).parent), str(self.base)]
        with patch.object(policy._GUARD, "BASE", self.base), \
                patch.object(policy._GUARD, "image_reader", side_effect=reader), \
                patch.object(sys, "argv", ["guard", *arguments, "--", *command]), \
                redirect_stdout(io.StringIO()):
            policy._GUARD.main()

    def test_child_writes_only_after_checks_with_real_inherited_lock_and_exit_status(self):
        before = {path: path.read_bytes() for path in (self.base / "releases").glob("*/*")}
        pointers = {role: os.readlink(self.base / role) for role in ("current", "previous")}
        with self.assertRaises(SystemExit) as result:
            self.invoke("--allow-validated-wip", "--release", candidate()["name"],
                        "--rollback-target", "release-fixture-1")
        self.assertEqual(result.exception.code, 7)
        written = json.loads((self.base / "child-write.json").read_text())
        self.assertEqual([item["name"] for item in written["hotReleases"]],
                         [candidate()["name"], "release-fixture-1"])
        self.assertEqual({path: path.read_bytes() for path in before}, before)
        self.assertEqual({role: os.readlink(self.base / role) for role in pointers}, pointers)
        self.assertEqual(json.loads((self.base / "shared/image-retention.json").read_text()), self.value)
        # The wrapper has returned; its descriptor must no longer keep the lock held.
        import fcntl
        with (self.base / "shared/deploy.lock").open("r+") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)

    def test_busy_lock_prevents_child_write(self):
        import fcntl
        with (self.base / "shared/deploy.lock").open("r+") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            with self.assertRaises(BlockingIOError):
                self.invoke("--release", "release-fixture-1")
        self.assertFalse((self.base / "child-write.json").exists())

    def test_boundary_wip_transaction_and_image_failure_prevent_child_write(self):
        cases = [("--release", "release-fixture-3"), ("--release", candidate()["name"]),
                 ("--allow-validated-wip", "--release", candidate()["name"],
                  "--rollback-target", candidate()["name"])]
        for arguments in cases:
            with self.subTest(arguments=arguments), self.assertRaises(ValueError):
                self.invoke(*arguments)
            self.assertFalse((self.base / "child-write.json").exists())
        self.value["transaction"]["status"] = "pending"
        self.save()
        with self.assertRaisesRegex(ValueError, "incomplete"):
            self.invoke("--release", "release-fixture-1")
        self.value["transaction"]["status"] = "completed"
        self.save()
        def unavailable(identifier):
            raise ValueError("Fixture image unavailable")
        with self.assertRaisesRegex(ValueError, "unavailable"):
            self.invoke("--release", "release-fixture-1", reader=unavailable)
        self.assertFalse((self.base / "child-write.json").exists())

    def test_metadata_and_pointer_drift_prevent_child_write(self):
        previous = self.base / "releases" / "release-fixture-2"
        for filename in ("APP_IMAGE_ID", "OPS_IMAGE_ID", "RELEASE_SHA"):
            path = previous / filename
            original = path.read_bytes()
            path.write_text("changed")
            with self.subTest(filename=filename), self.assertRaisesRegex(ValueError, "metadata changed"):
                self.invoke("--release", "release-fixture-1")
            self.assertFalse((self.base / "child-write.json").exists())
            path.write_bytes(original)
        (self.base / "previous").unlink()
        (self.base / "previous").symlink_to(self.base / "current")
        with self.assertRaisesRegex(ValueError, "pointer changed"):
            self.invoke("--release", "release-fixture-1")
        self.assertFalse((self.base / "child-write.json").exists())


if __name__ == "__main__":
    unittest.main(verbosity=2)
