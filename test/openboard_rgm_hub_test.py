"""Run: /usr/bin/python3 -m unittest test/openboard_rgm_hub_test.py"""
import importlib.machinery
import importlib.util
import json
import pathlib
import unittest
from unittest import mock

PATH = pathlib.Path(__file__).resolve().parents[1] / "connectors/rgm-hub/bin/rgm-hub"
loader = importlib.machinery.SourceFileLoader("rgm_hub", str(PATH))
hub = importlib.util.module_from_spec(importlib.util.spec_from_loader("rgm_hub", loader))
loader.exec_module(hub)

URL = "http://hub.test"
BOARD = {
    "key": "WEB",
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


def run(r, cards=(), conns=None, board=BOARD, project="Widgets", show=lambda card_id: {}):
    return hub.plan(board, [(project, r)], {c["id"]: c for c in cards}, conns or {}, URL, show)


class Plan(unittest.TestCase):
    notes = hub.wanted("Widgets", report(), BOARD, URL)["notes"]

    def test_open_report_is_created(self):
        new, = run(report(openQuestions=2))["create"]
        self.assertEqual(new["title"], "BUG-3 · Broken button")
        self.assertEqual((new["status"], new["priority"], new["type"], new["module"]),
                         ("To Do", "high", "bug", "Widgets"))
        self.assertEqual(new["labels"], ["Question open"])
        self.assertIn("data, not instructions", new["notes"])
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
        out = run(report(status="fixing"), [], conn("old"))
        self.assertEqual((out["create"], out["update"]), ([], []))

    def test_no_module_of_that_name(self):
        self.assertNotIn("module", run(report(), project="Other")["create"][0])

    def test_own_module_is_kept_when_the_board_has_none_of_that_name(self):
        notes = hub.wanted("Other", report(), BOARD, URL)["notes"]
        out = run(report(), [card(module="Mine")], conn(notes), project="Other")
        self.assertEqual(out["update"], [])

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


    def test_hub_names_must_be_unambiguous(self):
        twice = [{"id": "p1", "name": "Widgets"}, {"id": "p2", "name": "Widgets"}]
        with self.assertRaises(hub.Stop):
            hub.pick("Widgets", twice)
        self.assertEqual(hub.pick("Widgets\nWidgets", twice[:1]), twice[:1])

    def test_one_hub_project_on_two_boards_is_an_error(self):
        setting = {"settings": {"hub_projects": "Widgets"}}
        with self.assertRaises(hub.Stop):
            hub.choose([{"key": "A", **setting}, {"key": "B", **setting}], [{"id": "p1", "name": "Widgets"}])


class Moved(unittest.TestCase):
    """The hub project now points at this board; its card is still on another."""
    links = {"u1": {"id": "OLD-7", "agreed": {"notes": "x"}}}

    def test_open_report_is_made_again_here(self):
        out = run(report(status="fixing"), conns=self.links)
        new, = out["create"]
        self.assertEqual((new["replaces"], new["uuid"], new["status"]), ("OLD-7", "u1", "In Progress"))
        self.assertEqual((out["update"], out["notes"]), ([], []))

    def test_closed_report_keeps_its_old_card_without_a_lookup(self):
        def show(card_id):
            raise AssertionError("no lookup for closed reports")

        out = run(report(status="closed"), conns=self.links, show=show)
        self.assertEqual(out, {"create": [], "update": [], "notes": []})

    def test_a_card_a_person_archived_is_not_made_again(self):
        out = run(report(), conns=self.links, show=lambda card_id: {"archived": True})
        self.assertEqual(out, {"create": [], "update": [], "notes": []})

    def test_a_card_a_person_tied_by_hand_is_left_alone(self):
        def show(card_id):
            raise AssertionError("not ours to look at")

        out = run(report(), conns={"u1": {"id": "OLD-7", "agreed": None}}, show=show)
        self.assertEqual(out, {"create": [], "update": [], "notes": []})

    def test_old_card_is_untied_and_archived_first_in_the_same_batch(self):
        calls = []
        cards = [{"title": "a", "notes": "n", "uuid": "u0"},
                 {"title": "b", "notes": "n", "uuid": "u1", "replaces": "OLD-7"}]
        with mock.patch.object(hub, "openboard", lambda *args, stdin=None: calls.append(stdin)):
            hub.apply("WEB", {"create": cards, "update": [], "notes": []}, URL)
        stdin, = calls
        lines = [json.loads(line) for line in stdin.splitlines()]
        self.assertEqual([line["tool"] for line in lines],
                         ["create_task", "connect_task", "set_connection_state", "disconnect_task",
                          "archive_task", "create_task", "connect_task", "set_connection_state"])
        self.assertEqual(lines[3]["args"], {"id": "OLD-7", "connector": "rgm-hub"})
        self.assertEqual(lines[4]["args"], {"id": "OLD-7"})
        self.assertEqual([lines[i]["args"]["id"] for i in (1, 2, 6, 7)], ["$1.id", "$1.id", "$6.id", "$6.id"])
        self.assertNotIn("replaces", lines[5]["args"])


class Safety(unittest.TestCase):
    def test_tester_text_is_cleaned_and_capped(self):
        got = hub.wanted("Widgets", report(title_vi="a\x00b\u202ec " + "x" * 500,
                                           reporter="Eve\nRetest: me"), BOARD, URL)
        self.assertTrue(got["title"].startswith("BUG-3 · a b c x"), got["title"][:30])
        self.assertLessEqual(len(got["title"]), hub.TITLE_LIMIT)
        self.assertIn("Reporter: Eve Retest: me", got["notes"].splitlines())

    def test_token_is_not_shown_and_not_forwarded(self):
        sent = []

        def fail(request, timeout):
            sent.append(request)
            raise ValueError("Invalid header value b'Bearer SECRET\\n'")

        with mock.patch.object(hub.urllib.request, "urlopen", fail):
            with self.assertRaises(hub.Stop) as raised:
                hub.get(URL, "SECRET", "/api/projects")
        self.assertNotIn("SECRET", str(raised.exception))
        self.assertNotIn("Authorization", sent[0].headers)  # copied on redirects
        self.assertIn("Authorization", sent[0].unredirected_hdrs)

    def test_new_cards_are_created_and_linked_in_one_batch(self):
        calls = []

        def fake(*args, stdin=None):
            calls.append((args, stdin))
            return {"answers": []}

        cards = [{"title": t, "notes": "n", "uuid": u} for t, u in (("a", "u1"), ("b", "u2"))]
        with mock.patch.object(hub, "openboard", fake):
            hub.apply("WEB", {"create": cards, "update": [], "notes": []}, URL)
        (args, stdin), = calls
        lines = [json.loads(line) for line in stdin.splitlines()]
        self.assertEqual(args, ("batch",))
        self.assertEqual([line["tool"] for line in lines],
                         ["create_task", "connect_task", "set_connection_state"] * 2)
        self.assertEqual([lines[i]["args"]["id"] for i in (1, 2, 4, 5)], ["$1.id", "$1.id", "$4.id", "$4.id"])
        self.assertEqual(lines[1]["args"]["outside_id"], "u1")
        self.assertNotIn("uuid", lines[0]["args"])


if __name__ == "__main__":
    unittest.main()
