import json
import re
from datetime import date, datetime
from http.cookiejar import CookieJar
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import HTTPCookieProcessor, Request, build_opener


SOURCE_URL = (
    "https://www.rfaf.es/pnfg/NPcd/NFG_VisClasificacion"
    "?cod_primaria=1000120&codgrupo=48466321&codcompeticion=48466316"
)
BASE_URL = "https://www.rfaf.es/pnfg/NPortada"
CALENDAR_URL = (
    "https://www.rfaf.es/pnfg/NPcd/NFG_VisCalendario_Vis"
    "?cod_primaria=1000120&codtemporada=22&codcompeticion=48466316"
    "&codgrupo=48466321&CodJornada=5"
)
ROOT = Path(__file__).resolve().parents[1]


class ClassificationParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.rows = []
        self.page_text = []
        self.current_row = None
        self.current_cell = None
        self.has_team_link = False

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if tag == "tr":
            self.current_row = []
            self.has_team_link = False
        elif tag == "td" and self.current_row is not None:
            self.current_cell = []
        elif tag == "a" and self.current_row is not None:
            self.has_team_link |= "codequipo=" in attributes.get("href", "")

    def handle_endtag(self, tag):
        if tag == "td" and self.current_cell is not None:
            self.current_row.append(" ".join("".join(self.current_cell).split()))
            self.current_cell = None
        elif tag == "tr" and self.current_row is not None:
            if self.has_team_link:
                self.rows.append(self.current_row)
            self.current_row = None
            self.current_cell = None

    def handle_data(self, data):
        self.page_text.append(data)
        if self.current_cell is not None:
            self.current_cell.append(data)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        self.handle_endtag(tag)


SCORE_DIGIT_MAP = [2, 5, 9, 4, 1, 0, 8, 6, 3, 7, 1, 3, 5, 7, 9, 0, 2, 4, 6, 8,
                   0, 2, 4, 6, 8, 1, 3, 5, 7, 9, 7, 5, 2, 0, 9, 6, 3, 8, 4, 1]


def decode_rfaf_goal(script_parts, style_parts, visible_text):
    encoded_digits = [
        (int(index), int(offset))
        for part in script_parts
        for index, offset in re.findall(r"ntype\(\s*['\"][^'\"]+['\"]\s*,\s*(\d+)\s*,\s*(\d+)", part)
    ]
    if encoded_digits:
        decoded = "".join(str(SCORE_DIGIT_MAP[offset * 10 + index]) for index, offset in encoded_digits)
        return int(decoded)

    prefix = ""
    suffix = ""
    for part in style_parts:
        for pseudo, rules in re.findall(r":(before|after)\s*\{([^}]*)\}", part, re.IGNORECASE):
            if re.search(r"display\s*:\s*none", rules, re.IGNORECASE):
                continue
            content = re.search(r"content\s*:\s*['\"]([^'\"]+)['\"]", rules, re.IGNORECASE)
            if not content:
                continue
            decoded_content = re.sub(
                r"\\([0-9a-fA-F]{1,6})\s?",
                lambda match: chr(int(match.group(1), 16)),
                content.group(1),
            )
            digits = "".join(re.findall(r"\d+", decoded_content))
            if pseudo.lower() == "before":
                prefix += digits
            else:
                suffix += digits

    visible_digits = "".join(re.findall(r"\d+", visible_text))
    if prefix or suffix:
        if len(visible_digits) == 1 and (prefix == visible_digits or suffix == visible_digits):
            return int(visible_digits)
        return int(prefix + visible_digits + suffix)
    if visible_digits:
        return int(visible_digits)
    return None


def validate_sanfe_results(teams, matches):
    sanfe = next(team for team in teams if team["sanfe"])
    sanfe_matches = [
        match for match in matches
        if ("SAN FELIPE U.D." in match["home"] or "SAN FELIPE U.D." in match["away"])
        and "homeScore" in match and "awayScore" in match
    ]
    totals = {"won": 0, "drawn": 0, "lost": 0}
    for match in sanfe_matches:
        goals_for = match["homeScore"] if "SAN FELIPE U.D." in match["home"] else match["awayScore"]
        goals_against = match["awayScore"] if "SAN FELIPE U.D." in match["home"] else match["homeScore"]
        totals["won" if goals_for > goals_against else "drawn" if goals_for == goals_against else "lost"] += 1
    if len(sanfe_matches) != sanfe["played"] or any(totals[key] != sanfe[key] for key in totals):
        raise ValueError(
            "Los marcadores de San Felipe no cuadran con la clasificación RFAF: "
            f"marcadores={len(sanfe_matches)} {totals}, "
            f"clasificación={sanfe['played']} "
            f"PJ/{sanfe['won']} G/{sanfe['drawn']} E/{sanfe['lost']} P."
        )


class CalendarParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.matches = []
        self.current_round = None
        self.current_date = None
        self.current_row = None
        self.current_cell = None
        self.current_cell_class = ""
        self.current_goal = None
        self.current_goals = []
        self.current_capture = None
        self.current_capture_parts = None
        self.hidden_tags = []
        self.current_header = None
        self.ignoring_text = False

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if tag in ("script", "style"):
            self.ignoring_text = True
            if self.current_goal is not None:
                self.current_capture = tag
                self.current_capture_parts = []
            return
        if self.ignoring_text:
            return
        if self.current_goal is not None and "display:none" in attributes.get("style", "").replace(" ", ""):
            self.hidden_tags.append(tag)
        if tag == "tr":
            self.current_row = []
            self.current_goals = []
        elif tag == "th" and self.current_row is not None:
            self.current_header = []
        elif tag == "td" and self.current_row is not None:
            self.current_cell = []
            self.current_cell_class = attributes.get("class", "")
        elif tag == "strong" and self.current_cell_class == "anchogoles":
            self.current_goal = {"script": [], "style": [], "text": []}

    def handle_endtag(self, tag):
        if tag in ("script", "style"):
            if self.current_goal is not None and self.current_capture_parts is not None:
                self.current_goal[self.current_capture].append("".join(self.current_capture_parts))
            self.current_capture = None
            self.current_capture_parts = None
            self.ignoring_text = False
            return
        if self.ignoring_text:
            return
        if self.hidden_tags and self.hidden_tags[-1] == tag:
            self.hidden_tags.pop()
        if tag == "strong" and self.current_goal is not None:
            goal = decode_rfaf_goal(self.current_goal["script"], self.current_goal["style"], "".join(self.current_goal["text"]))
            self.current_goals.append(goal)
            self.current_goal = None
        elif tag == "th" and self.current_header is not None:
            header = " ".join("".join(self.current_header).split())
            match = re.search(r"Jornada\s+(\d+).*?\((\d{2}-\d{2}-\d{4})\)", header)
            if match:
                self.current_round = int(match.group(1))
                self.current_date = datetime.strptime(match.group(2), "%d-%m-%Y").date().isoformat()
            self.current_header = None
        elif tag == "td" and self.current_cell is not None:
            cell_value = " ".join("".join(self.current_cell).split())
            self.current_row.append(cell_value)
            self.current_cell = None
            self.current_cell_class = ""
        elif tag == "tr" and self.current_row is not None:
            if len(self.current_row) == 3 and self.current_round and self.current_date:
                home, _, away = self.current_row
                if home and away and home != "Descansa" and away != "Descansa":
                    match = {"round": self.current_round, "date": self.current_date, "home": home, "away": away}
                    if len(self.current_goals) == 2 and all(goal is not None for goal in self.current_goals):
                        match["homeScore"], match["awayScore"] = self.current_goals
                    self.matches.append(match)
            self.current_row = None
            self.current_cell = None

    def handle_data(self, data):
        if self.ignoring_text:
            if self.current_capture_parts is not None:
                self.current_capture_parts.append(data)
            return
        if self.hidden_tags:
            return
        if self.current_header is not None:
            self.current_header.append(data)
        if self.current_cell is not None:
            self.current_cell.append(data)
        if self.current_goal is not None:
            self.current_goal["text"].append(data)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        self.handle_endtag(tag)


def parse_classification(html):
    parser = ClassificationParser()
    parser.feed(html)
    teams = []

    for cells in parser.rows:
        if len(cells) < 15:
            continue
        try:
            played = int(cells[4]) + int(cells[8])
            won = int(cells[5]) + int(cells[9])
            drawn = int(cells[6]) + int(cells[10])
            lost = int(cells[7]) + int(cells[11])
            points = int(cells[3])
        except (ValueError, IndexError):
            continue

        team = {
            "name": cells[2],
            "played": played,
            "won": won,
            "drawn": drawn,
            "lost": lost,
            "points": points,
            "form": "".join(value for value in cells[14] if value in "GEP"),
            "sanfe": "SAN FELIPE U.D." in cells[2],
        }
        if team["sanfe"]:
            team["short"] = "SF"
        if not team["name"] or played != won + drawn + lost:
            continue
        if points != won * 3 + drawn:
            raise ValueError(f"Puntuación inesperada para {team['name']}")
        teams.append(team)

    if len(teams) < 2 or not any(team["sanfe"] for team in teams):
        raise ValueError("No se pudo localizar la clasificación completa de San Felipe")

    page_text = " ".join(" ".join(parser.page_text).split())
    round_match = re.search(r"Jornada\s+(\d+)\s*\(", page_text)
    return {
        "sourceUrl": SOURCE_URL,
        "round": int(round_match.group(1)) if round_match else None,
        "teams": teams,
    }


def parse_calendar(html):
    parser = CalendarParser()
    parser.feed(html)
    matches = parser.matches
    sanfe_matches = [
        match for match in matches
        if "SAN FELIPE U.D." in match["home"] or "SAN FELIPE U.D." in match["away"]
    ]
    if len(matches) < 100 or len(sanfe_matches) < 20:
        raise ValueError("No se pudo leer el calendario completo del Grupo 5")
    return matches


def next_sanfe_match(matches):
    today = date.today().isoformat()
    upcoming = sorted(
        (
            match for match in matches
            if match["date"] > today
            and ("SAN FELIPE U.D." in match["home"] or "SAN FELIPE U.D." in match["away"])
        ),
        key=lambda match: (match["date"], match["round"]),
    )
    return upcoming[0] if upcoming else None


def main():
    opener = build_opener(HTTPCookieProcessor(CookieJar()))
    opener.open(BASE_URL, timeout=30).close()
    request = Request(SOURCE_URL, headers={"User-Agent": "Sanfe-app standings sync/1.0"})
    with opener.open(request, timeout=30) as response:
        html = response.read().decode(response.headers.get_content_charset() or "utf-8", errors="replace")

    data = parse_classification(html)
    calendar_request = Request(CALENDAR_URL, headers={"User-Agent": "Sanfe-app calendar sync/1.0"})
    with opener.open(calendar_request, timeout=30) as response:
        calendar_html = response.read().decode(response.headers.get_content_charset() or "utf-8", errors="replace")
    data["matches"] = parse_calendar(calendar_html)
    validate_sanfe_results(data["teams"], data["matches"])
    content = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    for output_path in (ROOT / "standings.json", ROOT / "Sanfe-movil" / "standings.json"):
        output_path.write_text(content, encoding="utf-8")
    next_match = next_sanfe_match(data["matches"])
    app_script = (ROOT / "app.js").read_text(encoding="utf-8")
    app_script, matches_replacements = re.subn(
        r"let officialMatches = \[.*?\];",
        lambda _: f"let officialMatches = {json.dumps(data['matches'], ensure_ascii=False)};",
        app_script,
        count=1,
        flags=re.DOTALL,
    )
    if matches_replacements != 1:
        raise ValueError("No se pudo insertar el calendario en el HTML Android")
    app_script, teams_replacements = re.subn(
        r"let teams = \[.*?\];\s*let standingsRound = \d+;",
        lambda _: f"let teams = {json.dumps(data['teams'], ensure_ascii=False)};\nlet standingsRound = {data['round'] or 1};",
        app_script,
        count=1,
        flags=re.DOTALL,
    )
    if teams_replacements != 1:
        raise ValueError("No se pudo insertar la clasificación en el HTML Android")
    for app_path in (ROOT / "app.js", ROOT / "Sanfe-movil" / "app.js"):
        app_path.write_text(app_script, encoding="utf-8")
    for html_path in (ROOT / "Sanfe-android.html", ROOT / "Sanfe-movil" / "Sanfe-android.html"):
        html = html_path.read_text(encoding="utf-8")
        updated, replacements = re.subn(
            r"<script>\s*let teams = \[.*?</script>",
            lambda _: f"<script>\n{app_script}\n</script>",
            html,
            count=1,
            flags=re.DOTALL,
        )
        if replacements != 1:
            raise ValueError(f"No se pudo actualizar la app integrada en {html_path}")
        html_path.write_text(updated, encoding="utf-8")
    sanfe = next(team for team in data["teams"] if team["sanfe"])
    if next_match:
        opponent = next_match["away"] if "SAN FELIPE U.D." in next_match["home"] else next_match["home"]
        print(f"Jornada {data['round']}: {len(data['teams'])} equipos; siguiente partido {next_match['date']} contra {opponent}.")
    print(f"Calendario sincronizado: {len(data['matches'])} partidos; San Felipe, {sanfe['points']} puntos.")


if __name__ == "__main__":
    main()