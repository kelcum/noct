use crate::history::{History, Visit};
use crate::paths::write_atomic;
use chrono::{DateTime, Days, Local, NaiveDate, TimeZone, Utc};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::path::Path;

const KEEP_DAYS: u64 = 800;
const MAX_COUNTED: usize = 128;

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct PlayedGame {
    pub place_id: u64,
    pub universe_id: Option<u64>,
    pub name: Option<String>,
    pub creator: Option<String>,
    pub icon_url: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Counted {
    pub job_id: String,
    pub joined_at: DateTime<Utc>,
    pub until: DateTime<Utc>,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Playtime {
    pub days: BTreeMap<NaiveDate, BTreeMap<String, u64>>,
    pub games: BTreeMap<String, PlayedGame>,
    pub counted: Vec<Counted>,
}

pub fn key(place_id: u64, universe_id: Option<u64>) -> String {
    match universe_id {
        Some(u) => format!("universe:{u}"),
        None => format!("place:{place_id}"),
    }
}

fn split<Z: TimeZone>(from: DateTime<Utc>, to: DateTime<Utc>, zone: &Z) -> Vec<(NaiveDate, u64)> {
    let mut out = Vec::new();
    let mut at = from;
    while at < to {
        let day = at.with_timezone(zone).date_naive();
        let midnight = day
            .checked_add_days(Days::new(1))
            .and_then(|d| d.and_hms_opt(0, 0, 0))
            .and_then(|d| zone.from_local_datetime(&d).earliest())
            .map(|d| d.with_timezone(&Utc))
            .filter(|m| *m > at)
            .unwrap_or_else(|| at + chrono::Duration::hours(24));
        let end = midnight.min(to);
        out.push((day, (end - at).num_seconds().max(0) as u64));
        at = end;
    }
    out
}

impl Playtime {
    pub fn load(path: &Path, history: &History) -> Self {
        match std::fs::read(path) {
            Ok(b) => serde_json::from_slice(&b).unwrap_or_default(),
            Err(_) => Self::from_history(history),
        }
    }

    fn from_history(history: &History) -> Self {
        let mut p = Self::default();
        for v in history.visits.iter().rev() {
            if let Some(left) = v.left_at {
                p.add(v, left, &Local);
            }
        }
        p
    }

    pub fn save(&self, path: &Path) -> std::io::Result<()> {
        write_atomic(path, &serde_json::to_vec(self).map_err(std::io::Error::other)?)
    }

    pub fn record(&mut self, v: &Visit, until: DateTime<Utc>) -> bool {
        self.add(v, until, &Local)
    }

    fn add<Z: TimeZone>(&mut self, v: &Visit, until: DateTime<Utc>, zone: &Z) -> bool {
        let seen = self.counted.iter().find(|c| c.job_id == v.job_id && c.joined_at == v.joined_at);
        let from = seen.map(|c| c.until).unwrap_or(v.joined_at);
        if until <= from {
            return false;
        }
        let k = key(v.place_id, v.universe_id);
        for (day, secs) in split(from, until, zone) {
            *self.days.entry(day).or_default().entry(k.clone()).or_default() += secs;
        }
        self.describe(v);
        self.mark(v, until);
        self.trim();
        true
    }

    fn mark(&mut self, v: &Visit, until: DateTime<Utc>) {
        match self.counted.iter_mut().find(|c| c.job_id == v.job_id && c.joined_at == v.joined_at) {
            Some(c) => c.until = c.until.max(until),
            None => self.counted.push(Counted { job_id: v.job_id.clone(), joined_at: v.joined_at, until }),
        }
        if self.counted.len() > MAX_COUNTED {
            self.counted.drain(..self.counted.len() - MAX_COUNTED);
        }
    }

    fn describe(&mut self, v: &Visit) {
        let g = self.games.entry(key(v.place_id, v.universe_id)).or_default();
        g.place_id = v.place_id;
        g.universe_id = v.universe_id;
        g.name = v.name.clone().or(g.name.take());
        g.creator = v.creator.clone().or(g.creator.take());
        g.icon_url = v.icon_url.clone().or(g.icon_url.take());
    }

    fn trim(&mut self) {
        let Some(cut) = self.days.keys().next_back().and_then(|d| d.checked_sub_days(Days::new(KEEP_DAYS))) else {
            return;
        };
        self.days.retain(|d, _| *d >= cut);
        let days = &self.days;
        self.games.retain(|k, _| days.values().any(|g| g.contains_key(k)));
    }

    pub fn forget(&mut self, k: &str, playing: Option<&Visit>, now: DateTime<Utc>) {
        self.games.remove(k);
        for games in self.days.values_mut() {
            games.remove(k);
        }
        self.days.retain(|_, g| !g.is_empty());
        if let Some(v) = playing.filter(|v| key(v.place_id, v.universe_id) == k) {
            self.mark(v, now);
        }
    }

    pub fn clear(&mut self, playing: Option<&Visit>, now: DateTime<Utc>) {
        self.days.clear();
        self.games.clear();
        if let Some(v) = playing {
            self.mark(v, now);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::roblox::activity::ServerKind;

    fn at(s: &str) -> DateTime<Utc> {
        s.parse().unwrap()
    }

    fn day(s: &str) -> NaiveDate {
        s.parse().unwrap()
    }

    fn visit(job: &str, joined: &str) -> Visit {
        Visit {
            place_id: 5,
            universe_id: Some(9),
            job_id: job.into(),
            kind: ServerKind::Public,
            name: Some("Skyline Obby".into()),
            creator: None,
            icon_url: None,
            location: None,
            joined_at: at(joined),
            left_at: None,
            pinned: false,
        }
    }

    #[test]
    fn a_session_past_midnight_counts_on_both_days() {
        let mut p = Playtime::default();
        assert!(p.add(&visit("a", "2026-12-21T23:30:00Z"), at("2026-12-22T01:00:00Z"), &Utc));
        assert_eq!(p.days[&day("2026-12-21")]["universe:9"], 1800);
        assert_eq!(p.days[&day("2026-12-22")]["universe:9"], 3600);
    }

    #[test]
    fn midnight_follows_the_local_clock() {
        let zone = chrono::FixedOffset::east_opt(3600).unwrap();
        let parts = split(at("2026-12-21T22:30:00Z"), at("2026-12-21T23:30:00Z"), &zone);
        assert_eq!(parts, vec![(day("2026-12-21"), 1800), (day("2026-12-22"), 1800)]);
    }

    #[test]
    fn replaying_the_log_doesnt_count_a_session_twice() {
        let mut p = Playtime::default();
        let v = visit("a", "2026-12-22T10:00:00Z");
        assert!(p.add(&v, at("2026-12-22T11:00:00Z"), &Utc));
        assert!(!p.add(&v, at("2026-12-22T11:00:00Z"), &Utc));
        assert!(p.add(&v, at("2026-12-22T11:30:00Z"), &Utc));
        assert_eq!(p.days[&day("2026-12-22")]["universe:9"], 5400);
    }

    #[test]
    fn rejoining_the_same_server_adds_up() {
        let mut p = Playtime::default();
        p.add(&visit("a", "2026-12-22T10:00:00Z"), at("2026-12-22T11:00:00Z"), &Utc);
        p.add(&visit("a", "2026-12-22T12:00:00Z"), at("2026-12-22T12:10:00Z"), &Utc);
        assert_eq!(p.days[&day("2026-12-22")]["universe:9"], 4200);
    }

    #[test]
    fn starts_from_the_recent_games_list_and_survives_a_round_trip() {
        let mut h = History::default();
        let mut v = visit("a", "2026-12-20T10:00:00Z");
        v.left_at = Some(at("2026-12-20T10:20:00Z"));
        h.visits.push(v);
        h.visits.push(visit("never-left", "2026-12-20T09:00:00Z"));
        let dir = tempfile::tempdir().unwrap();
        let file = dir.path().join("playtime.json");
        let p = Playtime::load(&file, &h);
        assert_eq!(p.days.values().flat_map(|g| g.values()).sum::<u64>(), 1200);
        p.save(&file).unwrap();
        assert_eq!(Playtime::load(&file, &History::default()), p);
    }

    #[test]
    fn clearing_doesnt_let_a_replay_bring_time_back() {
        let mut p = Playtime::default();
        let v = visit("a", "2026-12-22T10:00:00Z");
        p.add(&v, at("2026-12-22T11:00:00Z"), &Utc);
        p.clear(None, at("2026-12-22T11:30:00Z"));
        assert!(!p.add(&v, at("2026-12-22T11:00:00Z"), &Utc));
        assert!(p.days.is_empty() && p.games.is_empty());
    }

    #[test]
    fn clearing_during_a_game_only_counts_the_time_after_it() {
        let mut p = Playtime::default();
        let v = visit("a", "2026-12-22T10:00:00Z");
        p.clear(Some(&v), at("2026-12-22T11:00:00Z"));
        assert!(p.days.is_empty() && p.games.is_empty());
        assert!(p.add(&v, at("2026-12-22T11:10:00Z"), &Utc));
        assert_eq!(p.days[&day("2026-12-22")]["universe:9"], 600);
        p.clear(Some(&v), at("2026-12-22T11:30:00Z"));
        assert!(p.add(&v, at("2026-12-22T11:35:00Z"), &Utc));
        assert_eq!(p.days[&day("2026-12-22")]["universe:9"], 300);
    }

    #[test]
    fn forgetting_a_game_drops_its_time_and_old_days_expire() {
        let mut p = Playtime::default();
        p.add(&visit("a", "2023-01-01T10:00:00Z"), at("2023-01-01T11:00:00Z"), &Utc);
        p.add(&visit("b", "2026-12-22T10:00:00Z"), at("2026-12-22T11:00:00Z"), &Utc);
        assert_eq!(p.days.len(), 1);
        p.forget("universe:9", None, at("2026-12-22T12:00:00Z"));
        assert!(p.days.is_empty() && p.games.is_empty());
    }

    #[test]
    fn forgetting_the_running_game_only_counts_the_time_after_it() {
        let mut p = Playtime::default();
        let v = visit("a", "2026-12-22T10:00:00Z");
        p.forget("universe:9", Some(&v), at("2026-12-22T11:00:00Z"));
        assert!(p.add(&v, at("2026-12-22T11:10:00Z"), &Utc));
        assert_eq!(p.days[&day("2026-12-22")]["universe:9"], 600);
        let other = visit("b", "2026-12-22T12:00:00Z");
        p.forget("universe:7", Some(&other), at("2026-12-22T12:30:00Z"));
        assert!(p.add(&other, at("2026-12-22T12:40:00Z"), &Utc));
        assert_eq!(p.days[&day("2026-12-22")]["universe:9"], 3000);
    }
}
