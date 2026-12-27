from pathlib import Path

from server.espeak_data import safe_copy


def make_source(root: Path) -> Path:
    source = root / "espeak-ng-data"
    source.mkdir(parents=True)
    (source / "phontab").write_text("data")
    return source


def test_safe_path_is_used_as_is(tmp_path, monkeypatch):
    monkeypatch.setattr("server.espeak_data.MAX_PATH_BYTES", 500)
    source = make_source(tmp_path / "plain")
    assert safe_copy(source, [], "1") == source


def test_korean_path_is_copied_once(tmp_path, monkeypatch):
    monkeypatch.setattr("server.espeak_data.MAX_PATH_BYTES", 500)
    source = make_source(tmp_path / "필로소피 AI 교육")
    copied = safe_copy(source, [tmp_path / "한글", tmp_path / "ok"], "1")
    assert copied == tmp_path / "ok" / "espeak-1" / "espeak-ng-data"
    assert (copied / "phontab").read_text() == "data"
    assert [p.name for p in copied.parent.iterdir()] == ["espeak-ng-data"]
    assert safe_copy(source, [tmp_path / "ok"], "1") == copied


def test_long_path_is_copied(tmp_path, monkeypatch):
    source = make_source(tmp_path / ("a" * 100) / ("b" * 100))
    monkeypatch.setattr("server.espeak_data.MAX_PATH_BYTES", len(str(tmp_path)) + 60)
    assert safe_copy(source, [tmp_path / "ok"], "1") != source


def test_no_usable_folder(tmp_path):
    source = make_source(tmp_path / "한글")
    assert safe_copy(source, [tmp_path / "또한글"], "1") is None
