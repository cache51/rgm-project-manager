"""Run: /usr/bin/python3 -m unittest test/openboard_rgm_hub_test.py"""
import importlib.machinery
import importlib.util
import pathlib
import unittest

PATH = pathlib.Path(__file__).resolve().parents[1] / "connectors/rgm-hub/bin/rgm-hub"
loader = importlib.machinery.SourceFileLoader("rgm_hub", str(PATH))
hub = importlib.util.module_from_spec(importlib.util.spec_from_loader("rgm_hub", loader))
loader.exec_module(hub)

URL = "http://hub.test"
BOARD = {
    "lanes": [
        {"name": "Backlog", "status": "backlog"}, {"name": "To Do", "status": "todo"},
        {"name": "In Progress", "status": "doing"}, {"name": "Retest", "status": "doing"},
        {"name": "Done", "status": "done"},
    ],
    "modules": ["Widgets"],
    "labels": [{"name": "Question open"}],
}


def report(**over):
    return {"id": "u1", "code": "BUG-3", "kind": "bug", "severity": "high", "status": "new",
            "title_vi": "  Broken\nbutton ", "reporter": "Tester", "retest_assignee": None,
            "openQuestions": 0, **over}


def card(**over):
    return {"id": "WEB-1", "title": "BUG-3 · Broken button", "lane": "To Do", "priority": "high",
            "type": "bug", "module": "Widgets", "labels": [], "has_notes": True, **over}


def conn(notes):
    return {"u1": {"id": "WEB-1", "agreed": {"notes": notes}}}


def run(r, cards=(), conns=None, board=BOARD, project="Widgets"):
    return hub.plan(board, [(project, r)], {c["id"]: c for c in cards}, conns or {}, URL)


class Plan(unittest.TestCase):
    notes = hub.wanted("Widgets", report(), BOARD, URL)["notes"]

    def test_open_report_is_created(self):
        new, = run(report(openQuestions=2))["create"]
        self.assertEqual(new["title"], "BUG-3 · Broken button")
        self.assertEqual((new["status"], new["priority"], new["type"], new["module"]),
                         ("To Do", "high", "bug", "Widgets"))
        self.assertEqual(new["labels"], ["Question open"])
        self.assertIn("rgm:u1", new["notes"])
        self.assertIn(URL, new["notes"])

    def test_lane_per_status(self):
        lanes = [run(report(status=s))["create"][0]["status"] for s in ("new", "fixing", "retest")]
        self.assertEqual(lanes, ["To Do", "In Progress", "Retest"])

    def test_closed_report_without_card_is_ignored(self):
        self.assertEqual(run(report(status="closed")), {"create": [], "update": [], "notes": []})

    def test_matching_card_changes_nothing(self):
        out = run(report(), [card()], conn(self.notes))
        self.assertEqual(out, {"create": [], "update": [], "notes": []})

    def test_hand_edits_are_reset_and_other_labels_kept(self):
        out = run(report(), [card(lane="Done", title="mine", labels=["Mine"])], conn(self.notes))
        self.assertEqual(out["update"],
                         [{"id": "WEB-1", "title": "BUG-3 · Broken button", "status": "To Do"}])

    def test_closing_moves_to_done_and_drops_question_label(self):
        out = run(report(status="closed"), [card(labels=["Question open", "Mine"])], conn(self.notes))
        self.assertEqual(out["update"],
                         [{"id": "WEB-1", "status": "Done", "remove_labels": ["Question open"]}])

    def test_archived_card_is_left_alone(self):
        self.assertEqual(run(report(status="fixing"), [], conn("old"))["update"], [])

    def test_no_module_of_that_name(self):
        self.assertNotIn("module", run(report(), project="Other")["create"][0])

    def test_changed_hub_text_is_reported_for_notes(self):
        out = run(report(retest_assignee="Someone"), [card()], conn(self.notes))
        self.assertEqual(len(out["notes"]), 1)


class Guards(unittest.TestCase):
    def test_missing_retest_lane_or_label_is_an_error(self):
        for bad in ({**BOARD, "lanes": BOARD["lanes"][:3] + BOARD["lanes"][4:]},
                    {**BOARD, "labels": []}):
            with self.assertRaises(hub.Stop):
                run(report(), board=bad)

    def test_unknown_hub_project_is_an_error(self):
        with self.assertRaises(hub.Stop):
            hub.pick("Widgets\nTypo", [{"id": "p1", "name": "Widgets"}])

    def test_project_names_from_text_or_list(self):
        all_ = [{"id": "p1", "name": "Widgets"}]
        self.assertEqual(hub.pick(" Widgets \n\n", all_), all_)
        self.assertEqual(hub.pick(["Widgets"], all_), all_)

    def test_notes_are_rewritten_only_when_untouched(self):
        self.assertTrue(hub.may_rewrite("old", "old"))
        self.assertFalse(hub.may_rewrite("old plus mine", "old"))
        self.assertFalse(hub.may_rewrite("anything", None))


if __name__ == "__main__":
    unittest.main()
